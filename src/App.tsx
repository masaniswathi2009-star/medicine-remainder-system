import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DoseLog,
  Medicine,
  NavTab,
  ReminderPreferences,
  ScheduledDose,
} from './types';
import {
  buildScheduledDosesForDate,
  calculateStreak,
  formatTimeDisplay,
  toDateKey,
  toTimeKey,
} from './lib/dateUtils';
import {
  loadInitialState,
  saveLogs,
  saveMedicines,
  savePreferences,
} from './lib/storage';
import { createSeedData } from './lib/seedData';
import { playReminderChime, sendBrowserNotification } from './lib/audioAndNotify';
import { Header } from './components/Header';
import { TodayView } from './components/TodayView';
import { ScheduleView } from './components/ScheduleView';
import { CabinetFilter, CabinetView } from './components/CabinetView';
import { HistoryView } from './components/HistoryView';
import { MedicineFormModal } from './components/MedicineFormModal';
import { ReminderAlertModal } from './components/ReminderAlertModal';
import { AlertSettingsDrawer } from './components/AlertSettingsDrawer';

interface ActiveToast {
  message: string;
  undo?: () => void;
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [medicines, setMedicines] = useState<Medicine[]>(initial.medicines);
  const [logsById, setLogsById] = useState<Record<string, DoseLog>>(initial.logs);
  const [preferences, setPreferences] = useState<ReminderPreferences>(
    initial.preferences
  );

  const [now, setNow] = useState<Date>(() => new Date());
  const todayKey = toDateKey(now);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [cabinetInitialFilter, setCabinetInitialFilter] =
    useState<CabinetFilter>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [alertDoseKey, setAlertDoseKey] = useState<string | null>(null);
  const [previewAlertDose, setPreviewAlertDose] = useState<ScheduledDose | null>(
    null
  );

  const [toast, setToast] = useState<ActiveToast | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const alertedOccurrencesRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((message: string, undo?: () => void) => {
    setToast({ message, undo });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    saveMedicines(medicines);
  }, [medicines]);

  useEffect(() => {
    saveLogs(logsById);
  }, [logsById]);

  useEffect(() => {
    savePreferences(preferences);
  }, [preferences]);

  // Live clock tick (1s)
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayDoses = useMemo(
    () =>
      buildScheduledDosesForDate(
        todayKey,
        medicines,
        logsById,
        now,
        preferences.graceWindowMinutes
      ),
    [todayKey, medicines, logsById, now, preferences.graceWindowMinutes]
  );

  const selectedDateDoses = useMemo(
    () =>
      selectedDateKey === todayKey
        ? todayDoses
        : buildScheduledDosesForDate(
            selectedDateKey,
            medicines,
            logsById,
            now,
            preferences.graceWindowMinutes
          ),
    [
      selectedDateKey,
      todayKey,
      todayDoses,
      medicines,
      logsById,
      now,
      preferences.graceWindowMinutes,
    ]
  );

  const nextUpcomingDose = useMemo(() => {
    const actionable = todayDoses.filter(
      (d) =>
        d.state === 'overdue' ||
        d.state === 'due' ||
        d.state === 'upcoming' ||
        d.state === 'snoozed'
    );
    if (actionable.length === 0) return null;
    const dueFirst = actionable.find((d) => d.state === 'due');
    if (dueFirst) return dueFirst;
    const overdueFirst = actionable.find((d) => d.state === 'overdue');
    if (overdueFirst) return overdueFirst;
    return actionable[0];
  }, [todayDoses]);

  const streak = useMemo(
    () =>
      calculateStreak(
        medicines,
        logsById,
        todayKey,
        now,
        preferences.graceWindowMinutes
      ),
    [medicines, logsById, todayKey, now, preferences.graceWindowMinutes]
  );

  const lowStockCount = useMemo(
    () =>
      medicines.filter(
        (m) => m.active && m.quantityRemaining <= m.refillThreshold
      ).length,
    [medicines]
  );

  // Automatic real-time reminder detector
  useEffect(() => {
    const currentHHMM = toTimeKey(now);
    const currentMs = now.getTime();

    for (const dose of todayDoses) {
      if (dose.state === 'taken' || dose.state === 'skipped') continue;

      // Trigger when scheduled minute arrives exactly
      const schedOccurrenceId = `${dose.key}@${dose.scheduledTime}`;
      if (
        dose.scheduledTime === currentHHMM &&
        !dose.log &&
        !alertedOccurrencesRef.current.has(schedOccurrenceId)
      ) {
        alertedOccurrencesRef.current.add(schedOccurrenceId);
        setAlertDoseKey(dose.key);
        if (preferences.soundEnabled) playReminderChime();
        if (preferences.browserNotifications) {
          sendBrowserNotification(
            `Time for ${dose.medicine.name}`,
            `${dose.medicine.dosageAmount} ${dose.medicine.dosageUnit} · ${dose.medicine.instructions}`
          );
        }
        break;
      }

      // Trigger when snooze timer expires
      if (dose.log?.status === 'snoozed' && dose.log.snoozeUntil) {
        const targetMs = new Date(dose.log.snoozeUntil).getTime();
        const snoozeOccurrenceId = `${dose.key}@snooze@${dose.log.snoozeUntil}`;
        if (
          currentMs >= targetMs &&
          !alertedOccurrencesRef.current.has(snoozeOccurrenceId)
        ) {
          alertedOccurrencesRef.current.add(snoozeOccurrenceId);
          setAlertDoseKey(dose.key);
          if (preferences.soundEnabled) playReminderChime();
          if (preferences.browserNotifications) {
            sendBrowserNotification(
              `Reminder: ${dose.medicine.name}`,
              `${dose.medicine.dosageAmount} ${dose.medicine.dosageUnit} · ${dose.medicine.instructions}`
            );
          }
          break;
        }
      }
    }
  }, [now, todayDoses, preferences.soundEnabled, preferences.browserNotifications]);

  const activeAlertDose = useMemo(() => {
    if (previewAlertDose) return previewAlertDose;
    if (!alertDoseKey) return null;
    return todayDoses.find((d) => d.key === alertDoseKey) ?? null;
  }, [previewAlertDose, alertDoseKey, todayDoses]);

  const handleMarkTaken = useCallback(
    (dose: ScheduledDose) => {
      const prevLog = logsById[dose.key];
      const wasTaken = prevLog?.status === 'taken';
      const newLog: DoseLog = {
        id: dose.key,
        medicineId: dose.medicine.id,
        medicineName: dose.medicine.name,
        dosageLabel: `${dose.medicine.dosageAmount} ${dose.medicine.dosageUnit}`,
        date: dose.date,
        scheduledTime: dose.scheduledTime,
        status: 'taken',
        loggedAt: new Date().toISOString(),
      };

      setLogsById((prev) => ({ ...prev, [dose.key]: newLog }));
      if (!wasTaken) {
        setMedicines((prev) =>
          prev.map((m) =>
            m.id === dose.medicine.id
              ? { ...m, quantityRemaining: Math.max(0, m.quantityRemaining - 1) }
              : m
          )
        );
      }

      if (alertDoseKey === dose.key) setAlertDoseKey(null);
      setPreviewAlertDose(null);

      showToast(`${dose.medicine.name} marked as taken`, () => {
        setLogsById((prev) => {
          const next = { ...prev };
          if (prevLog) next[dose.key] = prevLog;
          else delete next[dose.key];
          return next;
        });
        if (!wasTaken) {
          setMedicines((prev) =>
            prev.map((m) =>
              m.id === dose.medicine.id
                ? { ...m, quantityRemaining: m.quantityRemaining + 1 }
                : m
            )
          );
        }
      });
    },
    [logsById, alertDoseKey, showToast]
  );

  const handleSkipDose = useCallback(
    (dose: ScheduledDose, note?: string) => {
      const prevLog = logsById[dose.key];
      const newLog: DoseLog = {
        id: dose.key,
        medicineId: dose.medicine.id,
        medicineName: dose.medicine.name,
        dosageLabel: `${dose.medicine.dosageAmount} ${dose.medicine.dosageUnit}`,
        date: dose.date,
        scheduledTime: dose.scheduledTime,
        status: 'skipped',
        loggedAt: new Date().toISOString(),
        note,
      };
      setLogsById((prev) => ({ ...prev, [dose.key]: newLog }));
      if (alertDoseKey === dose.key) setAlertDoseKey(null);
      setPreviewAlertDose(null);

      showToast(`${dose.medicine.name} skipped`, () => {
        setLogsById((prev) => {
          const next = { ...prev };
          if (prevLog) next[dose.key] = prevLog;
          else delete next[dose.key];
          return next;
        });
      });
    },
    [logsById, alertDoseKey, showToast]
  );

  const handleSnoozeDose = useCallback(
    (dose: ScheduledDose, minutes: number) => {
      const snoozeUntil = new Date(Date.now() + minutes * 60000).toISOString();
      const newLog: DoseLog = {
        id: dose.key,
        medicineId: dose.medicine.id,
        medicineName: dose.medicine.name,
        dosageLabel: `${dose.medicine.dosageAmount} ${dose.medicine.dosageUnit}`,
        date: dose.date,
        scheduledTime: dose.scheduledTime,
        status: 'snoozed',
        loggedAt: new Date().toISOString(),
        snoozeUntil,
      };
      setLogsById((prev) => ({ ...prev, [dose.key]: newLog }));
      if (alertDoseKey === dose.key) setAlertDoseKey(null);
      setPreviewAlertDose(null);
      showToast(
        `${dose.medicine.name} snoozed until ${formatTimeDisplay(
          toTimeKey(new Date(snoozeUntil)),
          preferences.use24HourClock
        )}`
      );
    },
    [alertDoseKey, preferences.use24HourClock, showToast]
  );

  const handleUndoDose = useCallback(
    (dose: ScheduledDose) => {
      const existing = logsById[dose.key];
      setLogsById((prev) => {
        const next = { ...prev };
        delete next[dose.key];
        return next;
      });
      if (existing?.status === 'taken') {
        setMedicines((prev) =>
          prev.map((m) =>
            m.id === dose.medicine.id
              ? { ...m, quantityRemaining: m.quantityRemaining + 1 }
              : m
          )
        );
      }
      showToast(`${dose.medicine.name} reset to pending`);
    },
    [logsById, showToast]
  );

  const handleSaveMedicine = (med: Medicine) => {
    setMedicines((prev) => {
      const exists = prev.some((m) => m.id === med.id);
      return exists
        ? prev.map((m) => (m.id === med.id ? med : m))
        : [...prev, med];
    });
    setFormOpen(false);
    setEditingMedicine(null);
    showToast(
      editingMedicine
        ? `${med.name} updated`
        : `${med.name} added to your schedule`
    );
  };

  const handleToggleActive = (id: string) => {
    const target = medicines.find((m) => m.id === id);
    setMedicines((prev) =>
      prev.map((m) => (m.id === id ? { ...m, active: !m.active } : m))
    );
    if (target) {
      showToast(target.active ? `${target.name} paused` : `${target.name} resumed`);
    }
  };

  const handleRefill = (id: string, amount: number) => {
    const target = medicines.find((m) => m.id === id);
    setMedicines((prev) =>
      prev.map((m) =>
        m.id === id
          ? { ...m, quantityRemaining: m.quantityRemaining + amount }
          : m
      )
    );
    if (target) {
      showToast(`Added ${amount} doses to ${target.name}`);
    }
  };

  const handleDeleteMedicine = (id: string) => {
    const target = medicines.find((m) => m.id === id);
    setMedicines((prev) => prev.filter((m) => m.id !== id));
    if (target) {
      showToast(`${target.name} removed`);
    }
  };

  const handlePreviewReminder = () => {
    const candidate = nextUpcomingDose ?? todayDoses[0];
    if (!candidate) {
      const fallbackMed = medicines[0];
      if (!fallbackMed) return;
      setPreviewAlertDose({
        key: `preview_${fallbackMed.id}`,
        date: todayKey,
        scheduledTime: fallbackMed.times[0] ?? '08:00',
        scheduledDateObj: now,
        medicine: fallbackMed,
        state: 'due',
        windowKey: 'morning',
      });
    } else {
      setPreviewAlertDose(candidate);
    }
    if (preferences.soundEnabled) playReminderChime();
  };

  const handleRestoreSampleData = () => {
    const seed = createSeedData(new Date());
    setMedicines(seed.medicines);
    setLogsById(seed.logs);
    setSelectedDateKey(toDateKey(new Date()));
    alertedOccurrencesRef.current.clear();
    showToast('Sample schedule restored');
  };

  const handleClearAllData = () => {
    setMedicines([]);
    setLogsById({});
    alertedOccurrencesRef.current.clear();
    showToast('All local data cleared');
  };

  const openAddModal = () => {
    setEditingMedicine(null);
    setFormOpen(true);
  };

  const openEditModal = (med: Medicine) => {
    setEditingMedicine(med);
    setFormOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#14221D]">
      <Header
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'cabinet') setCabinetInitialFilter('all');
        }}
        onAddMedicine={openAddModal}
      />

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8 md:pb-14 lg:px-8 lg:pt-10">
        {activeTab === 'today' && (
          <TodayView
            now={now}
            todayKey={todayKey}
            selectedDateKey={selectedDateKey}
            onSelectDateKey={setSelectedDateKey}
            dosesForDate={selectedDateDoses}
            todayDoses={todayDoses}
            nextUpcomingDose={nextUpcomingDose}
            streak={streak}
            lowStockCount={lowStockCount}
            hasMedicines={medicines.length > 0}
            preferences={preferences}
            onMarkTaken={handleMarkTaken}
            onSkipDose={handleSkipDose}
            onSnoozeDose={handleSnoozeDose}
            onUndoDose={handleUndoDose}
            onOpenAddMedicine={openAddModal}
            onOpenCabinetLowStock={() => {
              setCabinetInitialFilter('low_stock');
              setActiveTab('cabinet');
            }}
            onOpenSettings={() => setSettingsOpen(true)}
            onPreviewReminder={handlePreviewReminder}
          />
        )}

        {activeTab === 'schedule' && (
          <ScheduleView
            todayKey={todayKey}
            medicines={medicines}
            preferences={preferences}
            onEditMedicine={openEditModal}
            onAddMedicine={openAddModal}
          />
        )}

        {activeTab === 'cabinet' && (
          <CabinetView
            key={cabinetInitialFilter}
            medicines={medicines}
            preferences={preferences}
            initialFilter={cabinetInitialFilter}
            onEdit={openEditModal}
            onToggleActive={handleToggleActive}
            onRefill={handleRefill}
            onDelete={handleDeleteMedicine}
            onAddMedicine={openAddModal}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            todayKey={todayKey}
            now={now}
            medicines={medicines}
            logsById={logsById}
            preferences={preferences}
          />
        )}
      </main>

      <footer className="hidden border-t border-[#DCE3DF] py-6 md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 text-xs text-[#667770] lg:px-8">
          <span>Doseway · Personal medicine reminder</span>
          <span>Data stays stored locally in your browser</span>
        </div>
      </footer>

      <MedicineFormModal
        key={formOpen ? (editingMedicine?.id ?? 'new') : 'closed'}
        open={formOpen}
        editingMedicine={editingMedicine}
        onSave={handleSaveMedicine}
        onClose={() => {
          setFormOpen(false);
          setEditingMedicine(null);
        }}
      />

      {activeAlertDose && (
        <ReminderAlertModal
          dose={activeAlertDose}
          preferences={preferences}
          isPreview={Boolean(previewAlertDose)}
          onTake={() =>
            previewAlertDose
              ? (setPreviewAlertDose(null),
                showToast('Preview marked as taken'))
              : handleMarkTaken(activeAlertDose)
          }
          onSnooze={(mins) =>
            previewAlertDose
              ? (setPreviewAlertDose(null),
                showToast(`Preview snoozed for ${mins} minutes`))
              : handleSnoozeDose(activeAlertDose, mins)
          }
          onSkip={(note) =>
            previewAlertDose
              ? (setPreviewAlertDose(null), showToast('Preview skipped'))
              : handleSkipDose(activeAlertDose, note)
          }
          onDismiss={() => {
            setPreviewAlertDose(null);
            setAlertDoseKey(null);
          }}
        />
      )}

      <AlertSettingsDrawer
        open={settingsOpen}
        preferences={preferences}
        onUpdatePreferences={setPreferences}
        onRestoreSampleData={handleRestoreSampleData}
        onClearAllData={handleClearAllData}
        onClose={() => setSettingsOpen(false)}
      />

      {toast && (
        <div
          className="fixed bottom-18 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-xl bg-[#14221D] px-4 py-2.5 text-sm text-white shadow-lg md:bottom-6"
          role="status"
          aria-live="polite"
        >
          <span className="whitespace-nowrap">{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
              className="whitespace-nowrap text-xs font-semibold text-[#8FD8C6] hover:text-white"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

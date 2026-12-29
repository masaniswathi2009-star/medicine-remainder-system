import { DoseLog, Medicine, ReminderPreferences } from '../types';
import { DEFAULT_PREFERENCES, createSeedData } from './seedData';

const MEDS_KEY = 'doseway_medicines_v1';
const LOGS_KEY = 'doseway_logs_v1';
const PREFS_KEY = 'doseway_prefs_v1';
const INIT_KEY = 'doseway_initialized_v1';

export function loadInitialState(): {
  medicines: Medicine[];
  logs: Record<string, DoseLog>;
  preferences: ReminderPreferences;
} {
  try {
    const initialized = localStorage.getItem(INIT_KEY);
    const rawPrefs = localStorage.getItem(PREFS_KEY);
    const preferences: ReminderPreferences = rawPrefs
      ? { ...DEFAULT_PREFERENCES, ...JSON.parse(rawPrefs) }
      : DEFAULT_PREFERENCES;

    if (!initialized) {
      const seed = createSeedData();
      saveMedicines(seed.medicines);
      saveLogs(seed.logs);
      savePreferences(preferences);
      localStorage.setItem(INIT_KEY, '1');
      return { ...seed, preferences };
    }

    const rawMeds = localStorage.getItem(MEDS_KEY);
    const rawLogs = localStorage.getItem(LOGS_KEY);
    return {
      medicines: rawMeds ? (JSON.parse(rawMeds) as Medicine[]) : [],
      logs: rawLogs ? (JSON.parse(rawLogs) as Record<string, DoseLog>) : {},
      preferences,
    };
  } catch {
    const seed = createSeedData();
    return { ...seed, preferences: DEFAULT_PREFERENCES };
  }
}

export function saveMedicines(medicines: Medicine[]): void {
  try {
    localStorage.setItem(MEDS_KEY, JSON.stringify(medicines));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveLogs(logs: Record<string, DoseLog>): void {
  try {
    localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
  } catch {
    // Ignore storage quota errors
  }
}

export function savePreferences(prefs: ReminderPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function exportLogsToCsv(logs: DoseLog[]): void {
  const header = ['Date', 'Scheduled Time', 'Medicine', 'Dosage', 'Status', 'Logged At', 'Note'];
  const escape = (val: string | undefined) => {
    const str = (val ?? '').replaceAll('"', '""');
    return `"${str}"`;
  };
  const rows = [...logs]
    .sort((a, b) => {
      const d = b.date.localeCompare(a.date);
      if (d !== 0) return d;
      return b.scheduledTime.localeCompare(a.scheduledTime);
    })
    .map((l) =>
      [
        escape(l.date),
        escape(l.scheduledTime),
        escape(l.medicineName),
        escape(l.dosageLabel),
        escape(l.status),
        escape(new Date(l.loggedAt).toLocaleString()),
        escape(l.note),
      ].join(',')
    );
  const csv = [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `doseway-history-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

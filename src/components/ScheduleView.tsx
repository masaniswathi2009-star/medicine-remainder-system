import { CalendarPlus } from 'lucide-react';
import {
  DAY_LABELS,
  MEDICINE_COLOR_MAP,
  Medicine,
  ReminderPreferences,
  TIME_WINDOWS,
} from '../types';
import {
  addDays,
  formatTimeDisplay,
  getTimeWindow,
  isMedicineScheduledOnDate,
  parseDateKey,
} from '../lib/dateUtils';
import { MedicineIcon } from './MedicineIcon';

interface ScheduleViewProps {
  todayKey: string;
  medicines: Medicine[];
  preferences: ReminderPreferences;
  onEditMedicine: (medicine: Medicine) => void;
  onAddMedicine: () => void;
}

export function ScheduleView({
  todayKey,
  medicines,
  preferences,
  onEditMedicine,
  onAddMedicine,
}: ScheduleViewProps) {
  const activeMedicines = medicines.filter((m) => m.active);
  const dow = parseDateKey(todayKey).getDay();
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const startOfWeek = addDays(todayKey, mondayOffset);
  // Display Mon through Sun
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek, i));

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 border-b border-[#DCE3DF] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-[#4F5F58]">Weekly plan</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#14221D]">
            Schedule overview
          </h1>
        </div>
        <p className="text-xs text-[#667770] tabular-nums">
          {activeMedicines.length}{' '}
          {activeMedicines.length === 1 ? 'active medicine' : 'active medicines'}
        </p>
      </div>

      {activeMedicines.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE3DF] bg-white px-6 py-16 text-center">
          <CalendarPlus
            className="mx-auto h-9 w-9 text-[#667770]"
            strokeWidth={1.6}
          />
          <h2 className="mt-4 font-display text-xl font-semibold text-[#14221D]">
            No active schedule yet
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[#667770]">
            Add a medicine with your preferred times and days to map out your
            weekly routine.
          </p>
          <button
            type="button"
            onClick={onAddMedicine}
            className="mt-5 inline-flex min-h-[42px] items-center rounded-lg bg-[#0F6A57] px-5 py-2 text-sm font-medium text-white hover:bg-[#0B5344]"
          >
            Add medicine
          </button>
        </div>
      ) : (
        <>
          {/* Time-of-day desktop grid */}
          <div className="hidden overflow-hidden rounded-2xl border border-[#DCE3DF] bg-white lg:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#DCE3DF] bg-[#F6F8F7]">
                  <th className="w-36 px-4 py-3 text-xs font-semibold text-[#4F5F58]">
                    Window
                  </th>
                  {weekDays.map((dayKey) => {
                    const d = parseDateKey(dayKey);
                    const isToday = dayKey === todayKey;
                    return (
                      <th
                        key={dayKey}
                        className={`px-3 py-3 text-xs font-semibold ${
                          isToday ? 'text-[#0F6A57]' : 'text-[#4F5F58]'
                        }`}
                      >
                        <div className="flex items-baseline gap-1.5">
                          <span>{DAY_LABELS[d.getDay()]}</span>
                          <span className="font-mono text-[11px] font-normal text-[#667770] tabular-nums">
                            {d.getDate()}
                          </span>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {TIME_WINDOWS.map((win, rowIdx) => (
                  <tr
                    key={win.key}
                    className={rowIdx > 0 ? 'border-t border-[#EFF3F1]' : ''}
                  >
                    <td className="align-top px-4 py-4">
                      <p className="text-sm font-semibold text-[#14221D]">
                        {win.label}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#667770] tabular-nums">
                        {win.rangeLabel}
                      </p>
                    </td>
                    {weekDays.map((dayKey) => {
                      const items: { med: Medicine; time: string }[] = [];
                      for (const med of activeMedicines) {
                        if (!isMedicineScheduledOnDate(med, dayKey)) continue;
                        for (const time of med.times) {
                          if (getTimeWindow(time) === win.key) {
                            items.push({ med, time });
                          }
                        }
                      }
                      items.sort((a, b) => a.time.localeCompare(b.time));
                      const isToday = dayKey === todayKey;

                      return (
                        <td
                          key={dayKey}
                          className={`align-top px-2.5 py-3 ${
                            isToday ? 'bg-[#E6F2EE]/30' : ''
                          }`}
                        >
                          <div className="space-y-1.5">
                            {items.length === 0 ? (
                              <span className="block px-1 py-2 text-xs text-[#C7D1CC]">
                                —
                              </span>
                            ) : (
                              items.map(({ med, time }) => {
                                const palette = MEDICINE_COLOR_MAP[med.color];
                                return (
                                  <button
                                    key={`${med.id}-${time}`}
                                    type="button"
                                    onClick={() => onEditMedicine(med)}
                                    className="block w-full rounded-lg border border-[#DCE3DF] bg-white px-2.5 py-2 text-left transition-colors hover:border-[#0F6A57]"
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="font-mono text-[11px] font-medium text-[#4F5F58] tabular-nums">
                                        {formatTimeDisplay(
                                          time,
                                          preferences.use24HourClock
                                        )}
                                      </span>
                                      <span
                                        className="h-2 w-2 shrink-0 rounded-full"
                                        style={{ backgroundColor: palette.swatch }}
                                        aria-hidden="true"
                                      />
                                    </div>
                                    <p className="mt-0.5 truncate text-xs font-semibold text-[#14221D]">
                                      {med.name}
                                    </p>
                                    <p className="truncate text-[11px] text-[#667770] tabular-nums">
                                      {med.dosageAmount} {med.dosageUnit}
                                    </p>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile / Tablet stacked list */}
          <div className="space-y-4 lg:hidden">
            {weekDays.map((dayKey) => {
              const d = parseDateKey(dayKey);
              const isToday = dayKey === todayKey;
              const items: { med: Medicine; time: string }[] = [];
              for (const med of activeMedicines) {
                if (!isMedicineScheduledOnDate(med, dayKey)) continue;
                for (const time of med.times) {
                  items.push({ med, time });
                }
              }
              items.sort((a, b) => a.time.localeCompare(b.time));

              return (
                <div
                  key={dayKey}
                  className="overflow-hidden rounded-2xl border border-[#DCE3DF] bg-white"
                >
                  <div
                    className={`flex items-center justify-between border-b border-[#EFF3F1] px-4 py-3 ${
                      isToday ? 'bg-[#E6F2EE]/50' : 'bg-[#F6F8F7]'
                    }`}
                  >
                    <p
                      className={`text-sm font-semibold ${
                        isToday ? 'text-[#0F6A57]' : 'text-[#14221D]'
                      }`}
                    >
                      {d.toLocaleDateString(undefined, {
                        weekday: 'long',
                        month: 'short',
                        day: 'numeric',
                      })}
                      {isToday ? ' · Today' : ''}
                    </p>
                    <span className="font-mono text-xs text-[#667770] tabular-nums">
                      {items.length} {items.length === 1 ? 'dose' : 'doses'}
                    </span>
                  </div>
                  {items.length === 0 ? (
                    <p className="px-4 py-4 text-xs text-[#667770]">
                      No doses scheduled.
                    </p>
                  ) : (
                    <div>
                      {items.map(({ med, time }, idx) => (
                        <button
                          key={`${med.id}-${time}`}
                          type="button"
                          onClick={() => onEditMedicine(med)}
                          className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F6F8F7] ${
                            idx > 0 ? 'border-t border-[#EFF3F1]' : ''
                          }`}
                        >
                          <span className="font-mono w-16 shrink-0 text-xs font-medium text-[#14221D] tabular-nums">
                            {formatTimeDisplay(
                              time,
                              preferences.use24HourClock
                            )}
                          </span>
                          <MedicineIcon
                            form={med.form}
                            color={med.color}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-[#14221D]">
                              {med.name}
                            </p>
                            <p className="truncate text-xs text-[#667770] tabular-nums">
                              {med.dosageAmount} {med.dosageUnit} ·{' '}
                              {med.instructions}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

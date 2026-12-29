import { useState } from 'react';
import { Check, Download, Search, X } from 'lucide-react';
import { DoseLog, Medicine, ReminderPreferences } from '../types';
import {
  addDays,
  buildScheduledDosesForDate,
  formatLoggedTime,
  formatShortDate,
  formatTimeDisplay,
  parseDateKey,
} from '../lib/dateUtils';
import { exportLogsToCsv } from '../lib/storage';

interface HistoryViewProps {
  todayKey: string;
  now: Date;
  medicines: Medicine[];
  logsById: Record<string, DoseLog>;
  preferences: ReminderPreferences;
}

type LogFilter = 'all' | 'taken' | 'skipped';

export function HistoryView({
  todayKey,
  now,
  medicines,
  logsById,
  preferences,
}: HistoryViewProps) {
  const [statusFilter, setStatusFilter] = useState<LogFilter>('all');
  const [query, setQuery] = useState('');

  // Compute 14-day adherence dataset
  const days = Array.from({ length: 14 }, (_, i) => addDays(todayKey, i - 13)).map(
    (dateKey) => {
      const doses = buildScheduledDosesForDate(
        dateKey,
        medicines,
        logsById,
        now,
        preferences.graceWindowMinutes
      );
      const taken = doses.filter((d) => d.state === 'taken').length;
      const skipped = doses.filter((d) => d.state === 'skipped').length;
      const missed = doses.filter((d) => d.state === 'overdue').length;
      const total = doses.length;
      const pct = total > 0 ? Math.round((taken / total) * 100) : null;
      return { dateKey, taken, skipped, missed, total, pct };
    }
  );

  const totalScheduled14 = days.reduce((s, d) => s + d.total, 0);
  const totalTaken14 = days.reduce((s, d) => s + d.taken, 0);
  const totalSkipped14 = days.reduce((s, d) => s + d.skipped, 0);
  const totalMissed14 = days.reduce((s, d) => s + d.missed, 0);
  const adherenceRate14 =
    totalScheduled14 > 0
      ? Math.round((totalTaken14 / totalScheduled14) * 100)
      : 0;

  const allLogs = Object.values(logsById)
    .filter((l) => l.status === 'taken' || l.status === 'skipped')
    .sort((a, b) => {
      const d = b.date.localeCompare(a.date);
      if (d !== 0) return d;
      return b.scheduledTime.localeCompare(a.scheduledTime);
    });

  const normalizedQuery = query.trim().toLowerCase();
  const visibleLogs = allLogs.filter((l) => {
    if (statusFilter !== 'all' && l.status !== statusFilter) return false;
    if (!normalizedQuery) return true;
    return (
      l.medicineName.toLowerCase().includes(normalizedQuery) ||
      (l.note?.toLowerCase().includes(normalizedQuery) ?? false) ||
      l.date.includes(normalizedQuery)
    );
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 border-b border-[#DCE3DF] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-[#4F5F58]">Last 14 days</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#14221D]">
            Dose history
          </h1>
        </div>

        <button
          type="button"
          onClick={() => exportLogsToCsv(visibleLogs)}
          disabled={visibleLogs.length === 0}
          className="inline-flex min-h-[40px] w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE3DF] bg-white px-4 py-2 text-xs font-medium text-[#14221D] transition-colors hover:bg-[#EFF3F1] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Export CSV</span>
        </button>
      </div>

      {/* 14-day KPI strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#DCE3DF] bg-white p-5">
          <p className="text-xs text-[#667770]">Adherence rate</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#14221D] tabular-nums">
            {adherenceRate14}%
          </p>
        </div>
        <div className="rounded-2xl border border-[#DCE3DF] bg-white p-5">
          <p className="text-xs text-[#667770]">Doses taken</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#166534] tabular-nums">
            {totalTaken14}
          </p>
        </div>
        <div className="rounded-2xl border border-[#DCE3DF] bg-white p-5">
          <p className="text-xs text-[#667770]">Skipped</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#4F5F58] tabular-nums">
            {totalSkipped14}
          </p>
        </div>
        <div className="rounded-2xl border border-[#DCE3DF] bg-white p-5">
          <p className="text-xs text-[#667770]">Missed</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#B91C1C] tabular-nums">
            {totalMissed14}
          </p>
        </div>
      </div>

      {/* 14-day Consistency Chart */}
      <section className="rounded-2xl border border-[#DCE3DF] bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#14221D]">
            Daily completion
          </h2>
          <p className="text-xs text-[#667770]">
            Percentage of scheduled doses taken each day
          </p>
        </div>

        <div className="mt-6 grid grid-cols-14 items-end gap-1.5 sm:gap-2.5" role="img" aria-label="14-day adherence bar chart">
          {days.map((day) => {
            const heightPct = day.pct === null ? 0 : Math.max(4, day.pct);
            const isToday = day.dateKey === todayKey;
            const dayLabel = parseDateKey(day.dateKey).toLocaleDateString(
              undefined,
              { weekday: 'narrow' }
            );
            const barColor =
              day.pct === null
                ? 'bg-[#EFF3F1]'
                : day.pct === 100
                  ? 'bg-[#0F6A57]'
                  : day.pct >= 70
                    ? 'bg-[#46917E]'
                    : 'bg-[#D97706]';

            return (
              <div
                key={day.dateKey}
                className="group relative flex flex-col items-center"
                title={`${formatShortDate(day.dateKey)}: ${day.taken}/${day.total} taken`}
              >
                <div className="flex h-36 w-full items-end justify-center rounded-md bg-[#F6F8F7] p-0.5">
                  <div
                    className={`w-full rounded-sm transition-all duration-300 ${barColor}`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span
                  className={`mt-2 font-mono text-[10px] tabular-nums ${
                    isToday
                      ? 'font-semibold text-[#0F6A57]'
                      : 'text-[#667770]'
                  }`}
                >
                  {dayLabel}
                </span>
                <span className="font-mono text-[10px] text-[#667770] tabular-nums">
                  {parseDateKey(day.dateKey).getDate()}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Log Table */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-xl font-semibold text-[#14221D]">
            Recorded logs
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667770]"
                strokeWidth={2}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by medicine"
                className="min-h-[38px] w-48 rounded-lg border border-[#DCE3DF] bg-white pl-9 pr-3 text-xs text-[#14221D] placeholder:text-[#667770]/80"
              />
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg bg-[#EFF3F1] p-1">
              {(['all', 'taken', 'skipped'] as LogFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`min-h-[30px] rounded-md px-2.5 text-xs font-medium capitalize transition-colors ${
                    statusFilter === f
                      ? 'bg-white text-[#14221D] shadow-xs'
                      : 'text-[#4F5F58] hover:text-[#14221D]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#DCE3DF] bg-white">
          {visibleLogs.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-[#667770]">
              No logged doses match your current filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DF] bg-[#F6F8F7] text-xs font-semibold text-[#4F5F58]">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Scheduled</th>
                    <th className="px-4 py-3">Medicine</th>
                    <th className="px-4 py-3">Dosage</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Logged at</th>
                    <th className="px-4 py-3">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleLogs.slice(0, 60).map((log, idx) => (
                    <tr
                      key={log.id}
                      className={`hover:bg-[#F6F8F7]/70 ${
                        idx > 0 ? 'border-t border-[#EFF3F1]' : ''
                      }`}
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#4F5F58] tabular-nums">
                        {formatShortDate(log.date)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#14221D] tabular-nums">
                        {formatTimeDisplay(
                          log.scheduledTime,
                          preferences.use24HourClock
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-[#14221D]">
                        {log.medicineName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#4F5F58] tabular-nums">
                        {log.dosageLabel}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {log.status === 'taken' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#166534]">
                            <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                            <span>Taken</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4F5F58]">
                            <X className="h-3.5 w-3.5" strokeWidth={2} />
                            <span>Skipped</span>
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#667770] tabular-nums">
                        {formatLoggedTime(
                          log.loggedAt,
                          preferences.use24HourClock
                        )}
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-xs text-[#667770]">
                        {log.note ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

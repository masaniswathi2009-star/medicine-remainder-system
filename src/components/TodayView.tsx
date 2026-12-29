import { useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellRing,
  Check,
  Clock,
  RotateCcw,
  SlidersHorizontal,
  SkipForward,
  X,
} from 'lucide-react';
import {
  ReminderPreferences,
  ScheduledDose,
  TIME_WINDOWS,
} from '../types';
import {
  buildWeekDateKeys,
  formatClockNow,
  formatCountdown,
  formatGreeting,
  formatLoggedTime,
  formatLongDate,
  formatTimeDisplay,
  parseDateKey,
} from '../lib/dateUtils';
import { MedicineIcon } from './MedicineIcon';

interface TodayViewProps {
  now: Date;
  todayKey: string;
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  dosesForDate: ScheduledDose[];
  todayDoses: ScheduledDose[];
  nextUpcomingDose: ScheduledDose | null;
  streak: number;
  lowStockCount: number;
  hasMedicines: boolean;
  preferences: ReminderPreferences;
  onMarkTaken: (dose: ScheduledDose) => void;
  onSkipDose: (dose: ScheduledDose, note?: string) => void;
  onSnoozeDose: (dose: ScheduledDose, minutes: number) => void;
  onUndoDose: (dose: ScheduledDose) => void;
  onOpenAddMedicine: () => void;
  onOpenCabinetLowStock: () => void;
  onOpenSettings: () => void;
  onPreviewReminder: () => void;
}

type DoseFilter = 'all' | 'remaining' | 'taken' | 'skipped';

const HERO_IMAGE_SRC = '/src/assets/images/calm_medicine_organizer_1798557924659.jpg';

export function TodayView({
  now,
  todayKey,
  selectedDateKey,
  onSelectDateKey,
  dosesForDate,
  todayDoses,
  nextUpcomingDose,
  streak,
  lowStockCount,
  hasMedicines,
  preferences,
  onMarkTaken,
  onSkipDose,
  onSnoozeDose,
  onUndoDose,
  onOpenAddMedicine,
  onOpenCabinetLowStock,
  onOpenSettings,
  onPreviewReminder,
}: TodayViewProps) {
  const [filter, setFilter] = useState<DoseFilter>('all');
  const [imgFailed, setImgFailed] = useState(false);
  const [snoozeOpenKey, setSnoozeOpenKey] = useState<string | null>(null);

  const weekKeys = buildWeekDateKeys(todayKey);
  const isViewingToday = selectedDateKey === todayKey;

  const takenCount = dosesForDate.filter((d) => d.state === 'taken').length;
  const skippedCount = dosesForDate.filter((d) => d.state === 'skipped').length;
  const totalCount = dosesForDate.length;
  const completionPct =
    totalCount > 0 ? Math.round((takenCount / totalCount) * 100) : 0;

  const overdueTodayCount = todayDoses.filter(
    (d) => d.state === 'overdue' || d.state === 'due'
  ).length;

  const filteredDoses = dosesForDate.filter((dose) => {
    if (filter === 'all') return true;
    if (filter === 'remaining') {
      return (
        dose.state === 'upcoming' ||
        dose.state === 'due' ||
        dose.state === 'overdue' ||
        dose.state === 'snoozed'
      );
    }
    if (filter === 'taken') return dose.state === 'taken';
    if (filter === 'skipped') return dose.state === 'skipped';
    return true;
  });

  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (completionPct / 100) * ringCircumference;

  const renderStateLabel = (dose: ScheduledDose) => {
    switch (dose.state) {
      case 'taken':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#166534]">
            <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span>
              Taken
              {dose.log?.loggedAt
                ? ` at ${formatLoggedTime(dose.log.loggedAt, preferences.use24HourClock)}`
                : ''}
            </span>
          </span>
        );
      case 'skipped':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4F5F58]">
            <X className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Skipped</span>
          </span>
        );
      case 'snoozed':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B45309]">
            <Clock className="h-3.5 w-3.5" strokeWidth={2} />
            <span>
              Snoozed until{' '}
              {dose.log?.snoozeUntil
                ? formatLoggedTime(dose.log.snoozeUntil, preferences.use24HourClock)
                : ''}
            </span>
          </span>
        );
      case 'due':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B45309]">
            <Bell className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Due now</span>
          </span>
        );
      case 'overdue':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C]">
            <AlertCircle className="h-3.5 w-3.5" strokeWidth={2} />
            <span>
              Missed · {formatCountdown(dose.scheduledDateObj.getTime() - now.getTime())}
            </span>
          </span>
        );
      case 'upcoming':
      default:
        return (
          <span className="text-xs text-[#667770]">
            {isViewingToday
              ? formatCountdown(dose.scheduledDateObj.getTime() - now.getTime())
              : 'Scheduled'}
          </span>
        );
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Title & Toolbar */}
      <div className="flex flex-col gap-4 border-b border-[#DCE3DF] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-[#4F5F58]">
            {isViewingToday
              ? `${formatGreeting(now)} · ${formatLongDate(todayKey)}`
              : formatLongDate(selectedDateKey)}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#14221D] sm:text-4xl">
              {isViewingToday ? "Today's reminders" : 'Daily schedule'}
            </h1>
            <span className="font-mono text-sm font-medium text-[#667770] tabular-nums">
              {formatClockNow(now, preferences.use24HourClock)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onPreviewReminder}
            disabled={!hasMedicines}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE3DF] bg-white px-3.5 py-2 text-xs font-medium text-[#14221D] transition-colors hover:bg-[#EFF3F1] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <BellRing className="h-3.5 w-3.5 text-[#0F6A57]" strokeWidth={2} />
            <span>Preview reminder</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE3DF] bg-white px-3.5 py-2 text-xs font-medium text-[#14221D] transition-colors hover:bg-[#EFF3F1]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#4F5F58]" strokeWidth={2} />
            <span>Alert settings</span>
          </button>
        </div>
      </div>

      {/* Horizontal 7-Day Date Selector */}
      <div
        className="grid grid-cols-7 gap-1.5 sm:gap-2"
        role="tablist"
        aria-label="Choose day"
      >
        {weekKeys.map((key) => {
          const d = parseDateKey(key);
          const weekday = d.toLocaleDateString(undefined, { weekday: 'short' });
          const dayNum = d.getDate();
          const isSelected = key === selectedDateKey;
          const isToday = key === todayKey;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectDateKey(key)}
              className={`flex min-h-[58px] flex-col items-center justify-center rounded-xl border px-2 py-2 transition-colors ${
                isSelected
                  ? 'border-[#0F6A57] bg-[#0F6A57] text-white'
                  : 'border-[#DCE3DF] bg-white text-[#14221D] hover:border-[#C7D1CC] hover:bg-[#EFF3F1]/60'
              }`}
            >
              <span
                className={`text-[11px] font-medium ${
                  isSelected ? 'text-white/85' : 'text-[#667770]'
                }`}
              >
                {weekday}
              </span>
              <span className="mt-0.5 font-mono text-base font-semibold tabular-nums">
                {dayNum}
              </span>
              {isToday && (
                <span
                  className={`mt-0.5 text-[10px] font-medium leading-none ${
                    isSelected ? 'text-white/90' : 'text-[#0F6A57]'
                  }`}
                >
                  Today
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Focal 2-Column Top Band */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Next Due Dose / All Caught Up Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#DCE3DF] bg-white p-6 lg:col-span-7">
          {nextUpcomingDose ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-4">
                  <p className="text-xs font-medium text-[#4F5F58]">
                    {nextUpcomingDose.state === 'overdue'
                      ? 'Overdue reminder'
                      : nextUpcomingDose.state === 'due'
                        ? 'Due now'
                        : 'Next scheduled dose'}
                  </p>
                  <span className="font-mono text-sm font-medium text-[#14221D] tabular-nums">
                    {formatTimeDisplay(
                      nextUpcomingDose.scheduledTime,
                      preferences.use24HourClock
                    )}
                    <span className="mx-1.5 text-[#C7D1CC]" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={
                        nextUpcomingDose.state === 'overdue'
                          ? 'text-[#B91C1C]'
                          : nextUpcomingDose.state === 'due'
                            ? 'text-[#B45309]'
                            : 'text-[#667770]'
                      }
                    >
                      {formatCountdown(
                        nextUpcomingDose.scheduledDateObj.getTime() - now.getTime()
                      )}
                    </span>
                  </span>
                </div>

                <div className="mt-5 flex items-start gap-4">
                  <MedicineIcon
                    form={nextUpcomingDose.medicine.form}
                    color={nextUpcomingDose.medicine.color}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-2xl font-semibold tracking-tight text-[#14221D] text-balance">
                      {nextUpcomingDose.medicine.name}
                    </h2>
                    <p className="mt-1 text-sm text-[#4F5F58] tabular-nums">
                      <span>
                        {nextUpcomingDose.medicine.dosageAmount}{' '}
                        {nextUpcomingDose.medicine.dosageUnit}
                      </span>
                      <span className="mx-1.5 text-[#C7D1CC]" aria-hidden="true">
                        ·
                      </span>
                      <span className="capitalize">
                        {nextUpcomingDose.medicine.form}
                      </span>
                      <span className="mx-1.5 text-[#C7D1CC]" aria-hidden="true">
                        ·
                      </span>
                      <span>{nextUpcomingDose.medicine.instructions}</span>
                    </p>
                    {nextUpcomingDose.medicine.notes && (
                      <p className="mt-2.5 text-sm text-[#667770]">
                        {nextUpcomingDose.medicine.notes}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#EFF3F1] pt-5">
                <button
                  type="button"
                  onClick={() => onMarkTaken(nextUpcomingDose)}
                  className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0F6A57] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0B5344]"
                >
                  <Check className="h-4 w-4" strokeWidth={2.2} />
                  <span>Mark as taken</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSnoozeDose(
                      nextUpcomingDose,
                      preferences.defaultSnoozeMinutes
                    )
                  }
                  className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE3DF] bg-white px-4 py-2 text-sm font-medium text-[#14221D] transition-colors hover:bg-[#EFF3F1]"
                >
                  <Clock className="h-4 w-4 text-[#4F5F58]" strokeWidth={2} />
                  <span>Snooze {preferences.defaultSnoozeMinutes}m</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSkipDose(nextUpcomingDose)}
                  className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[#4F5F58] transition-colors hover:bg-[#EFF3F1] hover:text-[#14221D]"
                >
                  <SkipForward className="h-4 w-4" strokeWidth={2} />
                  <span>Skip</span>
                </button>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
              <div className="sm:col-span-7">
                <p className="text-xs font-medium text-[#166534]">
                  {hasMedicines ? 'All caught up' : 'Ready when you are'}
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#14221D] text-balance">
                  {hasMedicines
                    ? 'Every dose scheduled for today is complete.'
                    : 'Add your first medicine to begin daily reminders.'}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#4F5F58]">
                  {hasMedicines
                    ? 'Your reminder alerts will resume automatically at your next scheduled time.'
                    : 'Set your dosage, instructions, and preferred times. Reminders stay private in your browser.'}
                </p>
                {!hasMedicines && (
                  <button
                    type="button"
                    onClick={onOpenAddMedicine}
                    className="mt-5 inline-flex min-h-[42px] items-center rounded-lg bg-[#0F6A57] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0B5344]"
                  >
                    Add first medicine
                  </button>
                )}
              </div>
              <div className="sm:col-span-5">
                {!imgFailed ? (
                  <img
                    src={HERO_IMAGE_SRC}
                    alt="Minimalist sage ceramic weekly pill tray beside a glass of water"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="aspect-[4/3] w-full rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex aspect-[4/3] w-full items-center justify-center rounded-xl bg-[#EFF3F1] text-[#0F6A57]">
                    <Check className="h-10 w-10" strokeWidth={1.6} />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Daily Progress Summary */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#DCE3DF] bg-white p-6 lg:col-span-5">
          <div className="flex items-center gap-5">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              <svg
                className="h-24 w-24 -rotate-90"
                viewBox="0 0 96 96"
                aria-hidden="true"
              >
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke="#EFF3F1"
                  strokeWidth="8"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke="#0F6A57"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <span className="font-mono absolute text-xl font-semibold text-[#14221D] tabular-nums">
                {completionPct}%
              </span>
            </div>

            <div>
              <p className="text-xs font-medium text-[#4F5F58]">
                {isViewingToday ? 'Today' : 'Selected day'}
              </p>
              <p className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#14221D] tabular-nums">
                {takenCount} of {totalCount} taken
              </p>
              <p className="mt-1 text-xs text-[#667770] tabular-nums">
                {skippedCount > 0
                  ? `${skippedCount} skipped`
                  : overdueTodayCount > 0 && isViewingToday
                    ? `${overdueTodayCount} needing attention`
                    : totalCount === 0
                      ? 'No doses scheduled'
                      : `${totalCount - takenCount} remaining`}
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#EFF3F1] pt-5">
            <div>
              <p className="text-xs text-[#667770]">Current streak</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#14221D] tabular-nums">
                {streak} {streak === 1 ? 'day' : 'days'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#667770]">Refills due</p>
              <div className="mt-1 flex items-baseline gap-2">
                <p className="font-mono text-xl font-semibold text-[#14221D] tabular-nums">
                  {lowStockCount}
                </p>
                {lowStockCount > 0 && (
                  <button
                    type="button"
                    onClick={onOpenCabinetLowStock}
                    className="text-xs font-medium text-[#0F6A57] hover:underline"
                  >
                    Review
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Bar + Timeline */}
      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-xl font-semibold tracking-tight text-[#14221D]">
            Schedule timeline
          </h2>
          <div
            className="inline-flex w-fit items-center gap-1 rounded-lg bg-[#EFF3F1] p-1"
            role="tablist"
            aria-label="Filter doses"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'remaining', label: 'Remaining' },
                { id: 'taken', label: 'Taken' },
                { id: 'skipped', label: 'Skipped' },
              ] as { id: DoseFilter; label: string }[]
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#14221D] shadow-xs'
                      : 'text-[#4F5F58] hover:text-[#14221D]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredDoses.length === 0 ? (
          <div className="rounded-2xl border border-[#DCE3DF] bg-white px-6 py-12 text-center">
            <p className="font-display text-lg font-medium text-[#14221D]">
              {totalCount === 0
                ? 'No medicines scheduled for this day.'
                : 'No doses match this filter.'}
            </p>
            <p className="mt-1 text-sm text-[#667770]">
              {totalCount === 0
                ? 'Add a medicine or pick another day in the week strip above.'
                : 'Try switching back to All to see the full day schedule.'}
            </p>
            {totalCount === 0 ? (
              <button
                type="button"
                onClick={onOpenAddMedicine}
                className="mt-4 inline-flex min-h-[40px] items-center rounded-lg bg-[#0F6A57] px-4 py-2 text-sm font-medium text-white hover:bg-[#0B5344]"
              >
                Add medicine
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="mt-4 inline-flex min-h-[40px] items-center rounded-lg border border-[#DCE3DF] bg-white px-4 py-2 text-sm font-medium text-[#14221D] hover:bg-[#EFF3F1]"
              >
                Show all doses
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {TIME_WINDOWS.map((win) => {
              const items = filteredDoses.filter((d) => d.windowKey === win.key);
              if (items.length === 0) return null;
              return (
                <div key={win.key}>
                  <div className="mb-2 flex items-baseline justify-between px-1">
                    <h3 className="text-sm font-semibold text-[#14221D]">
                      {win.label}
                    </h3>
                    <span className="font-mono text-xs text-[#667770] tabular-nums">
                      {win.rangeLabel}
                    </span>
                  </div>

                  <div className="rounded-2xl border border-[#DCE3DF] bg-white">
                    {items.map((dose, idx) => {
                      const isDone =
                        dose.state === 'taken' || dose.state === 'skipped';
                      const showSnoozeMenu = snoozeOpenKey === dose.key;
                      return (
                        <div
                          key={dose.key}
                          className={`flex flex-col gap-3 px-4 py-4 transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-[#F6F8F7]/70 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                            idx > 0 ? 'border-t border-[#EFF3F1]' : ''
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-4">
                            <span className="font-mono w-[70px] shrink-0 text-sm font-medium text-[#14221D] tabular-nums">
                              {formatTimeDisplay(
                                dose.scheduledTime,
                                preferences.use24HourClock
                              )}
                            </span>
                            <MedicineIcon
                              form={dose.medicine.form}
                              color={dose.medicine.color}
                            />
                            <div className="min-w-0 flex-1">
                              <p
                                className={`truncate text-sm font-semibold ${
                                  isDone
                                    ? 'text-[#4F5F58]'
                                    : 'text-[#14221D]'
                                }`}
                              >
                                {dose.medicine.name}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-[#667770] tabular-nums">
                                <span>
                                  {dose.medicine.dosageAmount}{' '}
                                  {dose.medicine.dosageUnit}
                                </span>
                                <span
                                  className="mx-1.5 text-[#C7D1CC]"
                                  aria-hidden="true"
                                >
                                  ·
                                </span>
                                <span>{dose.medicine.instructions}</span>
                              </p>
                              <div className="mt-1 sm:hidden">
                                {renderStateLabel(dose)}
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center justify-between gap-4 pl-[86px] sm:justify-end sm:pl-0">
                            <div className="hidden sm:block">
                              {renderStateLabel(dose)}
                            </div>

                            {isDone ? (
                              <button
                                type="button"
                                onClick={() => onUndoDose(dose)}
                                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-[#4F5F58] transition-colors hover:bg-[#EFF3F1] hover:text-[#14221D]"
                              >
                                <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
                                <span>Undo</span>
                              </button>
                            ) : (
                              <div className="relative flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onMarkTaken(dose)}
                                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-[#0F6A57] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#0B5344]"
                                >
                                  <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                                  <span>Take</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSnoozeOpenKey(
                                      showSnoozeMenu ? null : dose.key
                                    )
                                  }
                                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#DCE3DF] bg-white px-3 py-1.5 text-xs font-medium text-[#14221D] transition-colors hover:bg-[#EFF3F1]"
                                >
                                  <Clock className="h-3.5 w-3.5 text-[#4F5F58]" strokeWidth={2} />
                                  <span>Snooze</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onSkipDose(dose)}
                                  title="Skip dose"
                                  aria-label={`Skip ${dose.medicine.name}`}
                                  className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg text-[#667770] transition-colors hover:bg-[#EFF3F1] hover:text-[#14221D]"
                                >
                                  <SkipForward className="h-4 w-4" strokeWidth={2} />
                                </button>

                                {showSnoozeMenu && (
                                  <div className="absolute right-0 top-10 z-20 flex w-36 flex-col rounded-xl border border-[#DCE3DF] bg-white p-1 shadow-lg">
                                    {[10, 15, 30, 60].map((mins) => (
                                      <button
                                        key={mins}
                                        type="button"
                                        onClick={() => {
                                          onSnoozeDose(dose, mins);
                                          setSnoozeOpenKey(null);
                                        }}
                                        className="rounded-lg px-3 py-2 text-left text-xs font-medium text-[#14221D] transition-colors hover:bg-[#EFF3F1]"
                                      >
                                        Snooze {mins === 60 ? '1 hour' : `${mins} min`}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

import {
  DerivedDoseState,
  DoseLog,
  Medicine,
  ScheduledDose,
  TimeWindowKey,
} from '../types';

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function addDays(dateKey: string, delta: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

export function diffDays(aKey: string, bKey: string): number {
  const a = parseDateKey(aKey).getTime();
  const b = parseDateKey(bKey).getTime();
  return Math.round((b - a) / 86400000);
}

export function makeDoseDate(dateKey: string, hhmm: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

export function toTimeKey(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatTimeDisplay(hhmm: string, use24Hour: boolean): string {
  const [hh, mm] = hhmm.split(':').map(Number);
  if (use24Hour) {
    return `${pad2(hh)}:${pad2(mm)}`;
  }
  const period = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${pad2(mm)} ${period}`;
}

export function formatClockNow(date: Date, use24Hour: boolean): string {
  const hh = date.getHours();
  const mm = date.getMinutes();
  if (use24Hour) {
    return `${pad2(hh)}:${pad2(mm)}`;
  }
  const period = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${pad2(mm)} ${period}`;
}

export function formatLoggedTime(iso: string, use24Hour: boolean): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return formatTimeDisplay(toTimeKey(d), use24Hour);
}

export function formatLongDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function formatGreeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getTimeWindow(hhmm: string): TimeWindowKey {
  const hour = Number(hhmm.split(':')[0]);
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'bedtime';
}

export function formatCountdown(msDiff: number): string {
  const absMin = Math.round(Math.abs(msDiff) / 60000);
  if (absMin === 0) return 'now';
  const hours = Math.floor(absMin / 60);
  const mins = absMin % 60;
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (mins > 0 || hours === 0) parts.push(`${mins}m`);
  const label = parts.join(' ');
  return msDiff >= 0 ? `in ${label}` : `${label} ago`;
}

export function makeDoseKey(
  dateKey: string,
  medicineId: string,
  scheduledTime: string
): string {
  return `${dateKey}_${medicineId}_${scheduledTime}`;
}

export function isMedicineScheduledOnDate(med: Medicine, dateKey: string): boolean {
  if (!med.active) return false;
  if (dateKey < med.startDate) return false;
  if (med.endDate && dateKey > med.endDate) return false;

  if (med.frequency === 'daily') return true;
  if (med.frequency === 'specific_days') {
    const day = parseDateKey(dateKey).getDay();
    return med.daysOfWeek.includes(day);
  }
  if (med.frequency === 'every_other_day') {
    const delta = diffDays(med.startDate, dateKey);
    return delta >= 0 && delta % 2 === 0;
  }
  return false;
}

export function deriveDoseState(
  scheduledDate: Date,
  now: Date,
  log: DoseLog | undefined,
  graceWindowMinutes: number
): DerivedDoseState {
  if (log) {
    if (log.status === 'taken') return 'taken';
    if (log.status === 'skipped') return 'skipped';
    if (log.status === 'snoozed' && log.snoozeUntil) {
      const snoozeTarget = new Date(log.snoozeUntil).getTime();
      if (now.getTime() < snoozeTarget) return 'snoozed';
      return 'due';
    }
  }

  const diffMin = (now.getTime() - scheduledDate.getTime()) / 60000;
  if (diffMin < -5) return 'upcoming';
  if (diffMin <= graceWindowMinutes) return 'due';
  return 'overdue';
}

export function buildScheduledDosesForDate(
  dateKey: string,
  medicines: Medicine[],
  logsById: Record<string, DoseLog>,
  now: Date,
  graceWindowMinutes: number
): ScheduledDose[] {
  const result: ScheduledDose[] = [];
  for (const med of medicines) {
    if (!isMedicineScheduledOnDate(med, dateKey)) continue;
    for (const time of med.times) {
      const key = makeDoseKey(dateKey, med.id, time);
      const scheduledDateObj = makeDoseDate(dateKey, time);
      const log = logsById[key];
      const state = deriveDoseState(scheduledDateObj, now, log, graceWindowMinutes);
      result.push({
        key,
        date: dateKey,
        scheduledTime: time,
        scheduledDateObj,
        medicine: med,
        log,
        state,
        windowKey: getTimeWindow(time),
      });
    }
  }
  result.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
  return result;
}

export function formatFrequencySummary(med: Medicine): string {
  if (med.frequency === 'daily') return 'Every day';
  if (med.frequency === 'every_other_day') return 'Every other day';
  const labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const sorted = [...med.daysOfWeek].sort((a, b) => a - b);
  if (sorted.length === 7) return 'Every day';
  if (sorted.length === 5 && !sorted.includes(0) && !sorted.includes(6)) {
    return 'Weekdays';
  }
  if (sorted.length === 2 && sorted.includes(0) && sorted.includes(6)) {
    return 'Weekends';
  }
  return sorted.map((d) => labels[d]).join(', ');
}

export function calculateStreak(
  medicines: Medicine[],
  logsById: Record<string, DoseLog>,
  todayKey: string,
  now: Date,
  graceWindowMinutes: number
): number {
  let streak = 0;
  for (let offset = 0; offset < 60; offset++) {
    const key = addDays(todayKey, -offset);
    const doses = buildScheduledDosesForDate(
      key,
      medicines,
      logsById,
      now,
      graceWindowMinutes
    );
    if (doses.length === 0) continue;

    if (offset === 0) {
      const completedToday = doses.every((d) => d.state === 'taken');
      if (completedToday) {
        streak += 1;
      }
      continue;
    }

    const allTaken = doses.every((d) => d.state === 'taken');
    if (allTaken) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export function buildWeekDateKeys(anchorDateKey: string): string[] {
  const keys: string[] = [];
  for (let i = -3; i <= 3; i++) {
    keys.push(addDays(anchorDateKey, i));
  }
  return keys;
}

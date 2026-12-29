import { DoseLog, Medicine, ReminderPreferences } from '../types';
import { addDays, makeDoseKey, pad2, toDateKey } from './dateUtils';

export const DEFAULT_PREFERENCES: ReminderPreferences = {
  soundEnabled: true,
  browserNotifications: false,
  defaultSnoozeMinutes: 15,
  graceWindowMinutes: 60,
  use24HourClock: false,
};

export function createSeedData(now: Date = new Date()): {
  medicines: Medicine[];
  logs: Record<string, DoseLog>;
} {
  const todayKey = toDateKey(now);
  const startDate = addDays(todayKey, -30);

  // Calibrate one time shortly after the current hour so there's a helpful upcoming reminder today
  const currentHour = now.getHours();
  const nextReminderHour = (currentHour + 1) % 24;
  const upcomingTime = `${pad2(nextReminderHour)}:00`;

  const afternoonTime =
    upcomingTime === '13:00' ? '14:30' : currentHour < 13 ? '13:00' : upcomingTime;

  const medicines: Medicine[] = [
    {
      id: 'med_lisinopril',
      name: 'Lisinopril',
      dosageAmount: '10',
      dosageUnit: 'mg',
      form: 'tablet',
      color: 'spruce',
      instructions: 'Empty stomach',
      times: ['07:30'],
      frequency: 'daily',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startDate,
      quantityRemaining: 24,
      refillThreshold: 10,
      prescriber: 'Dr. Hannah Ortiz',
      notes: 'Take with a full glass of water.',
      active: true,
      createdAt: new Date(now.getTime() - 30 * 86400000).toISOString(),
    },
    {
      id: 'med_vitamin_d3',
      name: 'Vitamin D3',
      dosageAmount: '2000',
      dosageUnit: 'IU',
      form: 'capsule',
      color: 'amber',
      instructions: 'With food',
      times: ['08:30'],
      frequency: 'daily',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startDate,
      quantityRemaining: 42,
      refillThreshold: 14,
      prescriber: 'Primary care',
      notes: 'Best absorbed alongside breakfast.',
      active: true,
      createdAt: new Date(now.getTime() - 30 * 86400000).toISOString(),
    },
    {
      id: 'med_metformin',
      name: 'Metformin',
      dosageAmount: '500',
      dosageUnit: 'mg',
      form: 'tablet',
      color: 'teal',
      instructions: 'With food',
      times: [afternoonTime, '19:30'].filter(
        (v, idx, arr) => arr.indexOf(v) === idx
      ).sort(),
      frequency: 'daily',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startDate,
      quantityRemaining: 8,
      refillThreshold: 14,
      prescriber: 'Dr. Hannah Ortiz',
      notes: 'Refill requested at neighborhood pharmacy.',
      active: true,
      createdAt: new Date(now.getTime() - 30 * 86400000).toISOString(),
    },
    {
      id: 'med_omega3',
      name: 'Omega-3 Fish Oil',
      dosageAmount: '1000',
      dosageUnit: 'mg',
      form: 'capsule',
      color: 'indigo',
      instructions: 'After meal',
      times: ['18:30'],
      frequency: 'specific_days',
      daysOfWeek: [1, 2, 3, 4, 5],
      startDate,
      quantityRemaining: 30,
      refillThreshold: 10,
      notes: 'Weekdays only.',
      active: true,
      createdAt: new Date(now.getTime() - 25 * 86400000).toISOString(),
    },
    {
      id: 'med_magnesium',
      name: 'Magnesium Glycinate',
      dosageAmount: '200',
      dosageUnit: 'mg',
      form: 'tablet',
      color: 'slate',
      instructions: 'Before sleep',
      times: ['21:30'],
      frequency: 'daily',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startDate,
      quantityRemaining: 19,
      refillThreshold: 10,
      notes: 'Helps unwind 30 minutes before bed.',
      active: true,
      createdAt: new Date(now.getTime() - 20 * 86400000).toISOString(),
    },
  ];

  const logs: Record<string, DoseLog> = {};

  // Build 14 days of realistic historical logs
  for (let offset = 14; offset >= 1; offset--) {
    const dayKey = addDays(todayKey, -offset);
    const dayOfWeek = new Date(
      Number(dayKey.slice(0, 4)),
      Number(dayKey.slice(5, 7)) - 1,
      Number(dayKey.slice(8, 10))
    ).getDay();

    for (const med of medicines) {
      if (med.frequency === 'specific_days' && !med.daysOfWeek.includes(dayOfWeek)) {
        continue;
      }
      for (const time of med.times) {
        const key = makeDoseKey(dayKey, med.id, time);
        const [hh, mm] = time.split(':').map(Number);
        const loggedDate = new Date(
          Number(dayKey.slice(0, 4)),
          Number(dayKey.slice(5, 7)) - 1,
          Number(dayKey.slice(8, 10)),
          hh,
          mm + (offset % 9),
          0,
          0
        );

        // Deterministic gentle variation so history chart feels authentic
        const isSkipped =
          (offset === 5 && med.id === 'med_omega3') ||
          (offset === 11 && med.id === 'med_magnesium');
        const isMissed =
          offset === 8 && med.id === 'med_metformin' && time === '19:30';

        if (isMissed) continue;

        logs[key] = {
          id: key,
          medicineId: med.id,
          medicineName: med.name,
          dosageLabel: `${med.dosageAmount} ${med.dosageUnit}`,
          date: dayKey,
          scheduledTime: time,
          status: isSkipped ? 'skipped' : 'taken',
          loggedAt: loggedDate.toISOString(),
          note: isSkipped ? 'Out for dinner' : undefined,
        };
      }
    }
  }

  // Mark earlier morning doses today as already taken so Today has crisp visual progress
  const currentTotalMin = now.getHours() * 60 + now.getMinutes();
  for (const med of medicines) {
    if (med.frequency === 'specific_days' && !med.daysOfWeek.includes(now.getDay())) {
      continue;
    }
    for (const time of med.times) {
      const [hh, mm] = time.split(':').map(Number);
      const schedMin = hh * 60 + mm;
      if (schedMin < currentTotalMin - 60) {
        const key = makeDoseKey(todayKey, med.id, time);
        const loggedDate = new Date(now);
        loggedDate.setHours(hh, Math.min(59, mm + 4), 0, 0);
        logs[key] = {
          id: key,
          medicineId: med.id,
          medicineName: med.name,
          dosageLabel: `${med.dosageAmount} ${med.dosageUnit}`,
          date: todayKey,
          scheduledTime: time,
          status: 'taken',
          loggedAt: loggedDate.toISOString(),
        };
      }
    }
  }

  return { medicines, logs };
}

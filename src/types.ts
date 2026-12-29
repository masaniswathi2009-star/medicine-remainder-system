export type MedicineForm =
  | 'tablet'
  | 'capsule'
  | 'liquid'
  | 'drops'
  | 'inhaler'
  | 'injection';

export type InstructionType =
  | 'With food'
  | 'Before meal'
  | 'After meal'
  | 'Empty stomach'
  | 'Before sleep'
  | 'No restriction';

export type FrequencyType = 'daily' | 'specific_days' | 'every_other_day';

export type DoseStatus = 'taken' | 'skipped' | 'snoozed';

export type DerivedDoseState =
  | 'taken'
  | 'skipped'
  | 'snoozed'
  | 'due'
  | 'overdue'
  | 'upcoming';

export type NavTab = 'today' | 'schedule' | 'cabinet' | 'history';

export type TimeWindowKey = 'morning' | 'afternoon' | 'evening' | 'bedtime';

export type MedicineColor =
  | 'spruce'
  | 'slate'
  | 'amber'
  | 'indigo'
  | 'rose'
  | 'teal';

export interface Medicine {
  id: string;
  name: string;
  dosageAmount: string;
  dosageUnit: string;
  form: MedicineForm;
  color: MedicineColor;
  instructions: InstructionType;
  times: string[]; // 'HH:MM' 24-hour format, sorted ascending
  frequency: FrequencyType;
  daysOfWeek: number[]; // 0 = Sun ... 6 = Sat
  startDate: string; // 'YYYY-MM-DD'
  endDate?: string; // 'YYYY-MM-DD'
  quantityRemaining: number;
  refillThreshold: number;
  prescriber?: string;
  notes?: string;
  active: boolean;
  createdAt: string;
}

export interface DoseLog {
  id: string; // `${date}_${medicineId}_${scheduledTime}`
  medicineId: string;
  medicineName: string;
  dosageLabel: string;
  date: string; // 'YYYY-MM-DD'
  scheduledTime: string; // 'HH:MM'
  status: DoseStatus;
  loggedAt: string; // ISO string
  snoozeUntil?: string; // ISO string
  note?: string;
}

export interface ScheduledDose {
  key: string; // `${date}_${medicineId}_${scheduledTime}`
  date: string;
  scheduledTime: string;
  scheduledDateObj: Date;
  medicine: Medicine;
  log?: DoseLog;
  state: DerivedDoseState;
  windowKey: TimeWindowKey;
}

export interface ReminderPreferences {
  soundEnabled: boolean;
  browserNotifications: boolean;
  defaultSnoozeMinutes: number;
  graceWindowMinutes: number; // after which unlogged dose becomes overdue
  use24HourClock: boolean;
}

export const MEDICINE_COLOR_MAP: Record<
  MedicineColor,
  { label: string; bg: string; fg: string; swatch: string }
> = {
  spruce: {
    label: 'Spruce',
    bg: 'bg-[#E6F2EE]',
    fg: 'text-[#0F6A57]',
    swatch: '#0F6A57',
  },
  slate: {
    label: 'Slate',
    bg: 'bg-[#EAEFF1]',
    fg: 'text-[#334852]',
    swatch: '#334852',
  },
  amber: {
    label: 'Amber',
    bg: 'bg-[#FAF1E1]',
    fg: 'text-[#9A580A]',
    swatch: '#B46910',
  },
  indigo: {
    label: 'Indigo',
    bg: 'bg-[#EBEEF8]',
    fg: 'text-[#384B8C]',
    swatch: '#384B8C',
  },
  rose: {
    label: 'Rose',
    bg: 'bg-[#F8EAEB]',
    fg: 'text-[#8C3643]',
    swatch: '#8C3643',
  },
  teal: {
    label: 'Sea',
    bg: 'bg-[#E5F2F4]',
    fg: 'text-[#18606E]',
    swatch: '#18606E',
  },
};

export const FORM_OPTIONS: { value: MedicineForm; label: string }[] = [
  { value: 'tablet', label: 'Tablet' },
  { value: 'capsule', label: 'Capsule' },
  { value: 'liquid', label: 'Liquid' },
  { value: 'drops', label: 'Drops' },
  { value: 'inhaler', label: 'Inhaler' },
  { value: 'injection', label: 'Injection' },
];

export const UNIT_OPTIONS = ['mg', 'mcg', 'g', 'mL', 'IU', 'drops', 'puff', 'unit'];

export const INSTRUCTION_OPTIONS: InstructionType[] = [
  'With food',
  'Before meal',
  'After meal',
  'Empty stomach',
  'Before sleep',
  'No restriction',
];

export const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAY_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const TIME_WINDOWS: {
  key: TimeWindowKey;
  label: string;
  rangeLabel: string;
}[] = [
  { key: 'morning', label: 'Morning', rangeLabel: '05:00 – 11:59' },
  { key: 'afternoon', label: 'Afternoon', rangeLabel: '12:00 – 16:59' },
  { key: 'evening', label: 'Evening', rangeLabel: '17:00 – 20:59' },
  { key: 'bedtime', label: 'Bedtime', rangeLabel: '21:00 – 04:59' },
];

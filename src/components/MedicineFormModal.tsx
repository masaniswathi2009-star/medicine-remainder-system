import { FormEvent, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  DAY_LABELS,
  FORM_OPTIONS,
  FrequencyType,
  INSTRUCTION_OPTIONS,
  InstructionType,
  MEDICINE_COLOR_MAP,
  Medicine,
  MedicineColor,
  MedicineForm,
  UNIT_OPTIONS,
} from '../types';
import { toDateKey } from '../lib/dateUtils';

interface MedicineFormModalProps {
  open: boolean;
  editingMedicine: Medicine | null;
  onSave: (medicine: Medicine) => void;
  onClose: () => void;
}

const COLOR_KEYS: MedicineColor[] = [
  'spruce',
  'teal',
  'indigo',
  'amber',
  'rose',
  'slate',
];

export function MedicineFormModal({
  open,
  editingMedicine,
  onSave,
  onClose,
}: MedicineFormModalProps) {
  const [name, setName] = useState(editingMedicine?.name ?? '');
  const [dosageAmount, setDosageAmount] = useState(
    editingMedicine?.dosageAmount ?? ''
  );
  const [dosageUnit, setDosageUnit] = useState(
    editingMedicine?.dosageUnit ?? 'mg'
  );
  const [form, setForm] = useState<MedicineForm>(
    editingMedicine?.form ?? 'tablet'
  );
  const [color, setColor] = useState<MedicineColor>(
    editingMedicine?.color ?? 'spruce'
  );
  const [instructions, setInstructions] = useState<InstructionType>(
    editingMedicine?.instructions ?? 'With food'
  );
  const [times, setTimes] = useState<string[]>(
    editingMedicine?.times.length ? [...editingMedicine.times] : ['08:00']
  );
  const [frequency, setFrequency] = useState<FrequencyType>(
    editingMedicine?.frequency ?? 'daily'
  );
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    editingMedicine?.daysOfWeek.length
      ? [...editingMedicine.daysOfWeek]
      : [1, 2, 3, 4, 5]
  );
  const [startDate, setStartDate] = useState(
    editingMedicine?.startDate ?? toDateKey(new Date())
  );
  const [endDate, setEndDate] = useState(editingMedicine?.endDate ?? '');
  const [quantityRemaining, setQuantityRemaining] = useState(
    String(editingMedicine?.quantityRemaining ?? 30)
  );
  const [refillThreshold, setRefillThreshold] = useState(
    String(editingMedicine?.refillThreshold ?? 7)
  );
  const [prescriber, setPrescriber] = useState(
    editingMedicine?.prescriber ?? ''
  );
  const [notes, setNotes] = useState(editingMedicine?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleAddTime = () => {
    const candidate =
      times.length === 1
        ? '20:00'
        : times.length === 2
          ? '13:00'
          : '18:00';
    setTimes((prev) => [...prev, candidate]);
  };

  const handleUpdateTime = (idx: number, value: string) => {
    setTimes((prev) => prev.map((t, i) => (i === idx ? value : t)));
  };

  const handleRemoveTime = (idx: number) => {
    setTimes((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleDay = (day: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedDose = dosageAmount.trim();
    if (!trimmedName) {
      setError('Enter a medicine name.');
      return;
    }
    if (!trimmedDose) {
      setError('Enter a dosage amount.');
      return;
    }
    const cleanTimes = Array.from(
      new Set(times.filter((t) => /^\d{2}:\d{2}$/.test(t)))
    ).sort();
    if (cleanTimes.length === 0) {
      setError('Add at least one valid reminder time.');
      return;
    }
    if (frequency === 'specific_days' && daysOfWeek.length === 0) {
      setError('Choose at least one day of the week.');
      return;
    }
    if (endDate && endDate < startDate) {
      setError('End date cannot be earlier than the start date.');
      return;
    }

    const qty = Math.max(0, Math.floor(Number(quantityRemaining) || 0));
    const threshold = Math.max(0, Math.floor(Number(refillThreshold) || 0));

    const record: Medicine = {
      id:
        editingMedicine?.id ??
        `med_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: trimmedName,
      dosageAmount: trimmedDose,
      dosageUnit,
      form,
      color,
      instructions,
      times: cleanTimes,
      frequency,
      daysOfWeek:
        frequency === 'daily'
          ? [0, 1, 2, 3, 4, 5, 6]
          : [...daysOfWeek].sort((a, b) => a - b),
      startDate,
      endDate: endDate || undefined,
      quantityRemaining: qty,
      refillThreshold: threshold,
      prescriber: prescriber.trim() || undefined,
      notes: notes.trim() || undefined,
      active: editingMedicine?.active ?? true,
      createdAt: editingMedicine?.createdAt ?? new Date().toISOString(),
    };

    onSave(record);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14221D]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="med-form-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#DCE3DF] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#DCE3DF] px-6 py-4">
          <h2
            id="med-form-title"
            className="font-display text-lg font-semibold text-[#14221D]"
          >
            {editingMedicine ? 'Edit medicine' : 'Add medicine'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#4F5F58] transition-colors hover:bg-[#EFF3F1] hover:text-[#14221D]"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {error && (
              <div className="rounded-lg border border-[#F2D5D5] bg-[#FBEAEA] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
                {error}
              </div>
            )}

            {/* Name */}
            <div>
              <label
                htmlFor="med-name"
                className="block text-xs font-medium text-[#4F5F58]"
              >
                Medicine name
              </label>
              <input
                id="med-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                placeholder="e.g., Amoxicillin, Vitamin D3"
                className="mt-1.5 w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 text-sm text-[#14221D] placeholder:text-[#667770]/70"
                autoFocus
              />
            </div>

            {/* Dosage + Unit + Form */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="med-dose"
                  className="block text-xs font-medium text-[#4F5F58]"
                >
                  Dosage
                </label>
                <input
                  id="med-dose"
                  type="text"
                  value={dosageAmount}
                  onChange={(e) => {
                    setDosageAmount(e.target.value);
                    setError(null);
                  }}
                  placeholder="500"
                  className="mt-1.5 w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 font-mono text-sm text-[#14221D] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="med-unit"
                  className="block text-xs font-medium text-[#4F5F58]"
                >
                  Unit
                </label>
                <select
                  id="med-unit"
                  value={dosageUnit}
                  onChange={(e) => setDosageUnit(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 text-sm text-[#14221D]"
                >
                  {UNIT_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="med-form"
                  className="block text-xs font-medium text-[#4F5F58]"
                >
                  Form
                </label>
                <select
                  id="med-form"
                  value={form}
                  onChange={(e) => setForm(e.target.value as MedicineForm)}
                  className="mt-1.5 w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 text-sm text-[#14221D]"
                >
                  {FORM_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Instructions + Color */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="med-instructions"
                  className="block text-xs font-medium text-[#4F5F58]"
                >
                  Instructions
                </label>
                <select
                  id="med-instructions"
                  value={instructions}
                  onChange={(e) =>
                    setInstructions(e.target.value as InstructionType)
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 text-sm text-[#14221D]"
                >
                  {INSTRUCTION_OPTIONS.map((inst) => (
                    <option key={inst} value={inst}>
                      {inst}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#4F5F58]">
                  Marker color
                </span>
                <div className="mt-2 flex items-center gap-2">
                  {COLOR_KEYS.map((ck) => {
                    const entry = MEDICINE_COLOR_MAP[ck];
                    const selected = color === ck;
                    return (
                      <button
                        key={ck}
                        type="button"
                        onClick={() => setColor(ck)}
                        aria-label={entry.label}
                        className={`flex h-8 w-8 items-center justify-center rounded-full border transition-transform ${
                          selected
                            ? 'scale-105 border-[#14221D] ring-2 ring-[#14221D]/15'
                            : 'border-transparent hover:scale-105'
                        }`}
                      >
                        <span
                          className="h-5 w-5 rounded-full"
                          style={{ backgroundColor: entry.swatch }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <hr className="border-[#EFF3F1]" />

            {/* Reminder Times */}
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#4F5F58]">
                  Reminder times
                </span>
                {times.length < 6 && (
                  <button
                    type="button"
                    onClick={handleAddTime}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0F6A57] hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>Add time</span>
                  </button>
                )}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {times.map((t, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      type="time"
                      value={t}
                      onChange={(e) => handleUpdateTime(idx, e.target.value)}
                      className="w-full rounded-lg border border-[#DCE3DF] bg-white px-2.5 py-2 font-mono text-sm text-[#14221D] tabular-nums"
                    />
                    {times.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveTime(idx)}
                        aria-label="Remove time"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#667770] hover:bg-[#FBEAEA] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Frequency */}
            <div>
              <span className="block text-xs font-medium text-[#4F5F58]">
                Frequency
              </span>
              <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg bg-[#EFF3F1] p-1">
                {(
                  [
                    { id: 'daily', label: 'Every day' },
                    { id: 'specific_days', label: 'Specific days' },
                    { id: 'every_other_day', label: 'Every other day' },
                  ] as { id: FrequencyType; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFrequency(opt.id)}
                    className={`min-h-[34px] rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                      frequency === opt.id
                        ? 'bg-white text-[#14221D] shadow-xs'
                        : 'text-[#4F5F58] hover:text-[#14221D]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {frequency === 'specific_days' && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {DAY_LABELS.map((label, dayIdx) => {
                    const active = daysOfWeek.includes(dayIdx);
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => toggleDay(dayIdx)}
                        className={`min-h-[36px] min-w-[46px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#0F6A57] bg-[#0F6A57] text-white'
                            : 'border-[#DCE3DF] bg-white text-[#4F5F58] hover:border-[#C7D1CC]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Start / End Dates */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="med-start"
                  className="block text-xs font-medium text-[#4F5F58]"
                >
                  Start date
                </label>
                <input
                  id="med-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 font-mono text-sm text-[#14221D] tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="med-end"
                  className="block text-xs font-medium text-[#4F5F58]"
                >
                  End date (optional)
                </label>
                <input
                  id="med-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 font-mono text-sm text-[#14221D] tabular-nums"
                />
              </div>
            </div>

            <hr className="border-[#EFF3F1]" />

            {/* Inventory */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="med-qty"
                  className="block text-xs font-medium text-[#4F5F58]"
                >
                  Doses remaining
                </label>
                <input
                  id="med-qty"
                  type="number"
                  min="0"
                  value={quantityRemaining}
                  onChange={(e) => setQuantityRemaining(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 font-mono text-sm text-[#14221D] tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="med-refill"
                  className="block text-xs font-medium text-[#4F5F58]"
                >
                  Refill alert at
                </label>
                <input
                  id="med-refill"
                  type="number"
                  min="0"
                  value={refillThreshold}
                  onChange={(e) => setRefillThreshold(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 font-mono text-sm text-[#14221D] tabular-nums"
                />
              </div>
            </div>

            {/* Prescriber & Notes */}
            <div>
              <label
                htmlFor="med-prescriber"
                className="block text-xs font-medium text-[#4F5F58]"
              >
                Prescriber or source (optional)
              </label>
              <input
                id="med-prescriber"
                type="text"
                value={prescriber}
                onChange={(e) => setPrescriber(e.target.value)}
                placeholder="e.g., Dr. Ortiz"
                className="mt-1.5 w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 text-sm text-[#14221D] placeholder:text-[#667770]/70"
              />
            </div>

            <div>
              <label
                htmlFor="med-notes"
                className="block text-xs font-medium text-[#4F5F58]"
              >
                Notes (optional)
              </label>
              <textarea
                id="med-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Helpful reminder notes or side effects to watch for"
                className="mt-1.5 w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 text-sm text-[#14221D] placeholder:text-[#667770]/70"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#DCE3DF] bg-[#F6F8F7] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-lg px-4 py-2 text-sm font-medium text-[#4F5F58] transition-colors hover:bg-[#EFF3F1] hover:text-[#14221D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-lg bg-[#0F6A57] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0B5344]"
            >
              {editingMedicine ? 'Save changes' : 'Save medicine'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

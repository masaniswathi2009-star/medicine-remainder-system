import { useState } from 'react';
import { BellRing, Check, Clock, SkipForward, Volume2, X } from 'lucide-react';
import { ReminderPreferences, ScheduledDose } from '../types';
import { formatTimeDisplay } from '../lib/dateUtils';
import { playReminderChime } from '../lib/audioAndNotify';
import { MedicineIcon } from './MedicineIcon';

interface ReminderAlertModalProps {
  dose: ScheduledDose;
  preferences: ReminderPreferences;
  isPreview?: boolean;
  onTake: () => void;
  onSnooze: (minutes: number) => void;
  onSkip: (note?: string) => void;
  onDismiss: () => void;
}

export function ReminderAlertModal({
  dose,
  preferences,
  isPreview = false,
  onTake,
  onSnooze,
  onSkip,
  onDismiss,
}: ReminderAlertModalProps) {
  const [skipping, setSkipping] = useState(false);
  const [skipNote, setSkipNote] = useState('');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14221D]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#DCE3DF] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#EFF3F1] px-6 py-4">
          <div className="flex items-center gap-2 text-sm font-medium text-[#0F6A57]">
            <BellRing className="h-4 w-4" strokeWidth={2} />
            <span>{isPreview ? 'Reminder preview' : 'Time for your medicine'}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={playReminderChime}
              aria-label="Play chime"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#4F5F58] transition-colors hover:bg-[#EFF3F1] hover:text-[#14221D]"
            >
              <Volume2 className="h-4 w-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss reminder"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#4F5F58] transition-colors hover:bg-[#EFF3F1] hover:text-[#14221D]"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        <div className="px-6 py-6">
          <div className="flex items-start gap-4">
            <MedicineIcon
              form={dose.medicine.form}
              color={dose.medicine.color}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-xs font-medium text-[#667770] tabular-nums">
                Scheduled for{' '}
                {formatTimeDisplay(
                  dose.scheduledTime,
                  preferences.use24HourClock
                )}
              </p>
              <h2
                id="reminder-modal-title"
                className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#14221D]"
              >
                {dose.medicine.name}
              </h2>
              <p className="mt-1 text-sm text-[#4F5F58] tabular-nums">
                <span>
                  {dose.medicine.dosageAmount} {dose.medicine.dosageUnit}
                </span>
                <span className="mx-1.5 text-[#C7D1CC]" aria-hidden="true">
                  ·
                </span>
                <span className="capitalize">{dose.medicine.form}</span>
                <span className="mx-1.5 text-[#C7D1CC]" aria-hidden="true">
                  ·
                </span>
                <span>{dose.medicine.instructions}</span>
              </p>
              {dose.medicine.notes && (
                <p className="mt-3 rounded-lg bg-[#F6F8F7] px-3 py-2 text-xs text-[#4F5F58]">
                  {dose.medicine.notes}
                </p>
              )}
            </div>
          </div>

          {skipping ? (
            <div className="mt-6 space-y-3 border-t border-[#EFF3F1] pt-5">
              <label
                htmlFor="skip-note-input"
                className="block text-xs font-medium text-[#4F5F58]"
              >
                Reason for skipping (optional)
              </label>
              <input
                id="skip-note-input"
                type="text"
                value={skipNote}
                onChange={(e) => setSkipNote(e.target.value)}
                placeholder="e.g., Already took earlier, away from home"
                className="w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 text-sm text-[#14221D] placeholder:text-[#667770]/70"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSkipping(false)}
                  className="min-h-[40px] rounded-lg px-4 py-2 text-sm font-medium text-[#4F5F58] hover:bg-[#EFF3F1]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => onSkip(skipNote.trim() || undefined)}
                  className="min-h-[40px] rounded-lg bg-[#14221D] px-4 py-2 text-sm font-medium text-white hover:bg-[#233830]"
                >
                  Confirm skip
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-6 space-y-3 border-t border-[#EFF3F1] pt-5">
              <button
                type="button"
                onClick={onTake}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F6A57] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0B5344]"
              >
                <Check className="h-4 w-4" strokeWidth={2.4} />
                <span>Mark as taken</span>
              </button>

              <div className="grid grid-cols-3 gap-2">
                {[10, 30, 60].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onSnooze(mins)}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-[#DCE3DF] bg-white px-2 py-2 text-xs font-medium text-[#14221D] transition-colors hover:bg-[#EFF3F1]"
                  >
                    <Clock className="h-3.5 w-3.5 text-[#4F5F58]" strokeWidth={2} />
                    <span>{mins === 60 ? '1 hr' : `${mins}m`}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSkipping(true)}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium text-[#4F5F58] transition-colors hover:bg-[#EFF3F1] hover:text-[#14221D]"
              >
                <SkipForward className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Skip this dose</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

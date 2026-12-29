import { useState } from 'react';
import { Bell, RotateCcw, Trash2, Volume2, X } from 'lucide-react';
import { ReminderPreferences } from '../types';
import {
  NotificationSupportState,
  getNotificationPermissionState,
  playReminderChime,
  requestBrowserNotificationPermission,
} from '../lib/audioAndNotify';

interface AlertSettingsDrawerProps {
  open: boolean;
  preferences: ReminderPreferences;
  onUpdatePreferences: (next: ReminderPreferences) => void;
  onRestoreSampleData: () => void;
  onClearAllData: () => void;
  onClose: () => void;
}

export function AlertSettingsDrawer({
  open,
  preferences,
  onUpdatePreferences,
  onRestoreSampleData,
  onClearAllData,
  onClose,
}: AlertSettingsDrawerProps) {
  const [notifState, setNotifState] = useState<NotificationSupportState>(() =>
    getNotificationPermissionState()
  );
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  const handleToggleBrowserNotif = async () => {
    if (preferences.browserNotifications) {
      onUpdatePreferences({ ...preferences, browserNotifications: false });
      return;
    }
    const perm = await requestBrowserNotificationPermission();
    setNotifState(perm);
    if (perm === 'granted') {
      onUpdatePreferences({ ...preferences, browserNotifications: true });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#14221D]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-drawer-title"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#DCE3DF] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#DCE3DF] px-6 py-4">
          <h2
            id="settings-drawer-title"
            className="font-display text-lg font-semibold text-[#14221D]"
          >
            Alert settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#4F5F58] transition-colors hover:bg-[#EFF3F1] hover:text-[#14221D]"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {/* Sound Chime */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#14221D]">
                Reminder chime
              </p>
              <p className="mt-0.5 text-xs text-[#667770]">
                Play a gentle three-note chime when a dose becomes due.
              </p>
              <button
                type="button"
                onClick={playReminderChime}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#0F6A57] hover:underline"
              >
                <Volume2 className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Test chime</span>
              </button>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.soundEnabled}
              onClick={() =>
                onUpdatePreferences({
                  ...preferences,
                  soundEnabled: !preferences.soundEnabled,
                })
              }
              className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${
                preferences.soundEnabled ? 'bg-[#0F6A57]' : 'bg-[#C7D1CC]'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  preferences.soundEnabled ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          <hr className="border-[#EFF3F1]" />

          {/* Browser Notifications */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#14221D]">
                Browser notifications
              </p>
              <p className="mt-0.5 text-xs text-[#667770]">
                {notifState === 'unsupported'
                  ? 'Not supported in this browser.'
                  : notifState === 'denied'
                    ? 'Blocked in browser settings. Allow notifications to turn on.'
                    : 'Show a desktop notification even when this tab is in the background.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={
                preferences.browserNotifications && notifState === 'granted'
              }
              disabled={notifState === 'unsupported' || notifState === 'denied'}
              onClick={handleToggleBrowserNotif}
              className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-40 ${
                preferences.browserNotifications && notifState === 'granted'
                  ? 'bg-[#0F6A57]'
                  : 'bg-[#C7D1CC]'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  preferences.browserNotifications && notifState === 'granted'
                    ? 'left-[22px]'
                    : 'left-0.5'
                }`}
              />
            </button>
          </div>

          <hr className="border-[#EFF3F1]" />

          {/* Default Snooze */}
          <div>
            <label
              htmlFor="snooze-select"
              className="block text-sm font-medium text-[#14221D]"
            >
              Default snooze length
            </label>
            <p className="mt-0.5 text-xs text-[#667770]">
              How long the primary snooze button postpones a reminder.
            </p>
            <select
              id="snooze-select"
              value={preferences.defaultSnoozeMinutes}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  defaultSnoozeMinutes: Number(e.target.value),
                })
              }
              className="mt-2.5 w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 text-sm text-[#14221D]"
            >
              <option value={5}>5 minutes</option>
              <option value={10}>10 minutes</option>
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={60}>1 hour</option>
            </select>
          </div>

          {/* Grace Window */}
          <div>
            <label
              htmlFor="grace-select"
              className="block text-sm font-medium text-[#14221D]"
            >
              Grace window before marking missed
            </label>
            <p className="mt-0.5 text-xs text-[#667770]">
              Keep an unlogged dose labeled Due now during this period.
            </p>
            <select
              id="grace-select"
              value={preferences.graceWindowMinutes}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  graceWindowMinutes: Number(e.target.value),
                })
              }
              className="mt-2.5 w-full rounded-lg border border-[#DCE3DF] bg-white px-3 py-2 text-sm text-[#14221D]"
            >
              <option value={30}>30 minutes</option>
              <option value={60}>1 hour</option>
              <option value={120}>2 hours</option>
            </select>
          </div>

          {/* Clock Format */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#14221D]">
                24-hour clock format
              </p>
              <p className="mt-0.5 text-xs text-[#667770]">
                Display scheduled times as 14:30 instead of 2:30 PM.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.use24HourClock}
              onClick={() =>
                onUpdatePreferences({
                  ...preferences,
                  use24HourClock: !preferences.use24HourClock,
                })
              }
              className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${
                preferences.use24HourClock ? 'bg-[#0F6A57]' : 'bg-[#C7D1CC]'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  preferences.use24HourClock ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          <hr className="border-[#EFF3F1]" />

          {/* Local Data Controls */}
          <div className="space-y-3">
            <p className="text-sm font-medium text-[#14221D]">Your data</p>
            <p className="text-xs leading-relaxed text-[#667770]">
              Medicines, reminder preferences, and dose history are stored
              locally in this browser.
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onRestoreSampleData();
                  setConfirmClear(false);
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[#DCE3DF] bg-white px-4 py-2 text-xs font-medium text-[#14221D] transition-colors hover:bg-[#EFF3F1]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Load sample schedule</span>
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[#F2D5D5] bg-white px-4 py-2 text-xs font-medium text-[#B91C1C] transition-colors hover:bg-[#FBEAEA]"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Clear all local data</span>
                </button>
              ) : (
                <div className="rounded-xl border border-[#F2D5D5] bg-[#FBEAEA]/60 p-3">
                  <p className="text-xs font-medium text-[#B91C1C]">
                    Remove all medicines and dose logs from this browser?
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllData();
                        setConfirmClear(false);
                        onClose();
                      }}
                      className="min-h-[34px] rounded-lg bg-[#B91C1C] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#991B1B]"
                    >
                      Yes, clear all
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="min-h-[34px] rounded-lg px-3 py-1.5 text-xs font-medium text-[#4F5F58] hover:bg-white"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-[#DCE3DF] px-6 py-4">
          <div className="flex items-center gap-2 text-xs text-[#667770]">
            <Bell className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>Keep this tab open for automatic timed chimes.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

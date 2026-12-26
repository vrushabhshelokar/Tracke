import { useState } from 'react';
import { Cloud, CloudOff, Download, LogOut, Shield, Sun, Moon, RefreshCw } from 'lucide-react';
import type { UserSettings } from '../types';
import { hashPin } from '../lib/format';

interface SettingsViewProps {
  settings: UserSettings;
  userEmail: string | null;
  isSupabaseReady: boolean;
  isOnline: boolean;
  pendingCount: number;
  onUpdateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  onManualSync: () => Promise<void>;
  onExportCSV: () => void;
  onExportJSON: () => void;
  onSignOut: () => Promise<void>;
}

export function SettingsView({
  settings,
  userEmail,
  isSupabaseReady,
  isOnline,
  pendingCount,
  onUpdateSettings,
  onManualSync,
  onExportCSV,
  onExportJSON,
  onSignOut,
}: SettingsViewProps) {
  const [goalName, setGoalName] = useState(settings.goalName);
  const [goalTarget, setGoalTarget] = useState(String(settings.goalTarget));
  const [newPin, setNewPin] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  function flash(msg: string) {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2000);
  }

  async function saveGoal(e: React.FormEvent) {
    e.preventDefault();
    const target = Math.max(100, Number(goalTarget) || 100000);
    await onUpdateSettings({ goalName: goalName.trim() || 'MacBook', goalTarget: target });
    flash('Goal updated!');
  }

  async function handleSavePin(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) {
      flash('Enter a 4-digit PIN');
      return;
    }
    const pinHash = await hashPin(newPin);
    await onUpdateSettings({ pinHash });
    setNewPin('');
    flash('App PIN enabled!');
  }

  async function handleRemovePin() {
    await onUpdateSettings({ pinHash: null });
    flash('App PIN removed');
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Settings</h2>
        {savedNotice && (
          <span className="text-[11px] font-semibold text-emerald-500">{savedNotice}</span>
        )}
      </div>

      {/* Goal Settings */}
      <form
        onSubmit={saveGoal}
        className="bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-4 space-y-3"
      >
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Main Goal Target
        </h3>
        <div className="space-y-1">
          <label className="text-[11px] text-zinc-500 dark:text-zinc-400">Goal Name</label>
          <input
            value={goalName}
            onChange={(e) => setGoalName(e.target.value)}
            className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] text-zinc-500 dark:text-zinc-400">Target Amount (₹)</label>
          <input
            type="number"
            min="100"
            value={goalTarget}
            onChange={(e) => setGoalTarget(e.target.value)}
            className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition"
        >
          Update Goal
        </button>
      </form>

      {/* Sync Status */}
      <div className="bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {isOnline && isSupabaseReady && userEmail ? (
            <Cloud className="w-5 h-5 text-emerald-500 shrink-0" />
          ) : (
            <CloudOff className="w-5 h-5 text-zinc-400 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
              {userEmail ? userEmail : 'Local Offline Mode'}
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {!isSupabaseReady
                ? 'Configure .env for Supabase sync'
                : !isOnline
                ? `Offline • ${pendingCount} pending sync`
                : pendingCount > 0
                ? `${pendingCount} changes waiting to sync`
                : 'Synced with Supabase'}
            </div>
          </div>
        </div>
        {isSupabaseReady && userEmail && (
          <button
            onClick={onManualSync}
            className="p-2 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
            title="Sync now"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* App PIN Lock */}
      <div className="bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-500" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Mobile PIN Lock
            </h3>
          </div>
          {settings.pinHash && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">
              Enabled
            </span>
          )}
        </div>
        {settings.pinHash ? (
          <button
            onClick={handleRemovePin}
            className="w-full py-2 rounded-xl border border-rose-500/30 text-rose-500 text-xs font-semibold hover:bg-rose-500/10 transition"
          >
            Remove PIN Lock
          </button>
        ) : (
          <form onSubmit={handleSavePin} className="flex gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="4-digit PIN"
              className="flex-1 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold"
            >
              Enable
            </button>
          </form>
        )}
      </div>

      {/* Appearance */}
      <div className="bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-4 flex items-center justify-between">
        <div>
          <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Appearance</div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {settings.theme === 'dark' ? 'Dark mode' : 'Light mode'}
          </div>
        </div>
        <button
          onClick={() =>
            onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
          }
          className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-medium flex items-center gap-1.5 text-zinc-800 dark:text-zinc-200"
        >
          {settings.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          Switch
        </button>
      </div>

      {/* Data Backup */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={onExportCSV}
          className="py-2.5 rounded-2xl border bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-xs font-semibold flex items-center justify-center gap-1.5 text-zinc-800 dark:text-zinc-200"
        >
          <Download className="w-3.5 h-3.5" />
          CSV Backup
        </button>
        <button
          onClick={onExportJSON}
          className="py-2.5 rounded-2xl border bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-xs font-semibold flex items-center justify-center gap-1.5 text-zinc-800 dark:text-zinc-200"
        >
          <Download className="w-3.5 h-3.5" />
          JSON Backup
        </button>
      </div>

      {/* Sign out */}
      {userEmail && (
        <button
          onClick={onSignOut}
          className="w-full py-3 rounded-2xl border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-rose-500/10 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      )}
    </div>
  );
}

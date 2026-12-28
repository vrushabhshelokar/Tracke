import { useState } from 'react';
import { ChevronRight, Cloud, CloudOff, Download, LogOut, Moon, RefreshCw, Shield, Sun, Target } from 'lucide-react';
import type { UserSettings } from '../types';
import { hashPin } from '../lib/format';

interface SettingsViewProps {
  settings: UserSettings;
  userEmail: string | null;
  isSupabaseReady: boolean;
  isOnline: boolean;
  pendingCount: number;
  onOpenBudgets: () => void;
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
  onOpenBudgets,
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
    flash('Goal updated');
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
    flash('PIN enabled');
  }

  async function handleRemovePin() {
    await onUpdateSettings({ pinHash: null });
    flash('PIN removed');
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between px-0.5">
        <div>
          <h2 className="text-[20px] font-display font-bold text-zinc-900 dark:text-white">
            Settings
          </h2>
          <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
            Goal target, security &amp; cloud sync
          </p>
        </div>
        {savedNotice && (
          <span className="px-2.5 py-1 rounded-full text-[10.5px] font-semibold bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            {savedNotice}
          </span>
        )}
      </div>

      {/* Goal Settings */}
      <form onSubmit={saveGoal} className="surface-card rounded-[22px] p-4 space-y-3">
        <h3 className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
          Main Goal Target
        </h3>
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Goal Name</label>
          <input
            value={goalName}
            onChange={(e) => setGoalName(e.target.value)}
            className="w-full bg-zinc-50 dark:bg-black/40 border border-black/[0.08] dark:border-white/[0.1] focus:border-emerald-500 focus:outline-none rounded-[14px] px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Target Amount (₹)
          </label>
          <input
            type="number"
            min="100"
            value={goalTarget}
            onChange={(e) => setGoalTarget(e.target.value)}
            className="w-full bg-zinc-50 dark:bg-black/40 border border-black/[0.08] dark:border-white/[0.1] focus:border-emerald-500 focus:outline-none rounded-[14px] px-3.5 py-2.5 text-sm tabular-nums text-zinc-900 dark:text-zinc-100"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded-[14px] bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-zinc-950 font-display font-bold text-xs shadow-[0_6px_18px_-6px_rgba(16,185,129,0.6)] transition active:scale-[0.98]"
        >
          Update Goal
        </button>
      </form>

      {/* Sync Status */}
      <div className="surface-card rounded-[22px] p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-[14px] border shrink-0 flex items-center justify-center ${
              isOnline && isSupabaseReady && userEmail
                ? 'bg-emerald-500/12 border-emerald-500/20 text-emerald-500'
                : 'bg-zinc-500/10 border-zinc-500/15 text-zinc-400'
            }`}
          >
            {isOnline && isSupabaseReady && userEmail ? (
              <Cloud className="w-4.5 h-4.5" />
            ) : (
              <CloudOff className="w-4.5 h-4.5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
              {userEmail ? userEmail : 'Local Offline Mode'}
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {!isSupabaseReady
                ? 'Add Supabase keys in .env to sync'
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
            className="w-9 h-9 rounded-xl bg-white dark:bg-white/[0.06] border border-black/[0.07] dark:border-white/[0.1] flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:border-emerald-500/40 transition active:scale-90"
            title="Sync now"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* App PIN Lock */}
      <div className="surface-card rounded-[22px] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-500" />
            <h3 className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
              Mobile PIN Lock
            </h3>
          </div>
          {settings.pinHash && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-500 border border-emerald-500/20">
              Active
            </span>
          )}
        </div>
        {settings.pinHash ? (
          <button
            onClick={handleRemovePin}
            className="w-full py-2.5 rounded-[14px] border border-rose-500/30 text-rose-500 text-xs font-semibold hover:bg-rose-500/10 transition"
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
              className="flex-1 bg-zinc-50 dark:bg-black/40 border border-black/[0.08] dark:border-white/[0.1] rounded-[14px] px-3.5 py-2.5 text-xs text-zinc-900 dark:text-zinc-100"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-[14px] bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold transition active:scale-95"
            >
              Enable
            </button>
          </form>
        )}
      </div>

      {/* Monthly Budgets */}
      <button
        onClick={onOpenBudgets}
        className="w-full surface-card rounded-[22px] p-4 flex items-center justify-between hover:border-emerald-500/40 transition active:scale-[0.98]"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[14px] bg-emerald-500/12 border border-emerald-500/20 text-emerald-500 flex items-center justify-center">
            <Target className="w-4.5 h-4.5" />
          </div>
          <div className="text-left">
            <div className="text-[13.5px] font-semibold text-zinc-900 dark:text-zinc-100">
              Monthly Budgets
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Manage spending limits per category
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-zinc-400" />
      </button>

      {/* Appearance */}
      <div className="surface-card rounded-[22px] p-4 flex items-center justify-between">
        <div>
          <div className="text-[13.5px] font-semibold text-zinc-900 dark:text-zinc-100">
            Appearance
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {settings.theme === 'dark' ? 'Dark obsidian theme' : 'Clean light theme'}
          </div>
        </div>
        <button
          onClick={() =>
            onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
          }
          className="px-3.5 py-2 rounded-[14px] border border-black/[0.07] dark:border-white/[0.1] bg-white dark:bg-white/[0.06] text-xs font-semibold flex items-center gap-1.5 text-zinc-800 dark:text-zinc-200 transition active:scale-95"
        >
          {settings.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          Switch
        </button>
      </div>

      {/* Data Backup */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          onClick={onExportCSV}
          className="surface-card py-3 rounded-[18px] text-xs font-semibold flex items-center justify-center gap-1.5 text-zinc-800 dark:text-zinc-100 hover:border-emerald-500/40 transition active:scale-95"
        >
          <Download className="w-3.5 h-3.5 text-emerald-500" />
          CSV Backup
        </button>
        <button
          onClick={onExportJSON}
          className="surface-card py-3 rounded-[18px] text-xs font-semibold flex items-center justify-center gap-1.5 text-zinc-800 dark:text-zinc-100 hover:border-emerald-500/40 transition active:scale-95"
        >
          <Download className="w-3.5 h-3.5 text-emerald-500" />
          JSON Backup
        </button>
      </div>

      {/* Sign out */}
      {userEmail && (
        <button
          onClick={onSignOut}
          className="w-full py-3 rounded-[18px] border border-rose-500/30 bg-rose-500/[0.06] text-rose-500 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-rose-500/12 transition active:scale-[0.98]"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      )}
    </div>
  );
}

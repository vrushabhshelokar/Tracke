import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Eye,
  EyeOff,
  Home,
  ListOrdered,
  Moon,
  Plus,
  Settings,
  Sun,
  Target,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { db } from './lib/db';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { enqueueSync, flushSyncQueue, getLocalSettings, pullFromSupabase } from './lib/sync';
import { generateId } from './lib/format';
import {
  DEFAULT_SETTINGS,
  type AppTab,
  type BudgetRecord,
  type TransactionRecord,
  type TransactionType,
  type UserSettings,
} from './types';
import { AuthScreen } from './components/AuthScreen';
import { PinLock } from './components/PinLock';
import { EntryModal } from './components/EntryModal';
import { HomeView } from './components/HomeView';
import { HistoryView } from './components/HistoryView';
import { ReportsView } from './components/ReportsView';
import { BudgetsView } from './components/BudgetsView';
import { SettingsView } from './components/SettingsView';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [localOnly, setLocalOnly] = useState(!isSupabaseConfigured);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);

  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [unlocked, setUnlocked] = useState(false);
  const [hideAmounts, setHideAmounts] = useState(true); // Always hidden initially for privacy

  const [entries, setEntries] = useState<TransactionRecord[]>([]);
  const [budgets, setBudgets] = useState<BudgetRecord[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  const [tab, setTab] = useState<AppTab>('home');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<TransactionType>('saved');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }, []);

  const refreshLocal = useCallback(async () => {
    const [txs, bds, cfg, qCount] = await Promise.all([
      db.transactions.orderBy('occurredOn').reverse().toArray(),
      db.budgets.toArray(),
      getLocalSettings(),
      db.syncQueue.count(),
    ]);
    txs.sort((a, b) => {
      if (a.occurredOn !== b.occurredOn) return b.occurredOn.localeCompare(a.occurredOn);
      return b.createdAt.localeCompare(a.createdAt);
    });
    setEntries(txs);
    setBudgets(bds);
    setSettings(cfg);
    setPendingCount(qCount);
    if (!cfg.pinHash) setUnlocked(true);
  }, []);

  // Apply theme to <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  // Listen to online/offline status and auto-flush queue
  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      if (session?.user.id) {
        await flushSyncQueue(session.user.id);
        await refreshLocal();
        showToast('Synced online!');
      }
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [session?.user.id, refreshLocal, showToast]);

  // Supabase Auth bootstrap
  useEffect(() => {
    if (!supabase) {
      refreshLocal();
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
      if (data.session?.user.id) {
        pullFromSupabase(data.session.user.id).then(refreshLocal);
      } else {
        refreshLocal();
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user.id) {
        pullFromSupabase(nextSession.user.id).then(refreshLocal);
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, [refreshLocal]);

  async function handleSaveEntry(input: {
    type: TransactionType;
    amount: number;
    note: string;
    category: string;
    occurredOn: string;
  }) {
    const now = new Date().toISOString();
    const record: TransactionRecord = {
      id: generateId(),
      userId: session?.user.id,
      type: input.type,
      amount: input.amount,
      note: input.note,
      category: input.category,
      occurredOn: input.occurredOn,
      createdAt: now,
      updatedAt: now,
      synced: 0,
    };

    await db.transactions.put(record);
    if (session?.user.id) {
      await enqueueSync('upsert_tx', record as unknown as Record<string, unknown>);
      await flushSyncQueue(session.user.id);
    }
    await refreshLocal();
    showToast(
      input.type === 'saved'
        ? 'Saved entry added!'
        : input.type === 'spent'
        ? 'Spend added (both meters updated)'
        : 'Salary added!'
    );
  }

  async function handleDeleteEntry(id: string) {
    await db.transactions.delete(id);
    if (session?.user.id) {
      await enqueueSync('delete_tx', { id });
      await flushSyncQueue(session.user.id);
    }
    await refreshLocal();
    showToast('Entry removed');
  }

  async function handleSaveBudget(category: string, monthlyLimit: number) {
    const existing = budgets.find((b) => b.category === category);
    const record: BudgetRecord = {
      id: existing?.id ?? generateId(),
      userId: session?.user.id,
      category,
      monthlyLimit,
      updatedAt: new Date().toISOString(),
      synced: 0,
    };
    await db.budgets.put(record);
    if (session?.user.id) {
      await enqueueSync('upsert_budget', record as unknown as Record<string, unknown>);
      await flushSyncQueue(session.user.id);
    }
    await refreshLocal();
    showToast('Budget saved!');
  }

  async function handleDeleteBudget(id: string) {
    await db.budgets.delete(id);
    if (session?.user.id) {
      await enqueueSync('delete_budget', { id });
      await flushSyncQueue(session.user.id);
    }
    await refreshLocal();
    showToast('Budget removed');
  }

  async function handleUpdateSettings(patch: Partial<UserSettings>) {
    const next: UserSettings = {
      ...settings,
      ...patch,
      id: 'default',
      updatedAt: new Date().toISOString(),
    };
    await db.settings.put(next);
    setSettings(next);
    if (session?.user.id && (patch.goalName !== undefined || patch.goalTarget !== undefined || patch.theme !== undefined)) {
      await enqueueSync('upsert_settings', next as unknown as Record<string, unknown>);
      await flushSyncQueue(session.user.id);
    }
    await refreshLocal();
  }

  function downloadFile(filename: string, content: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportCSV() {
    const rows = [['Date', 'Type', 'Amount (INR)', 'Info / Note', 'Category']];
    for (const e of entries) {
      rows.push([
        e.occurredOn,
        e.type,
        String(e.amount),
        `"${e.note.replace(/"/g, '""')}"`,
        `"${e.category.replace(/"/g, '""')}"`,
      ]);
    }
    downloadFile('tracke-export.csv', rows.map((r) => r.join(',')).join('\n'), 'text/csv;charset=utf-8;');
    showToast('CSV exported!');
  }

  function handleExportJSON() {
    const payload = { exportedAt: new Date().toISOString(), settings: { goalName: settings.goalName, goalTarget: settings.goalTarget }, entries, budgets };
    downloadFile('tracke-backup.json', JSON.stringify(payload, null, 2), 'application/json');
    showToast('JSON backup exported!');
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center text-sm">
        Loading Tracke...
      </div>
    );
  }

  if (isSupabaseConfigured && !session && !localOnly) {
    return (
      <AuthScreen
        onContinueLocal={() => setLocalOnly(true)}
        onAuthenticated={() => refreshLocal()}
      />
    );
  }

  if (settings.pinHash && !unlocked) {
    return <PinLock expectedHash={settings.pinHash} onUnlock={() => setUnlocked(true)} />;
  }

  function openAdd(type: TransactionType) {
    setModalType(type);
    setModalOpen(true);
  }

  const navItems: Array<{ id: AppTab; label: string; Icon: typeof Home }> = [
    { id: 'home', label: 'Home', Icon: Home },
    { id: 'history', label: 'History', Icon: ListOrdered },
    { id: 'reports', label: 'Reports', Icon: BarChart3 },
    { id: 'budgets', label: 'Budgets', Icon: Target },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex justify-center sm:py-5 transition-colors">
      <div className="w-full max-w-[430px] min-h-screen sm:min-h-[820px] sm:rounded-[2rem] bg-white dark:bg-zinc-950 sm:border sm:border-zinc-200 sm:dark:border-zinc-800/80 shadow-2xl flex flex-col relative overflow-x-hidden">
        {/* Header */}
        <header className="px-4 pt-4 pb-3 flex items-center justify-between sticky top-0 z-20 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-900">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-sm">
              T
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight leading-tight">Tracke</h1>
              <p className="text-[10px] text-zinc-500 dark:text-zinc-400 leading-tight flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    !isOnline ? 'bg-amber-500' : pendingCount > 0 ? 'bg-sky-400' : 'bg-emerald-500'
                  }`}
                />
                {!isOnline ? 'Offline queue active' : pendingCount > 0 ? `${pendingCount} syncing` : 'Manual tracker'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setHideAmounts((h) => !h)}
              title={hideAmounts ? 'Show amounts' : 'Hide amounts'}
              className={`px-2.5 h-8 rounded-full border flex items-center gap-1.5 text-[11px] font-medium transition ${
                hideAmounts
                  ? 'bg-zinc-100 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
                  : 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {hideAmounts ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{hideAmounts ? 'Show' : 'Hide'}</span>
            </button>
            <button
              onClick={() =>
                handleUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              title="Toggle theme"
              className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-300"
            >
              {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto no-scrollbar px-4 pt-4 pb-28">
          {tab === 'home' && (
            <HomeView
              entries={entries}
              settings={settings}
              hideAmounts={hideAmounts}
              onQuickAdd={openAdd}
              onDelete={handleDeleteEntry}
              onNavigate={setTab}
            />
          )}
          {tab === 'history' && (
            <HistoryView entries={entries} hideAmounts={hideAmounts} onDelete={handleDeleteEntry} />
          )}
          {tab === 'reports' && (
            <ReportsView
              entries={entries}
              budgets={budgets}
              hideAmounts={hideAmounts}
              onExportCSV={handleExportCSV}
              onExportJSON={handleExportJSON}
            />
          )}
          {tab === 'budgets' && (
            <BudgetsView
              budgets={budgets}
              entries={entries}
              hideAmounts={hideAmounts}
              onSaveBudget={handleSaveBudget}
              onDeleteBudget={handleDeleteBudget}
            />
          )}
          {tab === 'settings' && (
            <SettingsView
              settings={settings}
              userEmail={session?.user.email ?? null}
              isSupabaseReady={isSupabaseConfigured}
              isOnline={isOnline}
              pendingCount={pendingCount}
              onUpdateSettings={handleUpdateSettings}
              onManualSync={async () => {
                if (session?.user.id) {
                  await pullFromSupabase(session.user.id);
                  await refreshLocal();
                  showToast('Synced!');
                }
              }}
              onExportCSV={handleExportCSV}
              onExportJSON={handleExportJSON}
              onSignOut={async () => {
                await supabase?.auth.signOut();
                setSession(null);
                setLocalOnly(false);
              }}
            />
          )}
        </main>

        {/* Floating Quick-Add FAB */}
        <button
          onClick={() => openAdd('saved')}
          aria-label="Add Entry"
          className="fixed sm:absolute bottom-20 right-5 sm:right-4 z-30 w-13 h-13 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-lg shadow-emerald-500/30 flex items-center justify-center transition active:scale-95"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </button>

        {/* Bottom Navigation */}
        <nav className="fixed sm:sticky bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-lg border-t border-zinc-200 dark:border-zinc-800/80 px-1 pt-2 pb-3 flex items-center justify-around">
          {navItems.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex flex-col items-center gap-1 px-2.5 py-1 text-[10px] font-medium transition ${
                  active
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Entry Modal */}
        <EntryModal
          open={modalOpen}
          initialType={modalType}
          goalName={settings.goalName}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveEntry}
        />

        {/* Toast */}
        {toast && (
          <div className="fixed sm:absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-emerald-500 text-zinc-950 px-4 py-2 rounded-full text-xs font-semibold shadow-lg whitespace-nowrap">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}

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
  Users,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { db } from './lib/db';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  enqueueSync,
  flushSyncQueue,
  getLocalSettings,
  getLocalSplitSettings,
  pullFromSupabase,
} from './lib/sync';
import { generateId, todayISO } from './lib/format';
import type { Settlement } from './lib/split';
import {
  DEFAULT_SETTINGS,
  DEFAULT_SPLIT_SETTINGS,
  type AppTab,
  type BudgetRecord,
  type SplitExpenseRecord,
  type SplitMemberEmails,
  type SplitMembers,
  type SplitMode,
  type SplitSettingsRecord,
  type TransactionRecord,
  type TransactionType,
  type UserSettings,
} from './types';
import { AuthScreen } from './components/AuthScreen';
import { PinLock } from './components/PinLock';
import { EntryModal } from './components/EntryModal';
import { HomeView } from './components/HomeView';
import { HistoryView } from './components/HistoryView';
import { SplitView } from './components/SplitView';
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
  const [splitRecords, setSplitRecords] = useState<SplitExpenseRecord[]>([]);
  const [splitSettings, setSplitSettings] = useState<SplitSettingsRecord>(DEFAULT_SPLIT_SETTINGS);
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
    const [txs, bds, cfg, qCount, splits, splitCfg] = await Promise.all([
      db.transactions.orderBy('occurredOn').reverse().toArray(),
      db.budgets.toArray(),
      getLocalSettings(),
      db.syncQueue.count(),
      db.splitExpenses.orderBy('occurredOn').reverse().toArray(),
      getLocalSplitSettings(),
    ]);
    txs.sort((a, b) => {
      if (a.occurredOn !== b.occurredOn) return b.occurredOn.localeCompare(a.occurredOn);
      return b.createdAt.localeCompare(a.createdAt);
    });
    splits.sort((a, b) => {
      if (a.occurredOn !== b.occurredOn) return b.occurredOn.localeCompare(a.occurredOn);
      return b.createdAt.localeCompare(a.createdAt);
    });
    setEntries(txs);
    setBudgets(bds);
    setSettings(cfg);
    setPendingCount(qCount);
    setSplitRecords(splits);
    setSplitSettings(splitCfg);
    if (!cfg.pinHash) setUnlocked(true);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      if (session?.user.id) {
        await flushSyncQueue(session.user.id);
        await refreshLocal();
        showToast('Synced online');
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

  useEffect(() => {
    if (!supabase) {
      refreshLocal().catch(() => {});
      return;
    }

    let cancelled = false;
    const timeout = window.setTimeout(() => {
      if (!cancelled) setAuthReady(true);
    }, 4000);

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return;
        setSession(data.session);
        setAuthReady(true);
        if (data.session?.user.id) {
          pullFromSupabase(data.session.user.id)
            .catch(() => {})
            .finally(() => refreshLocal().catch(() => {}));
        } else {
          refreshLocal().catch(() => {});
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAuthReady(true);
          refreshLocal().catch(() => {});
        }
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (cancelled) return;
      setSession(nextSession);
      if (nextSession?.user.id) {
        pullFromSupabase(nextSession.user.id)
          .catch(() => {})
          .finally(() => refreshLocal().catch(() => {}));
      }
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      sub.subscription.unsubscribe();
    };
  }, [refreshLocal]);

  // Live Supabase Realtime sync for shared 3-person split group
  useEffect(() => {
    if (!supabase || !session?.user.id) return;
    const uid = session.user.id;
    const channel = supabase
      .channel('tracke-split-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'split_expenses' },
        () => {
          pullFromSupabase(uid)
            .catch(() => {})
            .finally(() => refreshLocal().catch(() => {}));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'split_groups' },
        () => {
          pullFromSupabase(uid)
            .catch(() => {})
            .finally(() => refreshLocal().catch(() => {}));
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [session?.user.id, refreshLocal]);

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
        ? 'Saved entry added'
        : input.type === 'spent'
        ? 'Spend logged • meters updated'
        : 'Salary added'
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
    showToast('Budget updated');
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

  async function handleUpdateSplitGroup(members: SplitMembers, memberEmails: SplitMemberEmails) {
    const uid = session?.user.id;
    const groupId = splitSettings.groupId ?? (uid ? generateId() : undefined);
    const ownerId = splitSettings.ownerId ?? uid;
    const cleanedEmails: SplitMemberEmails = [
      memberEmails[0].trim().toLowerCase(),
      memberEmails[1].trim().toLowerCase(),
      memberEmails[2].trim().toLowerCase(),
    ];
    const next: SplitSettingsRecord = {
      id: 'default',
      groupId,
      ownerId,
      members,
      memberEmails: cleanedEmails,
      updatedAt: new Date().toISOString(),
    };
    await db.splitSettings.put(next);
    setSplitSettings(next);

    if (uid && groupId) {
      await enqueueSync('upsert_split_settings', next as unknown as Record<string, unknown>);
      // Attach any existing personal split bills without a groupId to this shared group
      const existingRows = await db.splitExpenses.toArray();
      for (const row of existingRows) {
        if (!row.groupId) {
          const updated: SplitExpenseRecord = { ...row, groupId, updatedAt: new Date().toISOString(), synced: 0 };
          await db.splitExpenses.put(updated);
          await enqueueSync('upsert_split', updated as unknown as Record<string, unknown>);
        }
      }
      await flushSyncQueue(uid);
    }
    await refreshLocal();
    const linked = cleanedEmails.filter((e) => e.includes('@')).length;
    showToast(linked > 1 ? `Live group saved (${linked}/3 linked)` : 'Group updated');
  }

  async function handleAddSplitExpense(input: {
    title: string;
    amount: number;
    paidBy: 0 | 1 | 2;
    splitMode: SplitMode;
    shares: [number, number, number];
    occurredOn: string;
  }) {
    const now = new Date().toISOString();
    const record: SplitExpenseRecord = {
      id: generateId(),
      groupId: splitSettings.groupId,
      userId: session?.user.id,
      kind: 'expense',
      title: input.title,
      amount: input.amount,
      paidBy: input.paidBy,
      splitMode: input.splitMode,
      shares: input.shares,
      occurredOn: input.occurredOn,
      createdAt: now,
      updatedAt: now,
      synced: 0,
    };
    await db.splitExpenses.put(record);
    if (session?.user.id) {
      await enqueueSync('upsert_split', record as unknown as Record<string, unknown>);
      await flushSyncQueue(session.user.id);
    }
    await refreshLocal();
    showToast('Split bill added');
  }

  async function handleSettleUp(settlement: Settlement) {
    const now = new Date().toISOString();
    const shares: [number, number, number] = [0, 0, 0];
    shares[settlement.to] = settlement.amount;
    const record: SplitExpenseRecord = {
      id: generateId(),
      groupId: splitSettings.groupId,
      userId: session?.user.id,
      kind: 'settlement',
      title: `${splitSettings.members[settlement.from]} settled with ${splitSettings.members[settlement.to]}`,
      amount: settlement.amount,
      paidBy: settlement.from,
      splitMode: 'custom',
      shares,
      occurredOn: todayISO(),
      createdAt: now,
      updatedAt: now,
      synced: 0,
    };
    await db.splitExpenses.put(record);
    if (session?.user.id) {
      await enqueueSync('upsert_split', record as unknown as Record<string, unknown>);
      await flushSyncQueue(session.user.id);
    }
    await refreshLocal();
    showToast('Settled up!');
  }

  async function handleDeleteSplit(id: string) {
    await db.splitExpenses.delete(id);
    if (session?.user.id) {
      await enqueueSync('delete_split', { id });
      await flushSyncQueue(session.user.id);
    }
    await refreshLocal();
    showToast('Split item removed');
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
    showToast('CSV exported');
  }

  function handleExportJSON() {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings: { goalName: settings.goalName, goalTarget: settings.goalTarget },
      entries,
      budgets,
    };
    downloadFile('tracke-backup.json', JSON.stringify(payload, null, 2), 'application/json');
    showToast('JSON backup exported');
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#060608] text-zinc-400 flex flex-col items-center justify-center gap-3 text-sm">
        <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-display font-extrabold text-xl">
          T
        </div>
        <span className="text-xs tracking-wide text-zinc-500">Loading Tracke…</span>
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
    { id: 'split', label: 'Split', Icon: Users },
    { id: 'reports', label: 'Reports', Icon: BarChart3 },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <div className="min-h-screen app-backdrop bg-[#f4f5f7] dark:bg-[#060608] text-zinc-900 dark:text-zinc-100 flex justify-center sm:py-6 transition-colors duration-300">
      <div className="w-full max-w-[440px] min-h-screen sm:min-h-[840px] sm:rounded-[2.25rem] bg-[#f8f9fb]/95 dark:bg-[#0b0b0e]/95 sm:border sm:border-black/[0.06] sm:dark:border-white/[0.08] sm:shadow-[0_30px_90px_-30px_rgba(0,0,0,0.45)] flex flex-col relative overflow-x-hidden">
        {/* Refined Sticky Header */}
        <header className="px-5 pt-4 pb-3.5 flex items-center justify-between sticky top-0 z-20 bg-[#f8f9fb]/80 dark:bg-[#0b0b0e]/80 backdrop-blur-xl border-b border-black/[0.05] dark:border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[13px] bg-gradient-to-br from-emerald-400/25 via-emerald-500/15 to-teal-500/10 border border-emerald-500/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-display font-extrabold text-[15px]">
              T
            </div>
            <div>
              <h1 className="text-[16px] font-bold tracking-tight leading-tight">Tracke</h1>
              <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 leading-tight flex items-center gap-1.5 mt-0.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    !isOnline
                      ? 'bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.7)]'
                      : pendingCount > 0
                      ? 'bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.7)]'
                      : 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)]'
                  }`}
                />
                {!isOnline
                  ? 'Offline queue'
                  : pendingCount > 0
                  ? `${pendingCount} syncing`
                  : session?.user
                  ? 'Synced'
                  : 'Local mode'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setHideAmounts((h) => !h)}
              title={hideAmounts ? 'Show amounts' : 'Hide amounts'}
              className={`px-3 h-8.5 rounded-full border flex items-center gap-1.5 text-[11px] font-semibold transition active:scale-95 ${
                hideAmounts
                  ? 'bg-white dark:bg-white/[0.05] border-black/[0.08] dark:border-white/[0.1] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/[0.08]'
                  : 'bg-emerald-500/12 dark:bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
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
              className="w-8.5 h-8.5 rounded-full bg-white dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-center text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/[0.08] transition active:scale-95"
            >
              {settings.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto no-scrollbar px-4 pt-4 pb-32">
          <div key={tab} className="animate-view">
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
            {tab === 'split' && (
              <SplitView
                members={splitSettings.members}
                memberEmails={splitSettings.memberEmails ?? ['', '', '']}
                isLiveGroup={Boolean(splitSettings.groupId && (splitSettings.memberEmails ?? []).filter((e) => e.includes('@')).length >= 2)}
                isGroupOwner={!splitSettings.ownerId || !session?.user.id || splitSettings.ownerId === session.user.id}
                currentUserEmail={session?.user.email ?? null}
                records={splitRecords}
                hideAmounts={hideAmounts}
                onUpdateGroup={handleUpdateSplitGroup}
                onAddExpense={handleAddSplitExpense}
                onSettleUp={handleSettleUp}
                onDelete={handleDeleteSplit}
              />
            )}
            {tab === 'reports' && (
              <ReportsView
                entries={entries}
                budgets={budgets}
                hideAmounts={hideAmounts}
                onOpenBudgets={() => setTab('budgets')}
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
                onOpenBudgets={() => setTab('budgets')}
                onUpdateSettings={handleUpdateSettings}
                onManualSync={async () => {
                  if (session?.user.id) {
                    await pullFromSupabase(session.user.id);
                    await refreshLocal();
                    showToast('Synced with Supabase');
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
          </div>
        </main>

        {/* Floating Quick-Add FAB (hidden on Split tab which has its own Add Bill button) */}
        {tab !== 'split' && (
          <button
            onClick={() => openAdd('saved')}
            aria-label="Add Entry"
            className="fixed sm:absolute bottom-24 right-5 z-30 w-13 h-13 rounded-[18px] bg-gradient-to-br from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-zinc-950 shadow-[0_12px_30px_-8px_rgba(16,185,129,0.65),inset_0_1px_0_rgba(255,255,255,0.45)] flex items-center justify-center transition duration-200 active:scale-90"
          >
            <Plus className="w-6 h-6 stroke-[2.6]" />
          </button>
        )}

        {/* Floating Glass Bottom Pill Navigation */}
        <div className="fixed sm:sticky bottom-0 inset-x-0 z-30 px-3 pb-4 pt-2 pointer-events-none bg-gradient-to-t from-[#f8f9fb] via-[#f8f9fb]/80 to-transparent dark:from-[#0b0b0e] dark:via-[#0b0b0e]/80 dark:to-transparent">
          <nav className="pointer-events-auto mx-auto bg-white/85 dark:bg-[#141418]/85 backdrop-blur-2xl border border-black/[0.07] dark:border-white/[0.09] shadow-[0_12px_36px_-14px_rgba(0,0,0,0.28)] dark:shadow-[0_16px_40px_-14px_rgba(0,0,0,0.8)] rounded-[22px] px-1.5 py-1.5 flex items-center justify-around">
            {navItems.map(({ id, label, Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-[16px] text-[10px] font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-emerald-500/12 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] transition-transform ${active ? 'scale-105' : ''}`} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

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
          <div className="fixed sm:absolute top-16 left-1/2 -translate-x-1/2 z-50 animate-toast bg-zinc-900 dark:bg-emerald-500 text-white dark:text-zinc-950 px-4 py-2 rounded-full text-xs font-semibold shadow-xl border border-white/10 dark:border-emerald-300/40 whitespace-nowrap">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}

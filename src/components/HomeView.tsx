import { ArrowDownLeft, ArrowUpRight, ChevronRight, Laptop, Sparkles } from 'lucide-react';
import type { AppTab, TransactionRecord, TransactionType, UserSettings } from '../types';
import { computeTotals, filterByRange, formatINR, formatPct } from '../lib/format';
import { TransactionRow } from './TransactionRow';

interface HomeViewProps {
  entries: TransactionRecord[];
  settings: UserSettings;
  hideAmounts: boolean;
  onQuickAdd: (type: TransactionType) => void;
  onDelete: (id: string) => void;
  onNavigate: (tab: AppTab) => void;
}

export function HomeView({
  entries,
  settings,
  hideAmounts,
  onQuickAdd,
  onDelete,
  onNavigate,
}: HomeViewProps) {
  const all = computeTotals(entries);
  const month = computeTotals(filterByRange(entries, 'month'));

  // Meter 1: MacBook Goal (single account — spending reduces this too)
  const goalNet = Math.max(0, all.net);
  const goalPct = Math.min(100, (goalNet / Math.max(1, settings.goalTarget)) * 100);
  const remaining = Math.max(0, settings.goalTarget - goalNet);
  const milestones = [25, 50, 75, 100];

  // Meter 2: Overall Account (kept vs spent)
  const spentRatio = all.totalIn > 0 ? Math.min(100, (all.spent / all.totalIn) * 100) : 0;
  const keptRatio = all.totalIn > 0 ? Math.max(0, 100 - spentRatio) : 0;

  return (
    <div className="space-y-4">
      {/* Meter 1: Hero MacBook Goal Card */}
      <section className="hero-goal-card rounded-[26px] p-5 relative overflow-hidden border border-emerald-500/20 dark:border-emerald-400/20">
        {/* Decorative ambient orb */}
        <div className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full bg-emerald-400/20 dark:bg-emerald-400/15 blur-2xl" />

        <div className="relative flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] px-2.5 py-1 rounded-full bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/12 dark:text-emerald-300 border border-emerald-500/20">
              <Laptop className="w-3 h-3" />
              {settings.goalName} Goal
            </span>
            <div className="pt-1">
              <div className="text-[28px] font-display font-extrabold tracking-tight leading-none tabular-nums text-zinc-900 dark:text-white">
                {formatINR(all.net, hideAmounts)}
              </div>
              <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400 mt-1.5 tabular-nums">
                of{' '}
                <strong className="text-zinc-800 dark:text-zinc-200 font-semibold">
                  {formatINR(settings.goalTarget, hideAmounts)}
                </strong>{' '}
                target •{' '}
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                  {formatINR(remaining, hideAmounts)} left
                </span>
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="px-2.5 py-1 rounded-xl bg-emerald-500/12 dark:bg-emerald-400/12 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-display font-bold text-[15px] tabular-nums">
              {formatPct(goalPct, hideAmounts)}
            </div>
          </div>
        </div>

        {/* Sleek Goal Progress Track */}
        <div className="relative mt-5">
          <div className="w-full h-3 rounded-full bg-black/[0.06] dark:bg-white/[0.07] overflow-hidden p-[2px]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 progress-shimmer transition-all duration-700 ease-out shadow-[0_0_12px_rgba(16,185,129,0.5)]"
              style={{ width: `${hideAmounts ? 0 : Math.max(goalPct > 0 ? 3 : 0, goalPct)}%` }}
            />
          </div>

          {/* Milestones */}
          <div className="flex items-center justify-between mt-3">
            {milestones.map((m) => {
              const reached = !hideAmounts && goalPct >= m;
              return (
                <div key={m} className="flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full transition-colors ${
                      reached
                        ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.85)]'
                        : 'bg-zinc-300 dark:bg-zinc-700'
                    }`}
                  />
                  <span
                    className={`text-[10.5px] font-semibold tabular-nums ${
                      reached
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {m}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-3 pt-2.5 border-t border-black/[0.05] dark:border-white/[0.06] text-[10.5px] text-zinc-500 dark:text-zinc-400">
          Single account pool — spending automatically adjusts this meter.
        </p>
      </section>

      {/* Meter 2: Overall Account Meter */}
      <section className="surface-card rounded-[22px] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
              Overall Meter
            </span>
            <div className="text-[19px] font-display font-bold mt-0.5 tabular-nums text-zinc-900 dark:text-white">
              {formatINR(all.net, hideAmounts)}{' '}
              <span className="text-[11.5px] font-sans font-normal text-zinc-500 dark:text-zinc-400">
                available
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[10.5px] tabular-nums">
            <span className="px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold">
              In {formatINR(all.totalIn, hideAmounts)}
            </span>
            <span className="px-2 py-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 font-semibold">
              Out {formatINR(all.spent, hideAmounts)}
            </span>
          </div>
        </div>

        <div className="w-full h-2 rounded-full bg-black/[0.06] dark:bg-white/[0.07] overflow-hidden flex gap-[2px]">
          <div
            className="h-full rounded-l-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700"
            style={{ width: `${hideAmounts ? 50 : keptRatio}%` }}
          />
          <div
            className="h-full rounded-r-full bg-gradient-to-r from-rose-500 to-pink-500 transition-all duration-700"
            style={{ width: `${hideAmounts ? 50 : spentRatio}%` }}
          />
        </div>

        <div className="flex justify-between text-[10.5px] text-zinc-500 dark:text-zinc-400 tabular-nums font-medium">
          <span>Kept {formatPct(keptRatio, hideAmounts)}</span>
          <span>Spent {formatPct(spentRatio, hideAmounts)}</span>
        </div>
      </section>

      {/* Tactile Quick Action Tiles */}
      <section className="grid grid-cols-3 gap-2.5">
        <button
          onClick={() => onQuickAdd('saved')}
          className="group surface-card rounded-[20px] py-3.5 px-2 flex flex-col items-center gap-2 transition duration-200 hover:border-emerald-500/35 active:scale-95"
        >
          <span className="w-9 h-9 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center transition group-hover:scale-105">
            <Sparkles className="w-4 h-4" />
          </span>
          <span className="text-[11.5px] font-semibold text-zinc-800 dark:text-zinc-100">
            Save Money
          </span>
        </button>

        <button
          onClick={() => onQuickAdd('spent')}
          className="group surface-card rounded-[20px] py-3.5 px-2 flex flex-col items-center gap-2 transition duration-200 hover:border-rose-500/35 active:scale-95"
        >
          <span className="w-9 h-9 rounded-2xl bg-rose-500/12 text-rose-600 dark:text-rose-400 border border-rose-500/20 flex items-center justify-center transition group-hover:scale-105">
            <ArrowUpRight className="w-4 h-4" />
          </span>
          <span className="text-[11.5px] font-semibold text-zinc-800 dark:text-zinc-100">
            Add Spend
          </span>
        </button>

        <button
          onClick={() => onQuickAdd('income')}
          className="group surface-card rounded-[20px] py-3.5 px-2 flex flex-col items-center gap-2 transition duration-200 hover:border-sky-500/35 active:scale-95"
        >
          <span className="w-9 h-9 rounded-2xl bg-sky-500/12 text-sky-600 dark:text-sky-400 border border-sky-500/20 flex items-center justify-center transition group-hover:scale-105">
            <ArrowDownLeft className="w-4 h-4" />
          </span>
          <span className="text-[11.5px] font-semibold text-zinc-800 dark:text-zinc-100">
            Add Salary
          </span>
        </button>
      </section>

      {/* This Month Bento Snapshot */}
      <section className="surface-card rounded-[22px] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
            This Month
          </h3>
          <button
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:opacity-80 transition"
          >
            Report
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="p-2.5 rounded-2xl bg-emerald-500/[0.06] dark:bg-white/[0.03] border border-emerald-500/10 dark:border-white/[0.05] text-center">
            <div className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Saved</div>
            <div className="text-[13.5px] font-display font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
              {formatINR(month.saved, hideAmounts)}
            </div>
          </div>
          <div className="p-2.5 rounded-2xl bg-rose-500/[0.06] dark:bg-white/[0.03] border border-rose-500/10 dark:border-white/[0.05] text-center">
            <div className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Spent</div>
            <div className="text-[13.5px] font-display font-bold text-rose-500 dark:text-rose-400 mt-0.5 tabular-nums">
              {formatINR(month.spent, hideAmounts)}
            </div>
          </div>
          <div className="p-2.5 rounded-2xl bg-sky-500/[0.06] dark:bg-white/[0.03] border border-sky-500/10 dark:border-white/[0.05] text-center">
            <div className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Salary</div>
            <div
              className={`text-[13.5px] font-display font-bold mt-0.5 tabular-nums ${
                month.income > 0 ? 'text-sky-600 dark:text-sky-400' : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {formatINR(month.income, hideAmounts)}
            </div>
          </div>
        </div>
        {!hideAmounts && month.income === 0 && (
          <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 text-center">
            Salary stays ₹0 until added manually.
          </p>
        )}
      </section>

      {/* Recent Entries */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
            Recent Activity
          </h3>
          <button
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-zinc-500 hover:text-emerald-500 transition"
          >
            All ({entries.length})
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="space-y-2">
          {entries.slice(0, 5).map((entry) => (
            <TransactionRow
              key={entry.id}
              entry={entry}
              hideAmounts={hideAmounts}
              onDelete={onDelete}
            />
          ))}
          {entries.length === 0 && (
            <div className="surface-card rounded-[22px] p-7 text-center text-xs text-zinc-500 dark:text-zinc-400">
              No entries yet. Tap <strong className="text-zinc-800 dark:text-zinc-200">Save Money</strong> or <strong className="text-zinc-800 dark:text-zinc-200">+</strong> to add your first manual entry.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

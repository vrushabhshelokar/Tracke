import { ArrowDownLeft, ArrowUpRight, Sparkles, Star } from 'lucide-react';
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
      {/* Meter 1: MacBook Goal Achievement Meter */}
      <section className="rounded-2xl p-4 relative overflow-hidden border bg-gradient-to-br from-emerald-50 via-white to-emerald-50/40 border-emerald-200 dark:from-emerald-950/70 dark:via-zinc-900 dark:to-zinc-900 dark:border-emerald-500/30">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <Star className="w-3 h-3" />
              Meter 1 • {settings.goalName} Goal
            </span>
            <h2 className="text-lg font-bold mt-1.5 tracking-tight text-zinc-900 dark:text-zinc-100">
              {settings.goalName}
            </h2>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Single account — spending reduces this meter
            </p>
          </div>
          <div className="text-right">
            <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatPct(goalPct, hideAmounts)}
            </div>
            <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
              {formatINR(remaining, hideAmounts)} left
            </div>
          </div>
        </div>

        <div className="flex items-baseline justify-between text-xs mb-1.5">
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
            {formatINR(all.net, hideAmounts)}{' '}
            <span className="font-normal text-zinc-500 dark:text-zinc-400">net toward goal</span>
          </span>
          <span className="text-zinc-500 dark:text-zinc-400">
            Target:{' '}
            <strong className="text-zinc-800 dark:text-zinc-200">
              {formatINR(settings.goalTarget, hideAmounts)}
            </strong>
          </span>
        </div>

        <div className="w-full h-3.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 progress-shimmer transition-all duration-500"
            style={{ width: `${hideAmounts ? 0 : Math.max(goalPct > 0 ? 2 : 0, goalPct)}%` }}
          />
        </div>

        <div className="flex items-center justify-between mt-2.5 text-[10px]">
          {milestones.map((m) => {
            const reached = !hideAmounts && goalPct >= m;
            return (
              <span
                key={m}
                className={`px-1.5 py-0.5 rounded-md font-medium ${
                  reached
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {reached ? '✓ ' : ''}
                {m}%
              </span>
            );
          })}
        </div>
      </section>

      {/* Meter 2: Overall Account Meter */}
      <section className="bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Meter 2 • Overall Account
            </span>
            <div className="text-base font-bold mt-0.5 text-zinc-900 dark:text-zinc-100">
              {formatINR(all.net, hideAmounts)}{' '}
              <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">available</span>
            </div>
          </div>
          <div className="text-right text-[11px] text-zinc-500 dark:text-zinc-400">
            <div>
              In:{' '}
              <strong className="text-emerald-600 dark:text-emerald-400">
                {formatINR(all.totalIn, hideAmounts)}
              </strong>
            </div>
            <div>
              Out:{' '}
              <strong className="text-rose-500 dark:text-rose-400">
                {formatINR(all.spent, hideAmounts)}
              </strong>
            </div>
          </div>
        </div>

        <div className="w-full h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden flex">
          <div
            className="h-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${hideAmounts ? 50 : keptRatio}%` }}
          />
          <div
            className="h-full bg-rose-500 transition-all duration-500"
            style={{ width: `${hideAmounts ? 50 : spentRatio}%` }}
          />
        </div>

        <div className="flex justify-between text-[10px] text-zinc-500 dark:text-zinc-400">
          <span>Kept {formatPct(keptRatio, hideAmounts)}</span>
          <span>Spent {formatPct(spentRatio, hideAmounts)}</span>
        </div>
      </section>

      {/* Quick Manual Actions */}
      <section className="grid grid-cols-3 gap-2">
        <button
          onClick={() => onQuickAdd('saved')}
          className="py-3 rounded-2xl border font-semibold text-xs flex flex-col items-center gap-1 transition active:scale-95 bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
        >
          <Sparkles className="w-4 h-4" />
          <span>Save Money</span>
        </button>
        <button
          onClick={() => onQuickAdd('spent')}
          className="py-3 rounded-2xl border font-semibold text-xs flex flex-col items-center gap-1 transition active:scale-95 bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100 dark:bg-rose-500/10 dark:border-rose-500/25 dark:text-rose-300 dark:hover:bg-rose-500/15"
        >
          <ArrowUpRight className="w-4 h-4" />
          <span>Add Spend</span>
        </button>
        <button
          onClick={() => onQuickAdd('income')}
          className="py-3 rounded-2xl border font-semibold text-xs flex flex-col items-center gap-1 transition active:scale-95 bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100 dark:bg-sky-500/10 dark:border-sky-500/25 dark:text-sky-300 dark:hover:bg-sky-500/15"
        >
          <ArrowDownLeft className="w-4 h-4" />
          <span>Add Salary</span>
        </button>
      </section>

      {/* This Month Manual Snapshot */}
      <section className="bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            This Month (Manual)
          </h3>
          <button
            onClick={() => onNavigate('reports')}
            className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400"
          >
            Full Report →
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-white dark:bg-zinc-950/70 border border-zinc-100 dark:border-zinc-800/50">
            <div className="text-[10px] text-zinc-500 dark:text-zinc-400">Saved</div>
            <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {formatINR(month.saved, hideAmounts)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-white dark:bg-zinc-950/70 border border-zinc-100 dark:border-zinc-800/50">
            <div className="text-[10px] text-zinc-500 dark:text-zinc-400">Spent</div>
            <div className="text-sm font-bold text-rose-500 dark:text-rose-400 mt-0.5">
              {formatINR(month.spent, hideAmounts)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-white dark:bg-zinc-950/70 border border-zinc-100 dark:border-zinc-800/50">
            <div className="text-[10px] text-zinc-500 dark:text-zinc-400">Salary</div>
            <div
              className={`text-sm font-bold mt-0.5 ${
                month.income > 0 ? 'text-sky-500 dark:text-sky-400' : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {formatINR(month.income, hideAmounts)}
            </div>
          </div>
        </div>
        {!hideAmounts && month.income === 0 && (
          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 text-center">
            Salary is ₹0 because nothing was added manually this month.
          </p>
        )}
      </section>

      {/* Recent Entries */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Recent Entries
          </h3>
          <button
            onClick={() => onNavigate('history')}
            className="text-[11px] font-medium text-zinc-500 hover:text-emerald-500"
          >
            See all ({entries.length})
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
            <div className="bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
              No entries yet. Tap <strong>Save Money</strong>, <strong>Add Spend</strong>, or <strong>+</strong> to start tracking manually.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

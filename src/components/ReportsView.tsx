import { useState } from 'react';
import { ChevronRight, Download, Target } from 'lucide-react';
import type { BudgetRecord, TransactionRecord } from '../types';
import { computeTotals, filterByRange, formatINR } from '../lib/format';

interface ReportsViewProps {
  entries: TransactionRecord[];
  budgets: BudgetRecord[];
  hideAmounts: boolean;
  onOpenBudgets: () => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
}

export function ReportsView({
  entries,
  budgets,
  hideAmounts,
  onOpenBudgets,
  onExportCSV,
  onExportJSON,
}: ReportsViewProps) {
  const [range, setRange] = useState<'week' | 'month'>('month');
  const filtered = filterByRange(entries, range);
  const stats = computeTotals(filtered);

  const spentByCat: Record<string, number> = {};
  for (const e of filtered) {
    if (e.type === 'spent') {
      spentByCat[e.category] = (spentByCat[e.category] ?? 0) + Number(e.amount);
    }
  }
  const catRows = Object.entries(spentByCat).sort((a, b) => b[1] - a[1]);
  const budgetMap = new Map(budgets.map((b) => [b.category, b.monthlyLimit]));

  return (
    <div className="space-y-4">
      <div className="px-0.5">
        <h2 className="text-[20px] font-display font-bold text-zinc-900 dark:text-white">
          Reports
        </h2>
        <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
          Simple weekly &amp; monthly savings summary
        </p>
      </div>

      {/* Segmented Range Switcher */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-[16px] bg-black/[0.04] dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.07]">
        {(['week', 'month'] as const).map((r) => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className={`py-2.5 rounded-[12px] text-xs font-bold transition-all duration-200 ${
              range === r
                ? 'bg-emerald-500 text-zinc-950 shadow-[0_4px_14px_-4px_rgba(16,185,129,0.65)]'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            {r === 'week' ? 'This Week' : 'This Month'}
          </button>
        ))}
      </div>

      {/* Hero Net Card */}
      <div className="hero-goal-card rounded-[24px] p-5 border border-emerald-500/20 flex items-center justify-between">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
            Net Result ({range === 'week' ? '7 days' : 'month'})
          </div>
          <div
            className={`text-[28px] font-display font-extrabold mt-1 tabular-nums ${
              stats.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'
            }`}
          >
            {hideAmounts
              ? '₹••••'
              : `${stats.net >= 0 ? '+' : '−'}${formatINR(Math.abs(stats.net), false)}`}
          </div>
        </div>
        <div className="text-[11px] font-semibold px-3 py-1 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
          {filtered.length} entries
        </div>
      </div>

      {/* Breakdown Grid */}
      <div className="surface-card rounded-[22px] p-4 divide-y divide-black/[0.06] dark:divide-white/[0.06]">
        <div className="flex items-center justify-between py-3 first:pt-1">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Total Saved</span>
          <span className="text-[15px] font-display font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatINR(stats.saved, hideAmounts)}
          </span>
        </div>
        <div className="flex items-center justify-between py-3">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Total Spent</span>
          <span className="text-[15px] font-display font-bold tabular-nums text-rose-500 dark:text-rose-400">
            {formatINR(stats.spent, hideAmounts)}
          </span>
        </div>
        <div className="flex items-center justify-between py-3 last:pb-1">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Salary / Income (Manual)
          </span>
          <span
            className={`text-[15px] font-display font-bold tabular-nums ${
              stats.income > 0 ? 'text-sky-600 dark:text-sky-400' : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            {formatINR(stats.income, hideAmounts)}
          </span>
        </div>
      </div>

      {/* Category Spending Bars */}
      <div className="surface-card rounded-[22px] p-4 space-y-3.5">
        <h3 className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
          Spending Breakdown
        </h3>
        {catRows.length > 0 ? (
          catRows.map(([cat, amt]) => {
            const limit = range === 'month' ? budgetMap.get(cat) : undefined;
            const pct = limit
              ? Math.min(100, (amt / limit) * 100)
              : Math.min(100, (amt / Math.max(1, stats.spent)) * 100);
            const over = Boolean(limit && amt > limit);
            return (
              <div key={cat} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">{cat}</span>
                  <span className={`tabular-nums font-medium ${over ? 'text-rose-500 font-semibold' : 'text-zinc-500 dark:text-zinc-400'}`}>
                    {formatINR(amt, hideAmounts)}
                    {limit ? ` / ${formatINR(limit, hideAmounts)}` : ''}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-black/[0.06] dark:bg-white/[0.07] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      over ? 'bg-gradient-to-r from-rose-500 to-pink-500' : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                    }`}
                    style={{ width: `${hideAmounts ? 0 : pct}%` }}
                  />
                </div>
              </div>
            );
          })
        ) : (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            No spending recorded in this period.
          </p>
        )}
      </div>

      {/* Monthly Budgets Shortcut */}
      <button
        onClick={onOpenBudgets}
        className="w-full surface-card rounded-[20px] p-3.5 flex items-center justify-between hover:border-emerald-500/40 transition active:scale-[0.98]"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/12 border border-emerald-500/20 text-emerald-500 flex items-center justify-center">
            <Target className="w-4 h-4" />
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">Monthly Budgets</div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {budgets.length > 0 ? `${budgets.length} category limits set` : 'Set spending limits'}
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-zinc-400" />
      </button>

      {/* Exports */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          onClick={onExportCSV}
          className="surface-card py-3 rounded-[18px] hover:border-emerald-500/40 text-xs font-semibold flex items-center justify-center gap-1.5 text-zinc-800 dark:text-zinc-100 transition active:scale-95"
        >
          <Download className="w-3.5 h-3.5 text-emerald-500" />
          Export CSV
        </button>
        <button
          onClick={onExportJSON}
          className="surface-card py-3 rounded-[18px] hover:border-emerald-500/40 text-xs font-semibold flex items-center justify-center gap-1.5 text-zinc-800 dark:text-zinc-100 transition active:scale-95"
        >
          <Download className="w-3.5 h-3.5 text-emerald-500" />
          Export JSON
        </button>
      </div>
    </div>
  );
}

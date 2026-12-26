import { useState } from 'react';
import { Download } from 'lucide-react';
import type { BudgetRecord, TransactionRecord } from '../types';
import { computeTotals, filterByRange, formatINR } from '../lib/format';

interface ReportsViewProps {
  entries: TransactionRecord[];
  budgets: BudgetRecord[];
  hideAmounts: boolean;
  onExportCSV: () => void;
  onExportJSON: () => void;
}

export function ReportsView({
  entries,
  budgets,
  hideAmounts,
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
      <div>
        <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
          Saving &amp; Spending Report
        </h2>
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
          Simple summary — 100% manual numbers
        </p>
      </div>

      {/* Week / Month Toggle */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
        {(['week', 'month'] as const).map((r) => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className={`py-2 rounded-lg text-xs font-semibold transition ${
              range === r ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            {r === 'week' ? 'This Week' : 'This Month'}
          </button>
        ))}
      </div>

      {/* Totals Card */}
      <div className="bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-zinc-800">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Total Saved</span>
          <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
            {formatINR(stats.saved, hideAmounts)}
          </span>
        </div>
        <div className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-zinc-800">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Total Spent</span>
          <span className="text-base font-bold text-rose-500 dark:text-rose-400">
            {formatINR(stats.spent, hideAmounts)}
          </span>
        </div>
        <div className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-zinc-800">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Salary / Income (Manual)</span>
          <span
            className={`text-base font-bold ${
              stats.income > 0 ? 'text-sky-500 dark:text-sky-400' : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            {formatINR(stats.income, hideAmounts)}
          </span>
        </div>
        <div className="flex items-center justify-between pt-2">
          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Net Result</span>
          <span
            className={`text-lg font-bold ${
              stats.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'
            }`}
          >
            {hideAmounts
              ? '₹••••'
              : `${stats.net >= 0 ? '+' : '−'}${formatINR(Math.abs(stats.net), false)}`}
          </span>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-4 space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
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
              <div key={cat} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">{cat}</span>
                  <span className={over ? 'text-rose-500 font-semibold' : 'text-zinc-500 dark:text-zinc-400'}>
                    {formatINR(amt, hideAmounts)}
                    {limit ? ` / ${formatINR(limit, hideAmounts)}` : ''}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${over ? 'bg-rose-500' : 'bg-emerald-500'}`}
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

      {/* Exports */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={onExportCSV}
          className="py-3 rounded-2xl border bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/40 text-xs font-semibold flex items-center justify-center gap-1.5 text-zinc-800 dark:text-zinc-200 transition"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
        <button
          onClick={onExportJSON}
          className="py-3 rounded-2xl border bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/40 text-xs font-semibold flex items-center justify-center gap-1.5 text-zinc-800 dark:text-zinc-200 transition"
        >
          <Download className="w-3.5 h-3.5" />
          Export JSON
        </button>
      </div>
    </div>
  );
}

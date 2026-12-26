import { useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { CATEGORIES, type BudgetRecord, type TransactionRecord } from '../types';
import { filterByRange, formatINR } from '../lib/format';

interface BudgetsViewProps {
  budgets: BudgetRecord[];
  entries: TransactionRecord[];
  hideAmounts: boolean;
  onSaveBudget: (category: string, monthlyLimit: number) => Promise<void>;
  onDeleteBudget: (id: string) => Promise<void>;
}

export function BudgetsView({
  budgets,
  entries,
  hideAmounts,
  onSaveBudget,
  onDeleteBudget,
}: BudgetsViewProps) {
  const [category, setCategory] = useState(CATEGORIES.spent[0]);
  const [limit, setLimit] = useState('');

  const monthSpent = filterByRange(entries, 'month').filter((e) => e.type === 'spent');
  const spentMap: Record<string, number> = {};
  for (const e of monthSpent) {
    spentMap[e.category] = (spentMap[e.category] ?? 0) + Number(e.amount);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(limit);
    if (!Number.isFinite(num) || num <= 0) return;
    await onSaveBudget(category, num);
    setLimit('');
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Monthly Budgets</h2>
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
          Set soft limits to protect your MacBook savings
        </p>
      </div>

      {/* Add/Update Budget Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-4 space-y-3"
      >
        <div className="grid grid-cols-2 gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
          >
            {CATEGORIES.spent.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            step="1"
            required
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            placeholder="Limit (₹)"
            className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition"
        >
          Set Monthly Budget
        </button>
      </form>

      {/* Budget List */}
      <div className="space-y-2.5">
        {budgets.map((b) => {
          const spent = spentMap[b.category] ?? 0;
          const pct = Math.min(100, (spent / Math.max(1, b.monthlyLimit)) * 100);
          const over = spent > b.monthlyLimit;
          return (
            <div
              key={b.id}
              className="bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {b.category}
                  </span>
                  {over && !hideAmounts && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-500">
                      <AlertTriangle className="w-3 h-3" />
                      Over
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium ${over ? 'text-rose-500' : 'text-zinc-500 dark:text-zinc-400'}`}>
                    {formatINR(spent, hideAmounts)} / {formatINR(b.monthlyLimit, hideAmounts)}
                  </span>
                  <button
                    onClick={() => onDeleteBudget(b.id)}
                    className="p-1 text-zinc-400 hover:text-rose-500"
                    title="Delete budget"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="w-full h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    over ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${hideAmounts ? 0 : pct}%` }}
                />
              </div>
            </div>
          );
        })}
        {budgets.length === 0 && (
          <div className="bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No monthly budgets set yet. Add one above to track spending limits.
          </div>
        )}
      </div>
    </div>
  );
}

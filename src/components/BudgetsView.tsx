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
      <div className="px-0.5">
        <h2 className="text-[20px] font-display font-bold text-zinc-900 dark:text-white">
          Budgets
        </h2>
        <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
          Monthly soft limits to protect your MacBook goal
        </p>
      </div>

      {/* Add/Update Budget Card */}
      <form onSubmit={handleSubmit} className="surface-card rounded-[22px] p-4 space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="bg-zinc-50 dark:bg-black/40 border border-black/[0.08] dark:border-white/[0.1] focus:border-emerald-500 focus:outline-none rounded-[14px] px-3 py-2.5 text-xs font-medium text-zinc-900 dark:text-zinc-100"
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
            className="bg-zinc-50 dark:bg-black/40 border border-black/[0.08] dark:border-white/[0.1] focus:border-emerald-500 focus:outline-none rounded-[14px] px-3 py-2.5 text-xs font-medium tabular-nums text-zinc-900 dark:text-zinc-100"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded-[14px] bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-zinc-950 font-display font-bold text-xs shadow-[0_6px_18px_-6px_rgba(16,185,129,0.6)] transition active:scale-[0.98]"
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
            <div key={b.id} className="surface-card rounded-[20px] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[13.5px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {b.category}
                  </span>
                  {over && !hideAmounts && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/12 text-rose-500 border border-rose-500/20">
                      <AlertTriangle className="w-3 h-3" />
                      Over
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold tabular-nums ${over ? 'text-rose-500' : 'text-zinc-500 dark:text-zinc-400'}`}>
                    {formatINR(spent, hideAmounts)} / {formatINR(b.monthlyLimit, hideAmounts)}
                  </span>
                  <button
                    onClick={() => onDeleteBudget(b.id)}
                    className="p-1.5 rounded-xl text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition"
                    title="Delete budget"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="w-full h-2.5 rounded-full bg-black/[0.06] dark:bg-white/[0.07] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    over
                      ? 'bg-gradient-to-r from-rose-500 to-pink-500'
                      : pct >= 80
                      ? 'bg-gradient-to-r from-amber-500 to-orange-400'
                      : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                  }`}
                  style={{ width: `${hideAmounts ? 0 : pct}%` }}
                />
              </div>
            </div>
          );
        })}
        {budgets.length === 0 && (
          <div className="surface-card rounded-[22px] p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No monthly budgets set yet. Add one above to track spending limits.
          </div>
        )}
      </div>
    </div>
  );
}

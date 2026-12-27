import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { TransactionRecord, TransactionType } from '../types';
import { formatDisplayDate } from '../lib/format';
import { TransactionRow } from './TransactionRow';

interface HistoryViewProps {
  entries: TransactionRecord[];
  hideAmounts: boolean;
  onDelete: (id: string) => void;
}

export function HistoryView({ entries, hideAmounts, onDelete }: HistoryViewProps) {
  const [filter, setFilter] = useState<'all' | TransactionType>('all');
  const [query, setQuery] = useState('');

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = entries.filter((e) => {
      if (filter !== 'all' && e.type !== filter) return false;
      if (q && !e.note.toLowerCase().includes(q) && !e.category.toLowerCase().includes(q)) return false;
      return true;
    });

    const map = new Map<string, TransactionRecord[]>();
    for (const item of filtered) {
      const list = map.get(item.occurredOn) ?? [];
      list.push(item);
      map.set(item.occurredOn, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [entries, filter, query]);

  const totalCount = grouped.reduce((s, [, list]) => s + list.length, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between px-0.5">
        <div>
          <h2 className="text-[20px] font-display font-bold text-zinc-900 dark:text-white">
            History
          </h2>
          <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
            Every manual entry in chronological order
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-[10.5px] font-semibold tabular-nums bg-black/[0.04] dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300">
          {totalCount} items
        </span>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search info or category..."
          className="w-full surface-card focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none rounded-[16px] pl-10 pr-3.5 py-2.5 text-[13px] text-zinc-900 dark:text-zinc-100 transition"
        />
      </div>

      {/* Filter pills */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {(['all', 'saved', 'spent', 'income'] as const).map((t) => {
          const active = filter === t;
          const label = t === 'all' ? 'All' : t === 'income' ? 'Salary' : t.charAt(0).toUpperCase() + t.slice(1);
          return (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold border transition active:scale-95 ${
                active
                  ? 'bg-emerald-500 text-zinc-950 border-emerald-500 shadow-[0_4px_12px_-4px_rgba(16,185,129,0.6)]'
                  : 'bg-white dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] text-zinc-600 dark:text-zinc-300 hover:border-emerald-500/30'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Grouped list */}
      <div className="space-y-4">
        {grouped.map(([date, list]) => (
          <div key={date} className="space-y-2">
            <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400 px-1">
              {formatDisplayDate(date)}
            </div>
            <div className="space-y-2">
              {list.map((entry) => (
                <TransactionRow
                  key={entry.id}
                  entry={entry}
                  hideAmounts={hideAmounts}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </div>
        ))}
        {grouped.length === 0 && (
          <div className="surface-card rounded-[22px] p-10 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No matching entries found.
          </div>
        )}
      </div>
    </div>
  );
}

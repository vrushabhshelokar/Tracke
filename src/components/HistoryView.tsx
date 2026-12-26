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
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">History</h2>
        <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{totalCount} entries</span>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-2.5" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search info or category..."
          className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus:border-emerald-500 focus:outline-none rounded-xl pl-9 pr-3 py-2 text-xs text-zinc-900 dark:text-zinc-100"
        />
      </div>

      {/* Filter pills */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(['all', 'saved', 'spent', 'income'] as const).map((t) => {
          const active = filter === t;
          const label = t === 'all' ? 'All' : t === 'income' ? 'Salary' : t.charAt(0).toUpperCase() + t.slice(1);
          return (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                active
                  ? 'bg-emerald-500 text-zinc-950 border-emerald-500'
                  : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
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
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 px-0.5">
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
          <div className="bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No matching entries found.
          </div>
        )}
      </div>
    </div>
  );
}

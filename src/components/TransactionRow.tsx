import { ArrowDownLeft, ArrowUpRight, Sparkles, Trash2 } from 'lucide-react';
import type { TransactionRecord } from '../types';
import { formatINR } from '../lib/format';

interface TransactionRowProps {
  entry: TransactionRecord;
  hideAmounts: boolean;
  onDelete: (id: string) => void;
}

export function TransactionRow({ entry, hideAmounts, onDelete }: TransactionRowProps) {
  const meta =
    entry.type === 'saved'
      ? {
          sign: '+',
          label: 'Saved',
          color: 'text-emerald-500 dark:text-emerald-400',
          bg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
          Icon: Sparkles,
        }
      : entry.type === 'spent'
      ? {
          sign: '−',
          label: 'Spent',
          color: 'text-rose-500 dark:text-rose-400',
          bg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
          Icon: ArrowUpRight,
        }
      : {
          sign: '+',
          label: 'Salary',
          color: 'text-sky-500 dark:text-sky-400',
          bg: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
          Icon: ArrowDownLeft,
        };

  const { Icon } = meta;

  return (
    <div className="bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl px-3.5 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center ${meta.bg}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-medium truncate text-zinc-900 dark:text-zinc-100">
            {entry.note || entry.category}
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 truncate">
            <span>{meta.label}</span>
            <span>•</span>
            <span>{entry.category}</span>
            {entry.synced === 0 && (
              <>
                <span>•</span>
                <span className="text-amber-500">Pending sync</span>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="text-right shrink-0 flex items-center gap-2">
        <span className={`text-sm font-bold ${meta.color}`}>
          {hideAmounts ? '₹••••' : `${meta.sign}${formatINR(entry.amount, false)}`}
        </span>
        <button
          onClick={() => onDelete(entry.id)}
          title="Delete entry"
          className="p-1 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

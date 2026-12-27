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
          color: 'text-emerald-600 dark:text-emerald-400',
          bg: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
          Icon: Sparkles,
        }
      : entry.type === 'spent'
      ? {
          sign: '−',
          label: 'Spent',
          color: 'text-rose-500 dark:text-rose-400',
          bg: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/20',
          Icon: ArrowUpRight,
        }
      : {
          sign: '+',
          label: 'Salary',
          color: 'text-sky-600 dark:text-sky-400',
          bg: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/20',
          Icon: ArrowDownLeft,
        };

  const { Icon } = meta;

  return (
    <div className="group surface-card rounded-[20px] px-3.5 py-3 flex items-center justify-between gap-3 transition duration-200 hover:border-black/[0.12] dark:hover:border-white/[0.14]">
      <div className="flex items-center gap-3 min-w-0">
        <div className={`w-10 h-10 rounded-[14px] border shrink-0 flex items-center justify-center ${meta.bg}`}>
          <Icon className="w-[17px] h-[17px]" />
        </div>
        <div className="min-w-0">
          <div className="text-[13.5px] font-semibold truncate text-zinc-900 dark:text-zinc-100 leading-snug">
            {entry.note || entry.category}
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 truncate mt-0.5">
            <span className="font-medium">{meta.label}</span>
            <span className="opacity-40">•</span>
            <span className="truncate">{entry.category}</span>
            {entry.synced === 0 && (
              <>
                <span className="opacity-40">•</span>
                <span className="text-amber-500 font-medium">Pending</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="text-right shrink-0 flex items-center gap-1.5">
        <span className={`text-[14px] font-display font-bold tabular-nums ${meta.color}`}>
          {hideAmounts ? '₹••••' : `${meta.sign}${formatINR(entry.amount, false)}`}
        </span>
        <button
          onClick={() => onDelete(entry.id)}
          title="Delete entry"
          className="p-1.5 rounded-xl text-zinc-400 opacity-70 hover:opacity-100 hover:text-rose-500 hover:bg-rose-500/10 transition active:scale-90"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

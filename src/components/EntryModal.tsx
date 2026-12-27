import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CATEGORIES, type TransactionType } from '../types';
import { todayISO } from '../lib/format';

interface EntryModalProps {
  open: boolean;
  initialType: TransactionType;
  goalName: string;
  onClose: () => void;
  onSave: (entry: {
    type: TransactionType;
    amount: number;
    note: string;
    category: string;
    occurredOn: string;
  }) => Promise<void>;
}

const QUICK_AMOUNTS = [20, 30, 100, 500, 1000];

export function EntryModal({ open, initialType, goalName, onClose, onSave }: EntryModalProps) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState(CATEGORIES[initialType][0]);
  const [occurredOn, setOccurredOn] = useState(todayISO());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setType(initialType);
      setCategory(CATEGORIES[initialType][0]);
      setAmount('');
      setNote('');
      setOccurredOn(todayISO());
      setError(null);
    }
  }, [open, initialType]);

  function handleTypeChange(next: TransactionType) {
    setType(next);
    setCategory(CATEGORIES[next][0]);
  }

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Enter an amount greater than ₹0');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        type,
        amount: num,
        note: note.trim() || category,
        category,
        occurredOn: occurredOn || todayISO(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  const placeholders: Record<TransactionType, string> = {
    saved: 'e.g. Saved ₹30 by walking, skipped snack...',
    spent: 'e.g. Chai with friends, bus ticket, recharge...',
    income: 'e.g. Part-time work, pocket money, gift...',
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end items-center">
      <div onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-[4px]" />
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-[440px] bg-white dark:bg-[#111115] border-t border-black/[0.08] dark:border-white/[0.1] shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.55)] rounded-t-[30px] p-5 pb-6 space-y-4 animate-pop max-h-[92vh] overflow-y-auto no-scrollbar"
      >
        <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700/80 rounded-full mx-auto -mt-1" />

        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[17px] font-display font-bold text-zinc-900 dark:text-zinc-100">
              Add Entry
            </h2>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              100% manual • single account pool
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8.5 h-8.5 rounded-full bg-zinc-100 dark:bg-white/[0.06] border border-black/[0.05] dark:border-white/[0.08] flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition active:scale-90"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented Type Switcher */}
        <div className="grid grid-cols-3 gap-1 bg-zinc-100 dark:bg-white/[0.04] p-1 rounded-[16px] border border-black/[0.05] dark:border-white/[0.06]">
          {(['saved', 'spent', 'income'] as const).map((t) => {
            const active = type === t;
            const style =
              t === 'saved'
                ? active
                  ? 'bg-emerald-500 text-zinc-950 shadow-[0_4px_14px_-4px_rgba(16,185,129,0.7)]'
                  : 'text-zinc-500 dark:text-zinc-400'
                : t === 'spent'
                ? active
                  ? 'bg-rose-500 text-white shadow-[0_4px_14px_-4px_rgba(244,63,94,0.65)]'
                  : 'text-zinc-500 dark:text-zinc-400'
                : active
                ? 'bg-sky-500 text-zinc-950 shadow-[0_4px_14px_-4px_rgba(14,165,233,0.65)]'
                : 'text-zinc-500 dark:text-zinc-400';
            const label = t === 'saved' ? '+ Saved' : t === 'spent' ? '− Spent' : '↓ Salary';
            return (
              <button
                key={t}
                type="button"
                onClick={() => handleTypeChange(t)}
                className={`py-2.5 rounded-[12px] text-xs font-bold transition-all duration-200 ${style}`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Amount Hero Input */}
        <div className="space-y-2">
          <label className="text-[10.5px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-[0.08em]">
            Amount (₹)
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-4 text-2xl font-display font-bold text-zinc-400">₹</span>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              autoFocus
              value={amount}
              onChange={(e) => { setAmount(e.target.value); setError(null); }}
              placeholder="0"
              className="w-full bg-zinc-50 dark:bg-black/40 border border-black/[0.08] dark:border-white/[0.1] focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none rounded-[20px] pl-11 pr-4 py-4 text-[32px] font-display font-extrabold tracking-tight tabular-nums text-zinc-900 dark:text-white transition"
            />
          </div>
          <div className="flex gap-1.5 pt-0.5 flex-wrap">
            {QUICK_AMOUNTS.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setAmount(String((Number(amount) || 0) + val))}
                className="px-3 py-1.5 rounded-full bg-zinc-100 dark:bg-white/[0.06] border border-black/[0.05] dark:border-white/[0.08] hover:border-emerald-500/40 text-[11px] font-semibold tabular-nums text-zinc-700 dark:text-zinc-200 transition active:scale-95"
              >
                +₹{val.toLocaleString('en-IN')}
              </button>
            ))}
          </div>
        </div>

        {/* Dedicated Info / Note Box */}
        <div className="space-y-1.5">
          <label className="text-[10.5px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-[0.08em]">
            Info about this money
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={placeholders[type]}
            className="w-full bg-zinc-50 dark:bg-black/40 border border-black/[0.08] dark:border-white/[0.1] focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none rounded-[16px] px-3.5 py-3 text-sm text-zinc-900 dark:text-zinc-100 transition"
          />
        </div>

        {/* Category & Date */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[10.5px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-[0.08em]">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-zinc-50 dark:bg-black/40 border border-black/[0.08] dark:border-white/[0.1] focus:border-emerald-500 focus:outline-none rounded-[14px] px-3 py-2.5 text-xs font-medium text-zinc-900 dark:text-zinc-100"
            >
              {CATEGORIES[type].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10.5px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-[0.08em]">
              Date
            </label>
            <input
              type="date"
              value={occurredOn}
              onChange={(e) => setOccurredOn(e.target.value)}
              className="w-full bg-zinc-50 dark:bg-black/40 border border-black/[0.08] dark:border-white/[0.1] focus:border-emerald-500 focus:outline-none rounded-[14px] px-3 py-2.5 text-xs font-medium text-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>

        {error && <p className="text-xs text-rose-500 font-semibold">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className={`w-full py-3.5 rounded-[18px] font-display font-bold text-sm transition-all duration-200 active:scale-[0.98] disabled:opacity-60 ${
            type === 'saved'
              ? 'bg-gradient-to-r from-emerald-400 to-emerald-500 text-zinc-950 shadow-[0_10px_24px_-8px_rgba(16,185,129,0.65)]'
              : type === 'spent'
              ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-[0_10px_24px_-8px_rgba(244,63,94,0.6)]'
              : 'bg-gradient-to-r from-sky-400 to-cyan-400 text-zinc-950 shadow-[0_10px_24px_-8px_rgba(14,165,233,0.6)]'
          }`}
        >
          {saving
            ? 'Saving…'
            : type === 'saved'
            ? 'Save Money'
            : type === 'spent'
            ? 'Add Spend'
            : 'Add Salary / Income'}
        </button>

        <p className="text-[11px] text-center text-zinc-500 dark:text-zinc-400">
          {type === 'saved'
            ? `Increases both your ${goalName} meter and Overall meter.`
            : type === 'spent'
            ? `Reduces both your ${goalName} meter and Overall balance.`
            : 'Salary is manual only — stays ₹0 if not added.'}
        </p>
      </form>
    </div>
  );
}

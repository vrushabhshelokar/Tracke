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
      <div onClick={onClose} className="absolute inset-0 bg-black/65 backdrop-blur-[2px]" />
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-[430px] bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 rounded-t-3xl p-5 space-y-4 animate-pop max-h-[92vh] overflow-y-auto no-scrollbar"
      >
        <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto -mt-1" />

        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Add Manual Entry
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Type Switcher */}
        <div className="grid grid-cols-3 gap-1.5 bg-zinc-100 dark:bg-zinc-950 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
          {(['saved', 'spent', 'income'] as const).map((t) => {
            const active = type === t;
            const style =
              t === 'saved'
                ? active
                  ? 'bg-emerald-500 text-zinc-950'
                  : 'text-zinc-500 dark:text-zinc-400'
                : t === 'spent'
                ? active
                  ? 'bg-rose-500 text-white'
                  : 'text-zinc-500 dark:text-zinc-400'
                : active
                ? 'bg-sky-500 text-zinc-950'
                : 'text-zinc-500 dark:text-zinc-400';
            const label = t === 'saved' ? '+ Saved' : t === 'spent' ? '− Spent' : '↓ Salary';
            return (
              <button
                key={t}
                type="button"
                onClick={() => handleTypeChange(t)}
                className={`py-2 rounded-lg text-xs font-semibold transition ${style}`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Amount */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            Amount (₹)
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-4 text-2xl font-semibold text-zinc-400">₹</span>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              autoFocus
              value={amount}
              onChange={(e) => { setAmount(e.target.value); setError(null); }}
              placeholder="0"
              className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 focus:border-emerald-500 focus:outline-none rounded-2xl pl-11 pr-4 py-3.5 text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div className="flex gap-1.5 pt-1 flex-wrap">
            {QUICK_AMOUNTS.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setAmount(String((Number(amount) || 0) + val))}
                className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-[11px] font-medium text-zinc-700 dark:text-zinc-300"
              >
                +₹{val.toLocaleString('en-IN')}
              </button>
            ))}
          </div>
        </div>

        {/* Dedicated Info / Note Box */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            Info about this money
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={placeholders[type]}
            className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 focus:border-emerald-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100"
          />
        </div>

        {/* Category & Date */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 focus:border-emerald-500 focus:outline-none rounded-xl px-3 py-2.5 text-xs text-zinc-900 dark:text-zinc-100"
            >
              {CATEGORIES[type].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
              Date
            </label>
            <input
              type="date"
              value={occurredOn}
              onChange={(e) => setOccurredOn(e.target.value)}
              className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 focus:border-emerald-500 focus:outline-none rounded-xl px-3 py-2.5 text-xs text-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>

        {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className={`w-full py-3.5 rounded-2xl font-semibold text-sm transition active:scale-[0.98] disabled:opacity-60 ${
            type === 'saved'
              ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950'
              : type === 'spent'
              ? 'bg-rose-500 hover:bg-rose-400 text-white'
              : 'bg-sky-500 hover:bg-sky-400 text-zinc-950'
          }`}
        >
          {saving
            ? 'Saving...'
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
            ? `Single account pool — reduces both your ${goalName} meter and Overall balance.`
            : 'Salary is manual only — stays ₹0 if not added.'}
        </p>
      </form>
    </div>
  );
}

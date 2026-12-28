import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Edit3,
  Plus,
  Receipt,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  SplitExpenseRecord,
  SplitMemberEmails,
  SplitMembers,
  SplitMode,
} from '../types';
import { formatDisplayDate, formatINR, todayISO } from '../lib/format';
import {
  computeSettlements,
  computeSplitBalances,
  splitEqually,
  type Settlement,
} from '../lib/split';

interface SplitViewProps {
  members: SplitMembers;
  memberEmails: SplitMemberEmails;
  isLiveGroup: boolean;
  isGroupOwner: boolean;
  currentUserEmail: string | null;
  records: SplitExpenseRecord[];
  hideAmounts: boolean;
  onUpdateGroup: (members: SplitMembers, memberEmails: SplitMemberEmails) => Promise<void>;
  onAddExpense: (input: {
    title: string;
    amount: number;
    paidBy: 0 | 1 | 2;
    splitMode: SplitMode;
    shares: [number, number, number];
    occurredOn: string;
  }) => Promise<void>;
  onSettleUp: (settlement: Settlement) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function SplitView({
  members,
  memberEmails,
  isLiveGroup,
  isGroupOwner,
  currentUserEmail,
  records,
  hideAmounts,
  onUpdateGroup,
  onAddExpense,
  onSettleUp,
  onDelete,
}: SplitViewProps) {
  const [editingNames, setEditingNames] = useState(false);
  const [nameDraft, setNameDraft] = useState<SplitMembers>(members);
  const [emailDraft, setEmailDraft] = useState<SplitMemberEmails>(memberEmails);

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState<0 | 1 | 2>(0);
  const [splitMode, setSplitMode] = useState<SplitMode>('equal');
  const [customShares, setCustomShares] = useState<[string, string, string]>(['', '', '']);
  const [occurredOn, setOccurredOn] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const balances = useMemo(() => computeSplitBalances(records), [records]);
  const settlements = useMemo(() => computeSettlements(balances), [balances]);
  const totalSpent = useMemo(
    () => records.filter((r) => r.kind === 'expense').reduce((s, r) => s + Number(r.amount), 0),
    [records]
  );

  function openAddModal() {
    setTitle('');
    setAmount('');
    setPaidBy(0);
    setSplitMode('equal');
    setCustomShares(['', '', '']);
    setOccurredOn(todayISO());
    setError(null);
    setModalOpen(true);
  }

  function startEditNames() {
    setNameDraft([...members] as SplitMembers);
    setEmailDraft([
      memberEmails[0] || currentUserEmail || '',
      memberEmails[1] || '',
      memberEmails[2] || '',
    ]);
    setEditingNames(true);
  }

  async function saveNames(e: React.FormEvent) {
    e.preventDefault();
    const cleanedNames: SplitMembers = [
      nameDraft[0].trim() || 'You',
      nameDraft[1].trim() || 'Friend 1',
      nameDraft[2].trim() || 'Friend 2',
    ];
    const cleanedEmails: SplitMemberEmails = [
      emailDraft[0].trim().toLowerCase(),
      emailDraft[1].trim().toLowerCase(),
      emailDraft[2].trim().toLowerCase(),
    ];
    await onUpdateGroup(cleanedNames, cleanedEmails);
    setEditingNames(false);
  }

  const linkedCount = memberEmails.filter((e) => e.trim().includes('@')).length;

  async function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    const total = Number(amount);
    if (!Number.isFinite(total) || total <= 0) {
      setError('Enter a total amount greater than ₹0');
      return;
    }

    let shares: [number, number, number];
    if (splitMode === 'equal') {
      shares = splitEqually(total);
    } else {
      const s0 = Number(customShares[0]) || 0;
      const s1 = Number(customShares[1]) || 0;
      const s2 = Number(customShares[2]) || 0;
      const sum = Math.round((s0 + s1 + s2) * 100) / 100;
      if (Math.abs(sum - total) > 0.05) {
        setError(`Custom shares must add up to ₹${total.toLocaleString('en-IN')} (currently ₹${sum.toLocaleString('en-IN')})`);
        return;
      }
      shares = [s0, s1, s2];
    }

    setSaving(true);
    try {
      await onAddExpense({
        title: title.trim() || 'Group bill',
        amount: total,
        paidBy,
        splitMode,
        shares,
        occurredOn: occurredOn || todayISO(),
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  const totalNum = Number(amount) || 0;
  const eqPreview = totalNum > 0 ? splitEqually(totalNum) : [0, 0, 0];

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex items-start justify-between gap-2 px-0.5">
        <div>
          <h2 className="text-[20px] font-display font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <span>Split (3 People)</span>
          </h2>
          <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
            Separate from your MacBook &amp; Overall meters
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="px-3 py-2 rounded-[14px] bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-zinc-950 text-xs font-display font-bold flex items-center gap-1 shadow-[0_8px_20px_-6px_rgba(16,185,129,0.65)] transition active:scale-95 shrink-0"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          Add Bill
        </button>
      </div>

      {/* Group Members & Net Balances Card */}
      <section className="hero-goal-card rounded-[24px] p-4 border border-emerald-500/20 space-y-3.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] px-2.5 py-1 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
            <Users className="w-3 h-3" />
            {isLiveGroup ? `Live Group • ${linkedCount}/3` : '3-Person Group'}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[10.5px] text-zinc-500 dark:text-zinc-400 tabular-nums">
              Total: <strong className="text-zinc-800 dark:text-zinc-200">{formatINR(totalSpent, hideAmounts)}</strong>
            </span>
            {isGroupOwner && (
              <button
                onClick={startEditNames}
                title="Edit members & login emails"
                className="w-7 h-7 rounded-full bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:text-emerald-500 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {editingNames ? (
          <form onSubmit={saveNames} className="space-y-2.5">
            <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 leading-snug">
              Add the other 2 members&apos; Supabase login emails — when they sign in, everyone sees this exact same live group.
            </p>
            <div className="space-y-2">
              {([0, 1, 2] as const).map((i) => (
                <div key={i} className="grid grid-cols-[1fr_1.45fr] gap-2">
                  <input
                    value={nameDraft[i]}
                    onChange={(e) => {
                      const next = [...nameDraft] as SplitMembers;
                      next[i] = e.target.value;
                      setNameDraft(next);
                    }}
                    maxLength={14}
                    placeholder={`Person ${i + 1}`}
                    className="bg-white dark:bg-black/40 border border-black/[0.08] dark:border-white/[0.12] focus:border-emerald-500 focus:outline-none rounded-xl px-2.5 py-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100"
                  />
                  <input
                    type="email"
                    value={emailDraft[i]}
                    onChange={(e) => {
                      const next = [...emailDraft] as SplitMemberEmails;
                      next[i] = e.target.value;
                      setEmailDraft(next);
                    }}
                    placeholder={i === 0 ? 'your@email.com' : `friend${i}@email.com`}
                    className="bg-white dark:bg-black/40 border border-black/[0.08] dark:border-white/[0.12] focus:border-emerald-500 focus:outline-none rounded-xl px-2.5 py-2 text-[11.5px] text-zinc-900 dark:text-zinc-100"
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold"
              >
                Save Live Group
              </button>
              <button
                type="button"
                onClick={() => setEditingNames(false)}
                className="px-3 py-2 rounded-xl bg-black/[0.05] dark:bg-white/[0.07] text-xs font-semibold text-zinc-600 dark:text-zinc-300"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {([0, 1, 2] as const).map((i) => {
              const bal = balances[i];
              const isPos = bal > 0.01;
              const isNeg = bal < -0.01;
              return (
                <div
                  key={i}
                  className="p-2.5 rounded-2xl bg-white/80 dark:bg-white/[0.04] border border-black/[0.05] dark:border-white/[0.06] text-center"
                >
                  <div className="text-[11px] font-semibold truncate text-zinc-700 dark:text-zinc-200">
                    {members[i]}
                  </div>
                  <div
                    className={`text-[13.5px] font-display font-extrabold mt-0.5 tabular-nums ${
                      isPos
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : isNeg
                        ? 'text-rose-500 dark:text-rose-400'
                        : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {hideAmounts
                      ? '₹••••'
                      : isPos
                      ? `+${formatINR(bal, false)}`
                      : isNeg
                      ? `−${formatINR(-bal, false)}`
                      : '₹0'}
                  </div>
                  <div className="text-[9.5px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {isPos ? 'gets back' : isNeg ? 'owes' : 'settled'}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Who Owes Whom (Simplified Settlements) */}
      <section className="surface-card rounded-[22px] p-4 space-y-2.5">
        <h3 className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
          Who Owes Whom
        </h3>

        {settlements.length > 0 ? (
          <div className="space-y-2">
            {settlements.map((s) => (
              <div
                key={`${s.from}-${s.to}`}
                className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06]"
              >
                <div className="flex items-center gap-1.5 text-xs min-w-0">
                  <span className="font-bold text-rose-500 dark:text-rose-400 truncate">
                    {members[s.from]}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 truncate">
                    {members[s.to]}
                  </span>
                  <span className="font-display font-extrabold tabular-nums text-zinc-900 dark:text-zinc-100 ml-1 shrink-0">
                    {formatINR(s.amount, hideAmounts)}
                  </span>
                </div>
                <button
                  onClick={() => onSettleUp(s)}
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-bold shrink-0 transition active:scale-95"
                >
                  Settle Up
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 py-1">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="font-medium">All settled up! Nobody owes anything.</span>
          </div>
        )}
      </section>

      {/* Split History */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
            Split History
          </h3>
          <span className="text-[10.5px] font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
            {records.length} items
          </span>
        </div>

        <div className="space-y-2">
          {records.map((r) => {
            const isSettle = r.kind === 'settlement';
            const recipientIdx = r.shares.findIndex((x) => x > 0) as 0 | 1 | 2;
            return (
              <div
                key={r.id}
                className="surface-card rounded-[20px] px-3.5 py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-[14px] border shrink-0 flex items-center justify-center ${
                      isSettle
                        ? 'bg-sky-500/12 text-sky-500 border-sky-500/20'
                        : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                    }`}
                  >
                    {isSettle ? <CheckCircle2 className="w-4 h-4" /> : <Receipt className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold truncate text-zinc-900 dark:text-zinc-100">
                      {isSettle
                        ? `${members[r.paidBy]} paid ${members[recipientIdx >= 0 ? recipientIdx : 0]}`
                        : r.title || 'Group bill'}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 truncate mt-0.5">
                      <span>{isSettle ? 'Settlement' : `${members[r.paidBy]} paid`}</span>
                      {!isSettle && (
                        <>
                          <span className="opacity-40">•</span>
                          <span className="capitalize">{r.splitMode}</span>
                        </>
                      )}
                      <span className="opacity-40">•</span>
                      <span>{formatDisplayDate(r.occurredOn)}</span>
                      {r.synced === 0 && (
                        <>
                          <span className="opacity-40">•</span>
                          <span className="text-amber-500 font-medium">Pending</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 flex items-center gap-1.5">
                  <span
                    className={`text-[14px] font-display font-bold tabular-nums ${
                      isSettle ? 'text-sky-600 dark:text-sky-400' : 'text-zinc-900 dark:text-zinc-100'
                    }`}
                  >
                    {formatINR(r.amount, hideAmounts)}
                  </span>
                  <button
                    onClick={() => onDelete(r.id)}
                    title="Delete entry"
                    className="p-1.5 rounded-xl text-zinc-400 opacity-70 hover:opacity-100 hover:text-rose-500 hover:bg-rose-500/10 transition active:scale-90"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {records.length === 0 && (
            <div className="surface-card rounded-[22px] p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              No shared bills yet. Tap <strong className="text-zinc-800 dark:text-zinc-200">+ Add Bill</strong> to split an expense between {members.join(', ')}.
            </div>
          )}
        </div>
      </section>

      {/* Add Split Bill Bottom Sheet */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end items-center">
          <div
            onClick={() => setModalOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-[4px]"
          />
          <form
            onSubmit={handleAddSubmit}
            className="relative w-full max-w-[440px] bg-white dark:bg-[#111115] border-t border-black/[0.08] dark:border-white/[0.1] shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.55)] rounded-t-[30px] p-5 pb-6 space-y-4 animate-pop max-h-[92vh] overflow-y-auto no-scrollbar"
          >
            <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700/80 rounded-full mx-auto -mt-1" />

            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[17px] font-display font-bold text-zinc-900 dark:text-zinc-100">
                  Add Split Bill
                </h2>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Does not affect your MacBook goal meter
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8.5 h-8.5 rounded-full bg-zinc-100 dark:bg-white/[0.06] flex items-center justify-center text-zinc-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Amount */}
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-[0.08em]">
                Total Bill (₹)
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-2xl font-display font-bold text-zinc-400">
                  ₹
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  autoFocus
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setError(null);
                  }}
                  placeholder="0"
                  className="w-full bg-zinc-50 dark:bg-black/40 border border-black/[0.08] dark:border-white/[0.1] focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none rounded-[20px] pl-11 pr-4 py-3.5 text-[30px] font-display font-extrabold tabular-nums text-zinc-900 dark:text-white"
                />
              </div>
            </div>

            {/* Info / Note */}
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-[0.08em]">
                Info about this bill
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Dinner, cab fare, movie tickets..."
                className="w-full bg-zinc-50 dark:bg-black/40 border border-black/[0.08] dark:border-white/[0.1] focus:border-emerald-500 focus:outline-none rounded-[16px] px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>

            {/* Who Paid */}
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-[0.08em]">
                Who Paid?
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-zinc-100 dark:bg-white/[0.04] p-1 rounded-[16px] border border-black/[0.05] dark:border-white/[0.06]">
                {([0, 1, 2] as const).map((i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPaidBy(i)}
                    className={`py-2 rounded-[12px] text-xs font-bold truncate px-1 transition ${
                      paidBy === i
                        ? 'bg-emerald-500 text-zinc-950 shadow-[0_4px_12px_-4px_rgba(16,185,129,0.65)]'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {members[i]}
                  </button>
                ))}
              </div>
            </div>

            {/* Split Mode */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10.5px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-[0.08em]">
                  Split Mode
                </label>
                <div className="flex gap-1 bg-zinc-100 dark:bg-white/[0.04] p-0.5 rounded-xl border border-black/[0.05] dark:border-white/[0.06]">
                  {(['equal', 'custom'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setSplitMode(m);
                        setError(null);
                      }}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                        splitMode === m
                          ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {m === 'equal' ? 'Equal (÷3)' : 'Custom'}
                    </button>
                  ))}
                </div>
              </div>

              {splitMode === 'equal' ? (
                <div className="grid grid-cols-3 gap-2">
                  {([0, 1, 2] as const).map((i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.07] p-2 text-center"
                    >
                      <div className="text-[10px] text-zinc-500 truncate">{members[i]}</div>
                      <div className="text-xs font-display font-bold tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
                        {formatINR(eqPreview[i], false)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {([0, 1, 2] as const).map((i) => (
                    <div key={i} className="space-y-1">
                      <label className="text-[10px] text-zinc-500 truncate block text-center">
                        {members[i]}
                      </label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        value={customShares[i]}
                        onChange={(e) => {
                          const next = [...customShares] as [string, string, string];
                          next[i] = e.target.value;
                          setCustomShares(next);
                          setError(null);
                        }}
                        placeholder="₹0"
                        className="w-full bg-zinc-50 dark:bg-black/40 border border-black/[0.08] dark:border-white/[0.1] focus:border-emerald-500 focus:outline-none rounded-xl px-2 py-2 text-xs font-bold text-center tabular-nums text-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Date */}
            <div className="space-y-1">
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

            {error && <p className="text-xs text-rose-500 font-semibold">{error}</p>}

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3.5 rounded-[18px] bg-gradient-to-r from-emerald-400 to-emerald-500 text-zinc-950 font-display font-bold text-sm shadow-[0_10px_24px_-8px_rgba(16,185,129,0.65)] transition active:scale-[0.98] disabled:opacity-60"
            >
              {saving ? 'Adding…' : 'Add Split Bill'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

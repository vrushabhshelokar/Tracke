import { useState } from 'react';
import { Delete, ShieldCheck } from 'lucide-react';
import { hashPin } from '../lib/format';

interface PinLockProps {
  expectedHash: string;
  onUnlock: () => void;
}

export function PinLock({ expectedHash, onUnlock }: PinLockProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  async function pushDigit(d: string) {
    if (pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    setError(false);

    if (next.length === 4) {
      const h = await hashPin(next);
      if (h === expectedHash) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => setPin(''), 350);
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 app-backdrop bg-[#060608] text-zinc-100 flex flex-col items-center justify-center p-6">
      <div className="w-14 h-14 rounded-[20px] bg-emerald-500/15 border border-emerald-400/30 shadow-[0_12px_30px_-10px_rgba(16,185,129,0.5)] flex items-center justify-center text-emerald-400 mb-4">
        <ShieldCheck className="w-6 h-6" />
      </div>
      <h2 className="text-xl font-display font-bold tracking-tight">Tracke Locked</h2>
      <p className="text-xs text-zinc-400 mt-1 mb-6">Enter your 4-digit PIN</p>

      <div className="flex gap-3.5 mb-7">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`w-3.5 h-3.5 rounded-full border transition-all duration-200 ${
              error
                ? 'bg-rose-500 border-rose-500 scale-110'
                : i < pin.length
                ? 'bg-emerald-400 border-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.75)] scale-110'
                : 'border-zinc-700'
            }`}
          />
        ))}
      </div>

      {error && <p className="text-xs text-rose-400 font-medium mb-4">Incorrect PIN. Try again.</p>}

      <div className="grid grid-cols-3 gap-3 w-full max-w-[270px]">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button
            key={d}
            onClick={() => pushDigit(d)}
            className="h-15 rounded-[20px] bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.08] text-xl font-display font-bold transition active:scale-95"
          >
            {d}
          </button>
        ))}
        <div />
        <button
          onClick={() => pushDigit('0')}
          className="h-15 rounded-[20px] bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.08] text-xl font-display font-bold transition active:scale-95"
        >
          0
        </button>
        <button
          onClick={() => { setPin((p) => p.slice(0, -1)); setError(false); }}
          className="h-15 rounded-[20px] bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.08] flex items-center justify-center text-zinc-400 transition active:scale-95"
          aria-label="Backspace"
        >
          <Delete className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

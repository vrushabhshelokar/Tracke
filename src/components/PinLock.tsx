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
    <div className="fixed inset-0 z-50 bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-6">
      <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
        <ShieldCheck className="w-6 h-6" />
      </div>
      <h2 className="text-lg font-bold">Tracke Locked</h2>
      <p className="text-xs text-zinc-400 mt-1 mb-6">Enter your 4-digit PIN</p>

      <div className="flex gap-3 mb-6">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`w-3.5 h-3.5 rounded-full border transition ${
              error
                ? 'bg-rose-500 border-rose-500'
                : i < pin.length
                ? 'bg-emerald-400 border-emerald-400'
                : 'border-zinc-700'
            }`}
          />
        ))}
      </div>

      {error && <p className="text-xs text-rose-400 mb-4">Incorrect PIN. Try again.</p>}

      <div className="grid grid-cols-3 gap-3 w-full max-w-[260px]">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button
            key={d}
            onClick={() => pushDigit(d)}
            className="h-14 rounded-2xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-lg font-semibold transition active:scale-95"
          >
            {d}
          </button>
        ))}
        <div />
        <button
          onClick={() => pushDigit('0')}
          className="h-14 rounded-2xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-lg font-semibold transition active:scale-95"
        >
          0
        </button>
        <button
          onClick={() => { setPin((p) => p.slice(0, -1)); setError(false); }}
          className="h-14 rounded-2xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 flex items-center justify-center text-zinc-400 transition active:scale-95"
          aria-label="Backspace"
        >
          <Delete className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

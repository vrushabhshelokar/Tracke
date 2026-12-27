import { useState } from 'react';
import { Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface AuthScreenProps {
  onContinueLocal: () => void;
  onAuthenticated: () => void;
}

export function AuthScreen({ onContinueLocal, onAuthenticated }: AuthScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) throw err;
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen app-backdrop bg-[#060608] text-zinc-100 flex items-center justify-center p-5">
      <div className="w-full max-w-[380px] space-y-6 animate-view">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-[22px] bg-gradient-to-br from-emerald-400/25 via-emerald-500/15 to-teal-500/10 border border-emerald-400/30 shadow-[0_14px_40px_-14px_rgba(16,185,129,0.55),inset_0_1px_0_rgba(255,255,255,0.2)] flex items-center justify-center text-emerald-400 font-display font-extrabold text-3xl">
            T
          </div>
          <div>
            <h1 className="text-[28px] font-display font-extrabold tracking-tight text-white">
              Tracke
            </h1>
            <p className="text-xs text-zinc-400 mt-1">
              Minimal, manual-only tracker for your MacBook goal.
            </p>
          </div>
        </div>

        {isSupabaseConfigured ? (
          <form
            onSubmit={handleSubmit}
            className="surface-card rounded-[28px] p-5 space-y-4 backdrop-blur-xl"
          >
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-full py-1.5 px-3 mx-auto w-fit">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Private • Invite-Only Access</span>
            </div>

            <div className="space-y-3">
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-black/40 border border-white/[0.1] focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none rounded-[16px] pl-10 pr-3.5 py-3 text-sm transition"
                />
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full bg-black/40 border border-white/[0.1] focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none rounded-[16px] pl-10 pr-3.5 py-3 text-sm transition"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-[14px] px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-[16px] bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 disabled:opacity-60 text-zinc-950 font-display font-bold text-sm shadow-[0_10px_24px_-8px_rgba(16,185,129,0.65)] transition active:scale-[0.98]"
            >
              {loading ? 'Signing in…' : 'Sign In'}
            </button>

            <p className="text-[11px] text-center text-zinc-400 leading-relaxed pt-1">
              New accounts require admin approval. Ask the admin to create or invite your account.
            </p>
          </form>
        ) : (
          <div className="surface-card rounded-[28px] p-5 space-y-4">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-zinc-300 leading-relaxed space-y-1">
                <p className="font-semibold text-zinc-100">Offline-First Mode Ready</p>
                <p className="text-zinc-400">
                  Add your Supabase URL &amp; anon key in <code className="text-emerald-400">.env</code> anytime to enable cloud sync and login.
                </p>
              </div>
            </div>
            <button
              onClick={onContinueLocal}
              className="w-full py-3.5 rounded-[16px] bg-gradient-to-r from-emerald-400 to-emerald-500 text-zinc-950 font-display font-bold text-sm shadow-[0_10px_24px_-8px_rgba(16,185,129,0.65)] transition active:scale-[0.98]"
            >
              Start Using Tracke
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

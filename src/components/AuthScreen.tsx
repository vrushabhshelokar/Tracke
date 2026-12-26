import { useState } from 'react';
import { Lock, Mail, Sparkles } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface AuthScreenProps {
  onContinueLocal: () => void;
  onAuthenticated: () => void;
}

export function AuthScreen({ onContinueLocal, onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        onAuthenticated();
      } else {
        const { error: err } = await supabase.auth.signUp({ email, password });
        if (err) throw err;
        setMessage('Account created! Check your email to confirm (or sign in if confirmation is off).');
        setMode('signin');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-5">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-2xl">
            T
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Tracke</h1>
          <p className="text-xs text-zinc-400">
            Simple, manual-only savings &amp; expense tracker for your MacBook goal.
          </p>
        </div>

        {isSupabaseConfigured ? (
          <form onSubmit={handleSubmit} className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 space-y-4">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-950 border border-zinc-800">
              <button
                type="button"
                onClick={() => { setMode('signin'); setError(null); }}
                className={`py-2 rounded-lg text-xs font-semibold transition ${
                  mode === 'signin' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('signup'); setError(null); }}
                className={`py-2 rounded-lg text-xs font-semibold transition ${
                  mode === 'signup' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="space-y-3">
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            {error && <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">{error}</p>}
            {message && <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2">{message}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-zinc-950 font-semibold text-sm transition"
            >
              {loading ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Create Private Account'}
            </button>

            <button
              type="button"
              onClick={onContinueLocal}
              className="w-full py-2.5 rounded-xl border border-zinc-800 text-xs text-zinc-400 hover:text-zinc-200 transition"
            >
              Use offline on this device only
            </button>
          </form>
        ) : (
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 space-y-4">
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
              className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm transition"
            >
              Start Using Tracke
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

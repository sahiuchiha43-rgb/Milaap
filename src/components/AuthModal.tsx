import React, { useState } from 'react';
import { Mic, Phone, X } from 'lucide-react';
import { motion } from 'motion/react';
import { PublicUser, UserGender, UserRole } from '../types';

interface AuthModalProps {
  onClose: () => void;
  onAuthenticated: (token: string, user: PublicUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [gender, setGender] = useState<UserGender>('male');
  const [role, setRole] = useState<UserRole>('viewer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGenderChange = (nextGender: UserGender) => {
    setGender(nextGender);
    if (nextGender === 'male') {
      setRole('viewer');
    } else {
      setRole('host');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const effectiveRole: UserRole = gender === 'female' ? role : 'viewer';
      const body =
        mode === 'register'
          ? { name, email, password, gender, role: effectiveRole }
          : { email, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      onAuthenticated(data.token, data.user);
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        className="ios-glass relative w-full max-w-md rounded-t-[28px] sm:rounded-[28px] p-6 pb-8 sm:pb-6 shadow-2xl"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in"
          className="absolute right-4 top-4 rounded-xl p-2 text-[#9A9AA4] hover:bg-white/10 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 id="auth-modal-title" className="font-display text-2xl font-semibold text-[#F5F5F7]">
          {mode === 'register' ? 'Create your Milaap account' : 'Sign in to Milaap'}
        </h2>
        <p className="mt-1 text-xs text-[#9A9AA4]">
          {mode === 'register'
            ? 'Join to connect on private 1-on-1 audio and video calls.'
            : 'Sign in with your account email and password.'}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-black/40 p-1 border border-white/10">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === 'register'
                ? 'bg-white/15 text-white'
                : 'text-[#9A9AA4] hover:text-white'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === 'login'
                ? 'bg-white/15 text-white'
                : 'text-[#9A9AA4] hover:text-white'
            }`}
          >
            Sign In
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <div>
              <span className="block text-xs font-medium text-[#E5E5EA] mb-2">
                Gender
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleGenderChange('male')}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                    gender === 'male'
                      ? 'border-[#FF2D55] bg-[#FF2D55]/18 text-white'
                      : 'border-white/10 bg-black/30 text-[#9A9AA4] hover:text-white'
                  }`}
                >
                  Male
                </button>
                <button
                  type="button"
                  onClick={() => handleGenderChange('female')}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                    gender === 'female'
                      ? 'border-[#FF2D55] bg-[#FF2D55]/18 text-white'
                      : 'border-white/10 bg-black/30 text-[#9A9AA4] hover:text-white'
                  }`}
                >
                  Female
                </button>
              </div>
            </div>
          )}

          {/* Host option appears ONLY when Female is selected */}
          {mode === 'register' && gender === 'female' && (
            <div>
              <span className="block text-xs font-medium text-[#E5E5EA] mb-2">
                Choose Account Mode
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRole('host')}
                  className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-colors ${
                    role === 'host'
                      ? 'border-[#FF2D55] bg-[#FF2D55]/18 text-white'
                      : 'border-white/10 bg-black/30 text-[#9A9AA4] hover:text-white'
                  }`}
                >
                  <Mic className="h-4 w-4 mb-1.5 text-[#FF2D55]" />
                  <span className="text-xs font-semibold text-[#F5F5F7]">Join as Host</span>
                  <span className="mt-0.5 text-[11px] text-[#9A9AA4]">
                    Earn creator share
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('viewer')}
                  className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-colors ${
                    role === 'viewer'
                      ? 'border-[#FF2D55] bg-[#FF2D55]/18 text-white'
                      : 'border-white/10 bg-black/30 text-[#9A9AA4] hover:text-white'
                  }`}
                >
                  <Phone className="h-4 w-4 mb-1.5 text-[#FF2D55]" />
                  <span className="text-xs font-semibold text-[#F5F5F7]">Join as Viewer</span>
                  <span className="mt-0.5 text-[11px] text-[#9A9AA4]">
                    +50 starter coins
                  </span>
                </button>
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                {gender === 'female' && role === 'host' ? 'Host Display Name' : 'Your Name'}
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  gender === 'female' && role === 'host'
                    ? 'e.g. Ananya Sharma'
                    : 'e.g. Aarav Mehta'
                }
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              maxLength={100}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: 0.97 }}
            className="w-full min-h-[44px] rounded-[14px] bg-[#FF2D55] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60 transition-colors"
          >
            {loading
              ? 'Please wait...'
              : mode === 'register'
                ? gender === 'female' && role === 'host'
                  ? 'Create Host Account'
                  : 'Create Account & Claim 50 Coins'
                : 'Sign In'}
          </motion.button>
        </form>
      </motion.div>
    </motion.div>
  );
};

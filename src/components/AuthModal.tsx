import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  ExternalLink,
  KeyRound,
  Lock,
  Mic,
  Phone,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PublicUser, UserGender, UserRole } from '../types';
import {
  TELEGRAM_SUPPORT_HANDLE,
  TELEGRAM_SUPPORT_URL,
  TelegramIcon,
} from './TelegramSupportModal';

interface AuthModalProps {
  ownerSetupOpen?: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, user: PublicUser, becameOwner?: boolean) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  ownerSetupOpen = false,
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'register' | 'login' | 'forgot'>('register');
  const [loginSubMode, setLoginSubMode] = useState<'otp' | 'password'>('otp');

  const [gender, setGender] = useState<UserGender>('male');
  const [role, setRole] = useState<UserRole>('viewer');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // OTP state
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [relayOtpPreview, setRelayOtpPreview] = useState<string | null>(null);
  const [otpCountdown, setOtpCountdown] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (otpCountdown <= 0) return;
    const t = setTimeout(() => setOtpCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [otpCountdown]);

  const resetOtpState = () => {
    setOtpCode('');
    setOtpSent(false);
    setRelayOtpPreview(null);
    setOtpCountdown(0);
    setError(null);
  };

  const handleGenderChange = (nextGender: UserGender) => {
    setGender(nextGender);
    if (nextGender === 'male') {
      setRole('viewer');
    } else {
      setRole('host');
    }
  };

  const handleSendOtp = async (purpose: 'register' | 'login' | 'forgot') => {
    setError(null);
    setSendingOtp(true);
    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, purpose }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to send OTP.');
        return;
      }
      setOtpSent(true);
      setOtpCountdown(15);
      setRelayOtpPreview(data.relayOtp ? String(data.relayOtp) : null);
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'forgot') {
        const res = await fetch('/api/auth/reset-password-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone, otp: otpCode, newPassword }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Unable to reset password.');
          return;
        }
        onAuthenticated(data.token, data.user, false);
        return;
      }

      if (mode === 'register') {
        const effectiveRole: UserRole = gender === 'female' ? role : 'viewer';
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            phone,
            otp: otpCode,
            password,
            gender,
            role: effectiveRole,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Registration failed.');
          return;
        }
        onAuthenticated(data.token, data.user, Boolean(data.becameOwner));
        return;
      }

      if (loginSubMode === 'otp') {
        const res = await fetch('/api/auth/login-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone, otp: otpCode }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'OTP sign in failed.');
          return;
        }
        onAuthenticated(data.token, data.user, false);
        return;
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Sign in failed.');
        return;
      }
      onAuthenticated(data.token, data.user, false);
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderPhoneInput = (id: string, label = 'Mobile Number (10 digits)') => (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 flex-1 rounded-xl border border-white/12 bg-black/40 px-3 py-2.5 focus-within:border-[#FF2D55]">
          <span className="text-xs font-semibold text-[#9A9AA4] border-r border-white/12 pr-2 select-none">
            +91
          </span>
          <input
            id={id}
            type="tel"
            inputMode="numeric"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s-]/g, '').slice(0, 14))}
            placeholder="9876543210"
            className="w-full bg-transparent text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:outline-none tabular-nums"
          />
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          disabled={sendingOtp || otpCountdown > 0 || phone.replace(/\D/g, '').length < 10}
          onClick={() =>
            handleSendOtp(mode === 'register' ? 'register' : mode === 'forgot' ? 'forgot' : 'login')
          }
          className="shrink-0 min-h-[42px] rounded-xl bg-white/10 border border-white/15 px-3.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/15 disabled:opacity-50 transition-colors whitespace-nowrap"
        >
          {sendingOtp
            ? 'Sending...'
            : otpCountdown > 0
              ? `Resend ${otpCountdown}s`
              : otpSent
                ? 'Resend OTP'
                : 'Send OTP'}
        </motion.button>
      </div>
    </div>
  );

  const renderOtpBlock = () => (
    <AnimatePresence>
      {(otpSent || relayOtpPreview) && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          className="space-y-3"
        >
          {relayOtpPreview && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/12 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <div className="text-xs">
                  <p className="font-semibold text-emerald-200">
                    Your 6-Digit OTP:{' '}
                    <span className="font-mono text-sm tracking-widest text-white">
                      {relayOtpPreview}
                    </span>
                  </p>
                  <p className="text-[11px] text-emerald-200/80">Valid for 5 minutes</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOtpCode(relayOtpPreview)}
                className="shrink-0 rounded-xl bg-emerald-500 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-600 transition-colors"
              >
                Auto-Fill
              </button>
            </div>
          )}

          <div>
            <label htmlFor="auth-otp-input" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
              Enter 6-Digit OTP
            </label>
            <input
              id="auth-otp-input"
              type="text"
              inputMode="numeric"
              required
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="● ● ● ● ● ●"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-center font-mono text-lg tracking-[0.45em] text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none tabular-nums"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        className="ios-glass-sheet relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-[32px] sm:rounded-[32px] p-6 pb-8 sm:pb-6 shadow-2xl"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/25 sm:hidden" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in"
          className="absolute right-4 top-4 rounded-xl p-2 text-[#9A9AA4] hover:bg-white/10 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 id="auth-modal-title" className="font-display text-2xl font-semibold text-[#F5F5F7]">
          {mode === 'register'
            ? 'Create Milaap Account'
            : mode === 'forgot'
              ? 'Reset Password via OTP'
              : 'Sign in with Number'}
        </h2>
        <p className="mt-1 text-xs text-[#9A9AA4]">
          {mode === 'register'
            ? 'Register securely with your 10-digit mobile number and OTP verification.'
            : mode === 'forgot'
              ? 'Verify your registered mobile number with OTP to set a new password.'
              : 'Sign in instantly using your mobile number & OTP or password.'}
        </p>

        {ownerSetupOpen && mode === 'register' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/12 p-3 text-xs text-amber-100"
          >
            <Crown className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Owner Account Setup Active:</strong> The account you create right now will automatically become the <strong>Platform Owner</strong> account!
            </p>
          </motion.div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-black/40 p-1 border border-white/10">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              resetOtpState();
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === 'register'
                ? 'bg-[#FF2D55] text-white'
                : 'text-[#9A9AA4] hover:text-white'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              resetOtpState();
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === 'login' || mode === 'forgot'
                ? 'bg-[#FF2D55] text-white'
                : 'text-[#9A9AA4] hover:text-white'
            }`}
          >
            Sign In
          </button>
        </div>

        {mode === 'forgot' ? (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {renderPhoneInput('forgot-phone', 'Registered Mobile Number')}
            {renderOtpBlock()}

            <div>
              <label htmlFor="forgot-new-pass" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                New Password (min 6 characters)
              </label>
              <input
                id="forgot-new-pass"
                type="password"
                required
                minLength={6}
                maxLength={100}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Choose a strong new password"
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
              disabled={loading || otpCode.length !== 6}
              whileTap={{ scale: 0.97 }}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#FF2D55] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-55 transition-colors"
            >
              <KeyRound className="h-4 w-4" />
              <span>{loading ? 'Updating Password...' : 'Verify OTP & Reset Password'}</span>
            </motion.button>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  resetOtpState();
                }}
                className="text-xs font-medium text-[#9A9AA4] hover:text-white transition-colors"
              >
                Back to Sign In
              </button>
              <a
                href={TELEGRAM_SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:underline"
              >
                <TelegramIcon className="h-3.5 w-3.5" />
                <span>@{TELEGRAM_SUPPORT_HANDLE}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </form>
        ) : mode === 'login' ? (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-black/30 p-1">
              <button
                type="button"
                onClick={() => {
                  setLoginSubMode('otp');
                  resetOtpState();
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${
                  loginSubMode === 'otp'
                    ? 'bg-white/15 text-white'
                    : 'text-[#9A9AA4] hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Number + OTP</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginSubMode('password');
                  resetOtpState();
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${
                  loginSubMode === 'password'
                    ? 'bg-white/15 text-white'
                    : 'text-[#9A9AA4] hover:text-white'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Password</span>
              </button>
            </div>

            {loginSubMode === 'otp' ? (
              <>
                {renderPhoneInput('login-phone')}
                {renderOtpBlock()}

                {error && (
                  <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {error}
                  </p>
                )}

                <motion.button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  whileTap={{ scale: 0.97 }}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#FF2D55] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-55 transition-colors"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>{loading ? 'Verifying OTP...' : 'Sign In with OTP'}</span>
                </motion.button>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="auth-identifier" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                    Mobile Number or Email
                  </label>
                  <input
                    id="auth-identifier"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="auth-password" className="block text-xs font-medium text-[#E5E5EA]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        resetOtpState();
                      }}
                      className="text-[11px] font-semibold text-[#FF2D55] hover:underline"
                    >
                      Forgot via OTP?
                    </button>
                  </div>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    maxLength={100}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Your account password"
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
                  {loading ? 'Signing in...' : 'Sign In'}
                </motion.button>
              </>
            )}

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setMode('forgot');
                  resetOtpState();
                }}
                className="text-xs font-medium text-[#9A9AA4] hover:text-white transition-colors"
              >
                Forgot Password? Reset with Mobile OTP
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <span className="block text-xs font-medium text-[#E5E5EA] mb-2">Gender</span>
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

            {gender === 'female' && (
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
                    <span className="mt-0.5 text-[11px] text-[#9A9AA4]">Earn creator share</span>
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
                    <span className="mt-0.5 text-[11px] text-[#9A9AA4]">+50 starter coins</span>
                  </button>
                </div>
              </div>
            )}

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
                  gender === 'female' && role === 'host' ? 'e.g. Anjali Kushwah' : 'e.g. Aarav Mehta'
                }
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
              />
            </div>

            {renderPhoneInput('reg-phone')}
            {renderOtpBlock()}

            <div>
              <label htmlFor="reg-password" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                Create Password (min 6 characters)
              </label>
              <input
                id="reg-password"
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
              disabled={loading || otpCode.length !== 6}
              whileTap={{ scale: 0.97 }}
              className="w-full min-h-[44px] rounded-[14px] bg-[#FF2D55] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-55 transition-colors"
            >
              {loading
                ? 'Creating Account...'
                : ownerSetupOpen
                  ? 'Create Owner Account'
                  : gender === 'female' && role === 'host'
                    ? 'Verify OTP & Create Host Account'
                    : 'Verify OTP & Claim 50 Coins'}
            </motion.button>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
};

import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Coins,
  Copy,
  CreditCard,
  Crown,
  ExternalLink,
  Gift,
  Heart,
  KeyRound,
  LogOut,
  MessageCircle,
  Phone,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CoinPack,
  CoinPaymentRequest,
  MembershipPlan,
  PlatformSettings,
  PublicUser,
  ViewerTask,
  WalletTransaction,
} from '../types';
import {
  TELEGRAM_SUPPORT_HANDLE,
  TELEGRAM_SUPPORT_URL,
  TelegramIcon,
} from './TelegramSupportModal';
import { UpiQrCode } from './UpiQrCode';

interface WalletViewProps {
  user: PublicUser | null;
  coinPacks: CoinPack[];
  membershipPlans?: MembershipPlan[];
  membershipHeroPosterUrl?: string;
  viewerTasks: ViewerTask[];
  claimedTaskIds: string[];
  settings: PlatformSettings | null;
  paymentRequests: CoinPaymentRequest[];
  transactions: WalletTransaction[];
  onOpenAuth: () => void;
  onClaimTask: (taskId: string) => Promise<void>;
  onTopUp: (packId: string) => Promise<void>;
  onSubmitUpiPayment: (payload: {
    packId: string;
    utr: string;
    note: string;
  }) => Promise<void>;
  onSubscribeMembership?: (payload: {
    tierId: MembershipPlan['id'];
    utr?: string;
    note?: string;
  }) => Promise<void>;
  onSignOut: () => void;
  onOpenSupport?: () => void;
  onOpenChangePassword?: () => void;
  onNavigateChats?: () => void;
  onNavigateDiscover?: () => void;
  onNavigateMembership?: () => void;
}

export const WalletView: React.FC<WalletViewProps> = ({
  user,
  coinPacks,
  membershipPlans = [],
  membershipHeroPosterUrl = '',
  viewerTasks,
  claimedTaskIds,
  settings,
  paymentRequests,
  transactions,
  onOpenAuth,
  onClaimTask,
  onTopUp,
  onSubmitUpiPayment,
  onSubscribeMembership,
  onSignOut,
  onOpenSupport,
  onOpenChangePassword,
  onNavigateChats,
  onNavigateDiscover,
  onNavigateMembership,
}) => {
  const [loadingPackId, setLoadingPackId] = useState<string | null>(null);
  const [claimingTaskId, setClaimingTaskId] = useState<string | null>(null);
  const [openedTaskLinks, setOpenedTaskLinks] = useState<Record<string, boolean>>({});
  const [selectedUpiPack, setSelectedUpiPack] = useState<CoinPack | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [payerNote, setPayerNote] = useState('');
  const [submittingUtr, setSubmittingUtr] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const upiModeActive = Boolean(
    settings?.upiPaymentsEnabled &&
      (settings.upiId.trim().length > 0 || settings.scannerImageDataUrl)
  );

  const highestBonusPackId = coinPacks.reduce(
    (bestId, p) => {
      const currentBest = coinPacks.find((c) => c.id === bestId);
      if (!currentBest || p.bonusCoins > currentBest.bonusCoins) return p.id;
      return bestId;
    },
    coinPacks[0]?.id || ''
  );

  const estAudioMinutes = user
    ? Math.floor(user.coinBalance / Math.max(settings?.minAudioRate || 15, 10))
    : 0;
  const estVideoMinutes = user
    ? Math.floor(user.coinBalance / Math.max(settings?.minVideoRate || 35, 25))
    : 0;

  const handleBuyPack = async (pack: CoinPack) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    setNotice(null);
    setError(null);

    if (upiModeActive) {
      setSelectedUpiPack(pack);
      setUtrInput('');
      setPayerNote('');
      return;
    }

    setLoadingPackId(pack.id);
    try {
      await onTopUp(pack.id);
      setNotice(
        `Added ${(pack.coins + pack.bonusCoins).toLocaleString()} coins to your wallet (${pack.label}).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete top-up.');
    } finally {
      setLoadingPackId(null);
    }
  };

  const handleCopyUpi = () => {
    if (!settings?.upiId) return;
    navigator.clipboard?.writeText(settings.upiId).catch(() => {});
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleUpiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUpiPack) return;
    setSubmittingUtr(true);
    setError(null);
    setNotice(null);
    try {
      await onSubmitUpiPayment({
        packId: selectedUpiPack.id,
        utr: utrInput.trim(),
        note: payerNote.trim(),
      });
      setNotice(
        `UTR "${utrInput.trim()}" submitted for ${selectedUpiPack.label} (₹${selectedUpiPack.priceInr}). Coins will be credited once verified by Owner.`
      );
      setSelectedUpiPack(null);
      setUtrInput('');
      setPayerNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit payment reference.');
    } finally {
      setSubmittingUtr(false);
    }
  };

  const handleClaimTaskClick = async (task: ViewerTask) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    setNotice(null);
    setError(null);
    setClaimingTaskId(task.id);
    try {
      await onClaimTask(task.id);
      setNotice(`+${task.rewardCoins} limited coins credited for "${task.title}"!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to claim task reward.');
    } finally {
      setClaimingTaskId(null);
    }
  };

  const renderTaskIcon = (actionType: ViewerTask['actionType']) => {
    if (actionType === 'first_chat') return <MessageCircle className="h-4 w-4 text-[#FF2D55]" />;
    if (actionType === 'save_favorite') return <Heart className="h-4 w-4 text-[#FF2D55]" />;
    if (actionType === 'join_telegram') return <TelegramIcon className="h-5 w-5" />;
    if (actionType === 'daily_checkin') return <Sparkles className="h-4 w-4 text-amber-400" />;
    return <Gift className="h-4 w-4 text-emerald-400" />;
  };

  const claimedCount = viewerTasks.filter((t) => claimedTaskIds.includes(t.id)).length;
  const totalTaskCoins = viewerTasks.reduce((sum, t) => sum + t.rewardCoins, 0);

  return (
    <section className="mx-auto max-w-[1280px] px-5 sm:px-6 py-8 sm:py-10">
      {/* Apple Wallet Metallic Balance Card */}
      <motion.div
        data-keep-dark="true"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-[28px] border border-white/20 bg-gradient-to-br from-[#191528] via-[#13121C] to-[#27111F] p-6 sm:p-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_26px_55px_-22px_rgba(0,0,0,0.85)]"
      >
        <div
          aria-hidden="true"
          className="ios-liquid-sheen pointer-events-none absolute inset-y-0 left-0 w-36 bg-gradient-to-r from-transparent via-white/12 to-transparent"
        />
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#FF2D55]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-10 h-56 w-56 rounded-full bg-[#7C3AED]/20 blur-3xl" />

        <div className="relative z-10 flex flex-wrap items-start justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-white/75">
                <CreditCard className="h-4 w-4 text-[#FF2D55]" />
                <span>Milaap Coins Wallet</span>
              </div>
              {user?.membershipTier && user.membershipTier !== 'none' && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                  <Crown className="h-3 w-3 text-amber-300" />
                  <span>
                    {user.membershipTier} VIP · {user.membershipDiscountPercent ?? 0}% Call Savings
                  </span>
                </span>
              )}
            </div>
            <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-white tabular-nums tracking-[-0.03em]">
              {user ? `${user.coinBalance.toLocaleString()} Coins` : '0 Coins'}
            </h1>
            <p className="mt-2 text-sm text-white/75 max-w-xl">
              {user
                ? `${user.name} · ${user.phone ? `+91 ${user.phone.slice(-10)}` : user.email}${
                    user.isOwner ? ' · Platform Owner' : ''
                  }`
                : 'Sign in to claim your 50 free welcome coins and top up anytime.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <>
                {onOpenChangePassword && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={onOpenChangePassword}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/15 transition-colors"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>Reset Password</span>
                  </motion.button>
                )}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={onSignOut}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/15 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </motion.button>
              </>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={onOpenAuth}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#FF2D55] px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#FF2D55]/30 hover:bg-[#E11D48] transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Sign In to Recharge</span>
              </motion.button>
            )}
          </div>
        </div>

        <div className="relative z-10 mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-white/10 pt-5 text-xs">
          <div className="flex items-center gap-2.5 text-white/85">
            <Phone className="h-4 w-4 text-emerald-400 shrink-0" />
            <span className="tabular-nums">
              {user
                ? `Up to ~${estAudioMinutes} Audio minutes available`
                : 'Audio calls from 10 coins/min'}
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-white/85">
            <Video className="h-4 w-4 text-[#FF2D55] shrink-0" />
            <span className="tabular-nums">
              {user
                ? `Up to ~${estVideoMinutes} HD Video minutes available`
                : 'HD Video calls from 25 coins/min'}
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-white/85">
            <ShieldCheck className="h-4 w-4 text-sky-400 shrink-0" />
            <span>
              {upiModeActive
                ? 'UPI QR Checkout · Verified Credits'
                : 'Instant Per-Second Wallet Ledger'}
            </span>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/12 px-4 py-3 text-xs text-emerald-300"
          >
            {notice}
          </motion.div>
        )}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-5 rounded-2xl border border-rose-500/30 bg-rose-500/12 px-4 py-3 text-xs text-rose-300"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Selected UPI & QR Scanner Payment Drawer */}
      <AnimatePresence>
        {upiModeActive && selectedUpiPack && settings && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="ios-glass mt-7 rounded-[26px] border border-[#FF2D55]/40 p-6 sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF2D55]">
                  <QrCode className="h-4 w-4" />
                  <span>Step 1 &amp; 2 · Pay via UPI / QR Scanner</span>
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#F5F5F7]">
                  {selectedUpiPack.label} · ₹{selectedUpiPack.priceInr}
                </h2>
                <p className="mt-1 text-xs text-[#9A9AA4]">
                  Credits {(selectedUpiPack.coins + selectedUpiPack.bonusCoins).toLocaleString()} coins after Owner verification.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUpiPack(null)}
                aria-label="Close UPI checkout"
                className="rounded-xl p-2 text-[#9A9AA4] hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0D0C10]/60 p-5 text-center">
                <UpiQrCode
                  upiId={settings.upiId}
                  payeeName={settings.payeeName}
                  amountInr={selectedUpiPack.priceInr}
                  note={`${selectedUpiPack.label} Coins`}
                  scannerImageDataUrl={settings.scannerImageDataUrl}
                  size={190}
                />
                {settings.upiId && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <span className="font-mono text-xs text-[#F5F5F7]">{settings.upiId}</span>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={handleCopyUpi}
                      className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors"
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {copiedUpi ? (
                          <motion.span
                            key="check"
                            initial={{ scale: 0.5 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.5 }}
                          >
                            <Check className="h-3 w-3 text-emerald-400" />
                          </motion.span>
                        ) : (
                          <motion.span
                            key="copy"
                            initial={{ scale: 0.5 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.5 }}
                          >
                            <Copy className="h-3 w-3" />
                          </motion.span>
                        )}
                      </AnimatePresence>
                      <span>{copiedUpi ? 'Copied!' : 'Copy UPI'}</span>
                    </motion.button>
                  </div>
                )}
              </div>

              <form onSubmit={handleUpiSubmit} className="md:col-span-7 space-y-4">
                {settings.paymentNote && (
                  <p className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-xs text-[#E5E5EA] leading-relaxed">
                    {settings.paymentNote}
                  </p>
                )}

                <div>
                  <label
                    htmlFor="upi-utr"
                    className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                  >
                    UTR / UPI Transaction Reference ID
                  </label>
                  <input
                    id="upi-utr"
                    type="text"
                    required
                    minLength={6}
                    maxLength={60}
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value)}
                    placeholder="e.g. 432198765432"
                    className="w-full min-h-[44px] rounded-2xl border border-white/12 bg-black/25 px-4 py-2.5 font-mono text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="upi-note"
                    className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                  >
                    Sender Name / App Used (optional)
                  </label>
                  <input
                    id="upi-note"
                    type="text"
                    maxLength={160}
                    value={payerNote}
                    onChange={(e) => setPayerNote(e.target.value)}
                    placeholder="e.g. Paid via PhonePe / GPay"
                    className="w-full min-h-[44px] rounded-2xl border border-white/12 bg-black/25 px-4 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  disabled={submittingUtr}
                  className="w-full min-h-[46px] rounded-2xl bg-[#FF2D55] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#FF2D55]/25 hover:bg-[#E11D48] disabled:opacity-60 transition-colors"
                >
                  {submittingUtr
                    ? 'Submitting UTR...'
                    : `Submit ₹${selectedUpiPack.priceInr} Payment for Verification`}
                </motion.button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Limited Free Coin Tasks for Viewers */}
      {viewerTasks.length > 0 && (
        <div className="mt-9">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 mb-1">
                <Gift className="h-3.5 w-3.5" />
                <span>Limited Welcome Rewards · Earn Free Coins</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F5F5F7]">
                Starter Viewer Tasks
              </h2>
              <p className="mt-0.5 text-xs text-[#9A9AA4]">
                Complete quick tasks once to unlock up to {totalTaskCoins} limited starter coins.
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-[#E5E5EA] tabular-nums">
              {user ? `${claimedCount} / ${viewerTasks.length} Claimed` : `${viewerTasks.length} Tasks Available`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {viewerTasks.map((task, idx) => {
              const isClaimed = Boolean(user && claimedTaskIds.includes(task.id));
              const isClaiming = claimingTaskId === task.id;
              const hasLink = Boolean(task.actionUrl);
              const linkOpened = Boolean(openedTaskLinks[task.id]);

              return (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.04, 0.2), duration: 0.2 }}
                  whileHover={isClaimed ? undefined : { y: -2 }}
                  className={`ios-glass ios-glass-interactive flex flex-col justify-between gap-4 rounded-[22px] p-5 ${
                    isClaimed ? 'opacity-75' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/[0.06] border border-white/10">
                        {renderTaskIcon(task.actionType)}
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-[#F5F5F7]">{task.title}</h3>
                        <p className="mt-0.5 text-xs text-[#9A9AA4] leading-relaxed">
                          {task.description}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-bold text-emerald-400 tabular-nums whitespace-nowrap">
                      +{task.rewardCoins} Coins
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/[0.08] pt-3">
                    {!isClaimed && task.actionType === 'first_chat' && onNavigateChats && (
                      <button
                        type="button"
                        onClick={onNavigateChats}
                        className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-[#E5E5EA] hover:bg-white/10 transition-colors"
                      >
                        Go to Chats
                      </button>
                    )}

                    {!isClaimed && task.actionType === 'save_favorite' && onNavigateDiscover && (
                      <button
                        type="button"
                        onClick={onNavigateDiscover}
                        className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-[#E5E5EA] hover:bg-white/10 transition-colors"
                      >
                        Browse Creators
                      </button>
                    )}

                    {!isClaimed && hasLink && task.actionUrl && (
                      <a
                        href={task.actionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setOpenedTaskLinks((prev) => ({ ...prev, [task.id]: true }))
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3 py-1.5 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/25 transition-colors"
                      >
                        <span>{linkOpened ? 'Opened Link' : 'Open Link'}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}

                    {isClaimed ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                        <Check className="h-3.5 w-3.5" />
                        <span>Claimed</span>
                      </span>
                    ) : (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        disabled={isClaiming || (hasLink && !linkOpened)}
                        onClick={() => handleClaimTaskClick(task)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#FF2D55] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#E11D48] disabled:opacity-50 transition-colors whitespace-nowrap"
                      >
                        <Coins className="h-3.5 w-3.5" />
                        <span>
                          {!user
                            ? 'Sign In to Claim'
                            : isClaiming
                              ? 'Claiming...'
                              : hasLink && !linkOpened
                                ? 'Open Link First'
                                : `Claim +${task.rewardCoins} Coins`}
                        </span>
                      </motion.button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Coin Packs */}
      <div className="mt-9">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#F5F5F7]">
              Top-Up Coin Packs
            </h2>
            <p className="mt-0.5 text-xs text-[#9A9AA4]">
              {upiModeActive
                ? 'Pay directly via UPI / QR Scanner · Verified credits'
                : 'Instant coin top-up to talk without interruption'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {coinPacks.map((pack, idx) => {
            const totalCoins = pack.coins + pack.bonusCoins;
            const isLoading = loadingPackId === pack.id;
            const isBestValue = pack.id === highestBonusPackId && pack.bonusCoins > 0;

            return (
              <motion.div
                key={pack.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.04, 0.2), duration: 0.22 }}
                whileHover={{ y: -4, scale: 1.015 }}
                className={`ios-glass ios-glass-interactive flex flex-col justify-between rounded-[24px] p-5 ${
                  isBestValue ? 'ring-1 ring-[#FF2D55]/45' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-[#9A9AA4]">{pack.label}</p>
                    {isBestValue && (
                      <span className="text-[11px] font-semibold text-[#FF2D55]">
                        Best Value
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-baseline gap-1.5">
                    <Coins className="h-5 w-5 text-[#FF2D55] self-center" />
                    <p className="font-mono text-2xl font-bold text-[#F5F5F7] tabular-nums">
                      {totalCoins.toLocaleString()}
                    </p>
                    <span className="text-xs font-medium text-[#9A9AA4]">Coins</span>
                  </div>

                  {pack.bonusCoins > 0 ? (
                    <p className="mt-1.5 text-xs font-medium text-emerald-400 tabular-nums">
                      {pack.coins.toLocaleString()} base + {pack.bonusCoins.toLocaleString()} bonus
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#9A9AA4]">Standard starter pack</p>
                  )}

                  <p className="mt-3 text-xs text-[#9A9AA4] leading-relaxed">{pack.subtitle}</p>
                </div>

                <div className="mt-6 border-t border-white/10 pt-4 flex items-center justify-between gap-3">
                  <span className="font-mono text-lg font-bold text-[#F5F5F7] tabular-nums">
                    ₹{pack.priceInr}
                  </span>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    disabled={isLoading}
                    onClick={() => handleBuyPack(pack)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl bg-[#FF2D55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60 transition-colors whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>
                      {isLoading ? 'Adding...' : upiModeActive ? 'Pay ₹' + pack.priceInr : 'Get Coins'}
                    </span>
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Dedicated VIP Membership Shortcut Card */}
      {membershipPlans.length > 0 && onNavigateMembership && (
        <div className="mt-9 ios-glass ios-glass-interactive flex flex-wrap items-center justify-between gap-4 rounded-[24px] p-5 sm:p-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#F5F5F7]">
                Milaap Privé VIP Membership
              </h2>
              <p className="text-xs text-[#9A9AA4]">
                Save up to 30% on live calls &amp; get monthly coin drops in the dedicated Membership section.
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onNavigateMembership}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#FF2D55] to-amber-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-[#FF2D55]/25 hover:opacity-95 whitespace-nowrap"
          >
            <Crown className="h-3.5 w-3.5" />
            <span>Open VIP Membership</span>
          </motion.button>
        </div>
      )}

      {/* UPI Submissions */}
      {user && paymentRequests.length > 0 && (
        <div className="mt-10">
          <h2 className="font-display text-xl font-bold text-[#F5F5F7] mb-4">
            UPI Payment Requests
          </h2>
          <div className="ios-glass overflow-x-auto rounded-[24px]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[#9A9AA4]">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Date</th>
                  <th className="px-4 py-3.5 font-medium">Pack</th>
                  <th className="px-4 py-3.5 font-medium">UTR / Ref ID</th>
                  <th className="px-4 py-3.5 font-medium text-right">Amount</th>
                  <th className="px-4 py-3.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {paymentRequests.map((pr) => (
                  <tr key={pr.id}>
                    <td className="px-4 py-3 text-[#9A9AA4] whitespace-nowrap tabular-nums">
                      {new Date(pr.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-[#F5F5F7]">
                      {pr.packLabel} ({(pr.coins + pr.bonusCoins).toLocaleString()} coins)
                    </td>
                    <td className="px-4 py-3 font-mono text-[#E5E5EA]">{pr.utr}</td>
                    <td className="px-4 py-3 font-mono text-right text-[#F5F5F7] tabular-nums">
                      ₹{pr.amountInr}
                    </td>
                    <td className="px-4 py-3 capitalize">
                      <span
                        className={
                          pr.status === 'approved'
                            ? 'text-emerald-400 font-semibold'
                            : pr.status === 'rejected'
                              ? 'text-rose-300 font-semibold'
                              : 'text-amber-300 font-semibold'
                        }
                      >
                        {pr.status === 'pending' ? 'Pending Review' : pr.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Transaction Ledger */}
      <div className="mt-10">
        <h2 className="font-display text-xl font-bold text-[#F5F5F7] mb-4">
          Recent Activity &amp; Ledger
        </h2>

        {!user ? (
          <div className="ios-glass rounded-[24px] p-8 text-center">
            <p className="text-sm text-[#9A9AA4] mb-4">
              Sign in to view your coin recharges, call minutes billed, and welcome bonus history.
            </p>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={onOpenAuth}
              className="rounded-2xl bg-[#FF2D55] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#E11D48] transition-colors"
            >
              Sign In
            </motion.button>
          </div>
        ) : transactions.length === 0 ? (
          <div className="ios-glass rounded-[24px] p-8 text-center text-sm text-[#9A9AA4]">
            No transactions yet. Top up a coin pack above to start calling!
          </div>
        ) : (
          <div className="ios-glass overflow-x-auto rounded-[24px]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[#9A9AA4]">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Activity</th>
                  <th className="px-4 py-3.5 font-medium">Reference</th>
                  <th className="px-4 py-3.5 font-medium">Date</th>
                  <th className="px-4 py-3.5 font-medium text-right">Coins</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {transactions.map((tx) => {
                  const isCredit = tx.amountCoins >= 0;
                  return (
                    <tr key={tx.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5 text-[#F5F5F7]">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                              isCredit
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-rose-500/15 text-rose-300'
                            }`}
                          >
                            {isCredit ? (
                              <ArrowDownLeft className="h-3.5 w-3.5" />
                            ) : (
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <span>{tx.description}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[#9A9AA4] whitespace-nowrap">
                        {tx.referenceId}
                      </td>
                      <td className="px-4 py-3.5 text-[#9A9AA4] whitespace-nowrap tabular-nums">
                        {new Date(tx.createdAt).toLocaleString()}
                      </td>
                      <td
                        className={`px-4 py-3.5 font-mono font-semibold text-right whitespace-nowrap tabular-nums ${
                          isCredit ? 'text-emerald-400' : 'text-rose-300'
                        }`}
                      >
                        {isCredit ? `+${tx.amountCoins}` : tx.amountCoins}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {/* Coin & UPI Telegram Support Strip */}
      <div className="ios-glass mt-10 flex flex-wrap items-center justify-between gap-4 rounded-[24px] p-5">
        <div className="flex items-center gap-3.5">
          <TelegramIcon className="h-10 w-10 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-[#F5F5F7]">
              Payment ya Coin Credit me Help Chahiye?
            </p>
            <p className="text-xs text-[#9A9AA4]">
              Direct Telegram support par chat karein · @{TELEGRAM_SUPPORT_HANDLE}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onOpenSupport && (
            <button
              type="button"
              onClick={onOpenSupport}
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors"
            >
              Send UTR / Message
            </button>
          )}
          <a
            href={TELEGRAM_SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0088CC] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0077B5] transition-colors whitespace-nowrap"
          >
            <span>Open Telegram</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
};

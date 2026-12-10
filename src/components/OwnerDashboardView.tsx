import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Clock,
  Coins,
  Crown,
  Download,
  KeyRound,
  ListChecks,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Shield,
  Sliders,
  Smartphone,
  Trash2,
  Upload,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import {
  CoinPack,
  HostVerificationStatus,
  MembershipTierId,
  OwnerHostRecord,
  OwnerOverview,
  PublicUser,
  ViewerTask,
  ViewerTaskActionType,
} from '../types';
import { compressImageFileToDataUrl } from '../utils/imageUpload';
import { UpiQrCode } from './UpiQrCode';
import { VerifiedBadge } from './VerifiedBadge';

interface OwnerDashboardViewProps {
  authToken: string | null;
  currentUser: PublicUser | null;
  onClose: () => void;
  onHostsChanged: () => void;
}

type OwnerSubTab =
  | 'payments'
  | 'tasks'
  | 'hosts'
  | 'rates'
  | 'payouts'
  | 'reports'
  | 'ledger'
  | 'security';

const TASK_ACTION_LABELS: Record<ViewerTaskActionType, string> = {
  daily_checkin: 'Instant Check-In',
  first_chat: 'Say Hi in Chat (Verified)',
  save_favorite: 'Bookmark Favorite Creator',
  join_telegram: 'Open Telegram / Link',
  custom: 'Custom Bonus / Link',
};

export const OwnerDashboardView: React.FC<OwnerDashboardViewProps> = ({
  authToken,
  currentUser,
  onClose,
  onHostsChanged,
}) => {
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [viaEnv, setViaEnv] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [ownerAccountExists, setOwnerAccountExists] = useState<boolean | null>(null);
  const [ownerBound, setOwnerBound] = useState(false);
  const [ownerPhoneMasked, setOwnerPhoneMasked] = useState<string | null>(null);
  const [ownerEmail, setOwnerEmail] = useState<string>('');
  const [loginMethod, setLoginMethod] = useState<'phone_otp' | 'account' | 'pin'>('phone_otp');

  const [ownerPhoneInput, setOwnerPhoneInput] = useState('');
  const [ownerOtpCode, setOwnerOtpCode] = useState('');
  const [ownerOtpSent, setOwnerOtpSent] = useState(false);
  const [ownerRelayOtp, setOwnerRelayOtp] = useState<string | null>(null);
  const [ownerOtpCountdown, setOwnerOtpCountdown] = useState(0);
  const [ownerSendingOtp, setOwnerSendingOtp] = useState(false);

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [overview, setOverview] = useState<OwnerOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [subTab, setSubTab] = useState<OwnerSubTab>('payments');
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Security PIN form
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSaving, setPinSaving] = useState(false);

  // Owner Account Password form
  const [ownerAcctPassword, setOwnerAcctPassword] = useState('');
  const [ownerAcctConfirm, setOwnerAcctConfirm] = useState('');
  const [ownerAcctError, setOwnerAcctError] = useState<string | null>(null);
  const [ownerAcctSaving, setOwnerAcctSaving] = useState(false);

  // Payment & UPI Scanner state
  const [upiPaymentsEnabled, setUpiPaymentsEnabled] = useState(false);
  const [upiId, setUpiId] = useState('');
  const [payeeName, setPayeeName] = useState('Milaap Official');
  const [paymentNote, setPaymentNote] = useState('');
  const [scannerImageDataUrl, setScannerImageDataUrl] = useState<string | null>(null);
  const [savingPaymentSettings, setSavingPaymentSettings] = useState(false);

  // Rate & Platform setup state
  const [hostSharePercent, setHostSharePercent] = useState(75);
  const [coinToInrPayoutRate, setCoinToInrPayoutRate] = useState(0.6);
  const [minPayoutCoins, setMinPayoutCoins] = useState(100);
  const [minAudioRate, setMinAudioRate] = useState(5);
  const [maxAudioRate, setMaxAudioRate] = useState(250);
  const [minVideoRate, setMinVideoRate] = useState(10);
  const [maxVideoRate, setMaxVideoRate] = useState(500);
  const [requireVerificationToGoOnline, setRequireVerificationToGoOnline] = useState(false);
  const [savingRateSettings, setSavingRateSettings] = useState(false);

  // Coin packs editor state
  const [editingPacks, setEditingPacks] = useState<Record<string, CoinPack>>({});
  const [newPackLabel, setNewPackLabel] = useState('');
  const [newPackCoins, setNewPackCoins] = useState(250);
  const [newPackBonus, setNewPackBonus] = useState(25);
  const [newPackPrice, setNewPackPrice] = useState(149);
  const [newPackSubtitle, setNewPackSubtitle] = useState('');

  // Viewer Coin Adjustment & Tasks Manager state
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'viewer' | 'host'>('all');
  const [coinDeltaInput, setCoinDeltaInput] = useState<Record<string, number>>({});
  const [coinReasonInput, setCoinReasonInput] = useState<Record<string, string>>({});
  const [adjustingUserId, setAdjustingUserId] = useState<string | null>(null);
  const [resetPasswordTargetId, setResetPasswordTargetId] = useState<string | null>(null);
  const [resetPasswordInput, setResetPasswordInput] = useState<Record<string, string>>({});
  const [resettingUserId, setResettingUserId] = useState<string | null>(null);

  const [editingTasks, setEditingTasks] = useState<Record<string, ViewerTask>>({});
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskRewardCoins, setNewTaskRewardCoins] = useState(15);
  const [newTaskActionType, setNewTaskActionType] = useState<ViewerTaskActionType>('daily_checkin');
  const [newTaskActionUrl, setNewTaskActionUrl] = useState('');
  const [savingTaskId, setSavingTaskId] = useState<string | null>(null);

  // Host verification & per-host rate editor state
  const [hostFilter, setHostFilter] = useState<'all' | 'verifying' | 'verified' | 'unverified'>(
    'all'
  );
  const [inspectHostId, setInspectHostId] = useState<string | null>(null);
  const [verifyRemarkMap, setVerifyRemarkMap] = useState<Record<string, string>>({});
  const [hostRateEdits, setHostRateEdits] = useState<
    Record<string, { audio: number; video: number; supportsVideo: boolean }>
  >({});

  useEffect(() => {
    if (ownerOtpCountdown <= 0) return;
    const t = setTimeout(() => setOwnerOtpCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [ownerOtpCountdown]);

  useEffect(() => {
    fetch('/api/owner/status')
      .then((r) => r.json())
      .then((d) => {
        setConfigured(Boolean(d.configured));
        setViaEnv(Boolean(d.viaEnv));
        setHasPin(Boolean(d.hasPin));
        const acctExists = Boolean(d.ownerAccountExists);
        const bound = Boolean(d.ownerBound);
        setOwnerAccountExists(acctExists);
        setOwnerBound(bound);
        setOwnerPhoneMasked(d.ownerPhoneMasked ? String(d.ownerPhoneMasked) : null);
        if (d.ownerPhoneMasked) {
          setLoginMethod('phone_otp');
        } else if (acctExists) {
          setLoginMethod('account');
        } else {
          setLoginMethod('pin');
        }
        if (d.ownerEmail) {
          setOwnerEmail(String(d.ownerEmail));
          setEmailInput(String(d.ownerEmail));
        }
      })
      .catch(() => setConfigured(true));
  }, []);

  // Auto-open Owner Dashboard if already signed in as the verified Owner user
  useEffect(() => {
    const matchesOwner =
      Boolean(currentUser?.isOwner) ||
      Boolean(
        currentUser &&
          ownerEmail &&
          currentUser.email.toLowerCase() === ownerEmail.toLowerCase()
      );
    if (!ownerToken && authToken && currentUser && matchesOwner) {
      fetch('/api/owner/session-from-user', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.token) {
            setOwnerToken(data.token);
          }
        })
        .catch(() => {});
    }
  }, [authToken, currentUser, ownerEmail, ownerToken]);

  const syncOverviewIntoForms = useCallback((data: OwnerOverview) => {
    setOverview(data);
    const s = data.settings;
    setUpiPaymentsEnabled(s.upiPaymentsEnabled);
    setUpiId(s.upiId);
    setPayeeName(s.payeeName);
    setPaymentNote(s.paymentNote);
    setScannerImageDataUrl(s.scannerImageDataUrl);
    setHostSharePercent(s.hostSharePercent);
    setCoinToInrPayoutRate(s.coinToInrPayoutRate);
    setMinPayoutCoins(s.minPayoutCoins);
    setMinAudioRate(s.minAudioRate);
    setMaxAudioRate(s.maxAudioRate);
    setMinVideoRate(s.minVideoRate);
    setMaxVideoRate(s.maxVideoRate);
    setRequireVerificationToGoOnline(s.requireVerificationToGoOnline);

    const packMap: Record<string, CoinPack> = {};
    for (const p of data.coinPacks) {
      packMap[p.id] = { ...p };
    }
    setEditingPacks(packMap);

    const taskMap: Record<string, ViewerTask> = {};
    for (const t of data.viewerTasks || []) {
      taskMap[t.id] = { ...t };
    }
    setEditingTasks(taskMap);

    const rateMap: Record<string, { audio: number; video: number; supportsVideo: boolean }> = {};
    const remarkMap: Record<string, string> = {};
    for (const h of data.hosts) {
      rateMap[h.id] = {
        audio: h.audioRatePerMin,
        video: h.videoRatePerMin,
        supportsVideo: h.supportsVideo,
      };
      remarkMap[h.id] = h.ownerVerificationRemark || '';
    }
    setHostRateEdits(rateMap);
    setVerifyRemarkMap((prev) => ({ ...remarkMap, ...prev }));
  }, []);

  const loadOverview = useCallback(
    async (token: string) => {
      setLoadingOverview(true);
      try {
        const res = await fetch('/api/owner/overview', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          setOwnerToken(null);
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as OwnerOverview;
          syncOverviewIntoForms(data);
        }
      } finally {
        setLoadingOverview(false);
      }
    },
    [syncOverviewIntoForms]
  );

  useEffect(() => {
    if (ownerToken) {
      loadOverview(ownerToken);
    }
  }, [ownerToken, loadOverview]);

  const handleSendOwnerOtp = async () => {
    setAuthError(null);
    setOwnerSendingOtp(true);
    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: ownerPhoneInput, purpose: 'owner' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Unable to send Owner OTP.');
        return;
      }
      setOwnerOtpSent(true);
      setOwnerOtpCountdown(15);
      setOwnerRelayOtp(data.relayOtp ? String(data.relayOtp) : null);
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setOwnerSendingOtp(false);
    }
  };

  const handleOwnerPhoneLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/owner/login-phone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: ownerPhoneInput, otp: ownerOtpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Owner mobile verification failed.');
        return;
      }
      setOwnerOtpCode('');
      setOwnerRelayOtp(null);
      setOwnerToken(data.token);
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAccountLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/owner/login-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput, password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Owner sign in failed.');
        return;
      }
      setPasswordInput('');
      setOwnerToken(data.token);
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = configured ? '/api/owner/login' : '/api/owner/claim';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setPasscode('');
      setConfigured(true);
      setHasPin(true);
      setOwnerToken(data.token);
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSavePaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerToken) return;
    setSavingPaymentSettings(true);
    setActionNotice(null);
    setActionError(null);
    try {
      const res = await fetch('/api/owner/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          upiPaymentsEnabled,
          upiId,
          payeeName,
          paymentNote,
          scannerImageDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Failed to save UPI & Scanner settings.');
        return;
      }
      syncOverviewIntoForms(data as OwnerOverview);
      onHostsChanged();
      setActionNotice('UPI & Scanner payment settings saved and synced live.');
    } catch {
      setActionError('Unable to reach server.');
    } finally {
      setSavingPaymentSettings(false);
    }
  };

  const handleScannerFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setActionError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 720, 0.85);
      setScannerImageDataUrl(dataUrl);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to load scanner QR image.');
    }
  };

  const handlePaymentRequestAction = async (
    requestId: string,
    status: 'approved' | 'rejected'
  ) => {
    if (!ownerToken) return;
    setActionNotice(null);
    setActionError(null);
    const res = await fetch(`/api/owner/payment-requests/${encodeURIComponent(requestId)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (res.ok) {
      syncOverviewIntoForms(data as OwnerOverview);
      setActionNotice(
        status === 'approved'
          ? 'Payment verified and coins credited to the viewer wallet.'
          : 'Payment request marked as rejected.'
      );
    } else {
      setActionError(data.error || 'Unable to update payment request.');
    }
  };

  const handleAdjustUserCoins = async (userId: string, deltaCoins: number, userName: string) => {
    if (!ownerToken || !deltaCoins) return;
    setAdjustingUserId(userId);
    setActionNotice(null);
    setActionError(null);
    try {
      const res = await fetch(`/api/owner/users/${encodeURIComponent(userId)}/coins`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          deltaCoins,
          reason: coinReasonInput[userId] || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Unable to adjust coins.');
        return;
      }
      syncOverviewIntoForms(data as OwnerOverview);
      setCoinReasonInput((prev) => ({ ...prev, [userId]: '' }));
      setActionNotice(
        `${deltaCoins > 0 ? '+' : ''}${deltaCoins} coins updated for ${userName}.`
      );
    } catch {
      setActionError('Unable to reach server.');
    } finally {
      setAdjustingUserId(null);
    }
  };

  const handleMakeUserOwner = async (userId: string, userName: string) => {
    if (!ownerToken) return;
    setAdjustingUserId(userId);
    setActionNotice(null);
    setActionError(null);
    try {
      const res = await fetch(`/api/owner/users/${encodeURIComponent(userId)}/make-owner`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Unable to assign Owner role.');
        return;
      }
      syncOverviewIntoForms(data as OwnerOverview);
      setOwnerBound(true);
      setActionNotice(`${userName} is now set as the Platform Owner.`);
    } catch {
      setActionError('Unable to reach server.');
    } finally {
      setAdjustingUserId(null);
    }
  };

  const handleGrantUserMembership = async (
    userId: string,
    tierId: MembershipTierId,
    userName: string
  ) => {
    if (!ownerToken) return;
    setAdjustingUserId(userId);
    setActionNotice(null);
    setActionError(null);
    try {
      const res = await fetch(`/api/owner/users/${encodeURIComponent(userId)}/membership`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({ tierId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Unable to update VIP Membership.');
        return;
      }
      syncOverviewIntoForms(data as OwnerOverview);
      setActionNotice(
        tierId === 'none'
          ? `Membership removed for ${userName}.`
          : `${tierId.toUpperCase()} VIP Membership granted to ${userName} (+monthly coins).`
      );
    } catch {
      setActionError('Unable to reach server.');
    } finally {
      setAdjustingUserId(null);
    }
  };

  const handleOwnerResetUserPassword = async (
    userId: string,
    userName: string,
    customPw?: string
  ) => {
    if (!ownerToken) return;
    const nextPassword = (customPw ?? resetPasswordInput[userId] ?? '').trim();
    if (nextPassword.length < 6 || nextPassword.length > 100) {
      setActionError('New password must be between 6 and 100 characters.');
      return;
    }
    setResettingUserId(userId);
    setActionNotice(null);
    setActionError(null);
    try {
      const res = await fetch(`/api/owner/users/${encodeURIComponent(userId)}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({ newPassword: nextPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Unable to reset user password.');
        return;
      }
      syncOverviewIntoForms(data as OwnerOverview);
      setResetPasswordInput((prev) => ({ ...prev, [userId]: '' }));
      setResetPasswordTargetId(null);
      setActionNotice(`Password updated for ${userName}. Share the new password securely with the user.`);
    } catch {
      setActionError('Unable to reach server.');
    } finally {
      setResettingUserId(null);
    }
  };

  const handleDismissPasswordRequest = async (reqId: string) => {
    if (!ownerToken) return;
    setActionNotice(null);
    setActionError(null);
    const res = await fetch(
      `/api/owner/password-reset-requests/${encodeURIComponent(reqId)}/dismiss`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${ownerToken}` },
      }
    );
    const data = await res.json();
    if (res.ok) {
      syncOverviewIntoForms(data as OwnerOverview);
      setActionNotice('Password reset request dismissed.');
    } else {
      setActionError(data.error || 'Unable to dismiss request.');
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerToken) return;
    setSavingTaskId('new');
    setActionNotice(null);
    setActionError(null);
    try {
      const res = await fetch('/api/owner/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          title: newTaskTitle,
          description: newTaskDescription,
          rewardCoins: Number(newTaskRewardCoins),
          actionType: newTaskActionType,
          actionUrl: newTaskActionUrl.trim() || undefined,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Failed to add starter task.');
        return;
      }
      syncOverviewIntoForms(data as OwnerOverview);
      onHostsChanged();
      setNewTaskTitle('');
      setNewTaskDescription('');
      setNewTaskActionUrl('');
      setNewTaskRewardCoins(15);
      setActionNotice('New starter task published to Viewer Wallet.');
    } catch {
      setActionError('Unable to reach server.');
    } finally {
      setSavingTaskId(null);
    }
  };

  const handleSaveTask = async (task: ViewerTask) => {
    if (!ownerToken) return;
    setSavingTaskId(task.id);
    setActionNotice(null);
    setActionError(null);
    try {
      const res = await fetch('/api/owner/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify(task),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Failed to save task.');
        return;
      }
      syncOverviewIntoForms(data as OwnerOverview);
      onHostsChanged();
      setActionNotice(`Task "${task.title}" updated live.`);
    } catch {
      setActionError('Unable to reach server.');
    } finally {
      setSavingTaskId(null);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!ownerToken) return;
    setSavingTaskId(taskId);
    setActionNotice(null);
    setActionError(null);
    try {
      const res = await fetch(`/api/owner/tasks/${encodeURIComponent(taskId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Failed to delete task.');
        return;
      }
      syncOverviewIntoForms(data as OwnerOverview);
      onHostsChanged();
      setActionNotice('Starter task removed.');
    } catch {
      setActionError('Unable to reach server.');
    } finally {
      setSavingTaskId(null);
    }
  };

  const handleSaveRateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerToken) return;
    setSavingRateSettings(true);
    setActionNotice(null);
    setActionError(null);
    try {
      const res = await fetch('/api/owner/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          hostSharePercent: Number(hostSharePercent),
          coinToInrPayoutRate: Number(coinToInrPayoutRate),
          minPayoutCoins: Number(minPayoutCoins),
          minAudioRate: Number(minAudioRate),
          maxAudioRate: Number(maxAudioRate),
          minVideoRate: Number(minVideoRate),
          maxVideoRate: Number(maxVideoRate),
          requireVerificationToGoOnline,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Failed to save rate settings.');
        return;
      }
      syncOverviewIntoForms(data as OwnerOverview);
      onHostsChanged();
      setActionNotice('Platform revenue split, rate bounds, and verification rules updated.');
    } catch {
      setActionError('Unable to reach server.');
    } finally {
      setSavingRateSettings(false);
    }
  };

  const handleSaveCoinPack = async (pack: CoinPack) => {
    if (!ownerToken) return;
    setActionNotice(null);
    setActionError(null);
    const res = await fetch('/api/owner/coin-packs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify(pack),
    });
    const data = await res.json();
    if (res.ok) {
      syncOverviewIntoForms(data as OwnerOverview);
      onHostsChanged();
      setActionNotice(`Coin pack "${pack.label}" saved.`);
    } else {
      setActionError(data.error || 'Failed to update coin pack.');
    }
  };

  const handleAddCoinPack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerToken) return;
    setActionNotice(null);
    setActionError(null);
    const res = await fetch('/api/owner/coin-packs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        label: newPackLabel,
        coins: Number(newPackCoins),
        bonusCoins: Number(newPackBonus),
        priceInr: Number(newPackPrice),
        subtitle: newPackSubtitle,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      syncOverviewIntoForms(data as OwnerOverview);
      onHostsChanged();
      setNewPackLabel('');
      setNewPackSubtitle('');
      setActionNotice('New coin pack added to Wallet.');
    } else {
      setActionError(data.error || 'Failed to add coin pack.');
    }
  };

  const handleDeleteCoinPack = async (packId: string) => {
    if (!ownerToken) return;
    setActionNotice(null);
    setActionError(null);
    const res = await fetch(`/api/owner/coin-packs/${encodeURIComponent(packId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const data = await res.json();
    if (res.ok) {
      syncOverviewIntoForms(data as OwnerOverview);
      onHostsChanged();
      setActionNotice('Coin pack removed.');
    } else {
      setActionError(data.error || 'Unable to remove coin pack.');
    }
  };

  const handleVerifyHost = async (hostId: string, verificationStatus: HostVerificationStatus) => {
    if (!ownerToken) return;
    setActionNotice(null);
    setActionError(null);
    const res = await fetch(`/api/owner/hosts/${encodeURIComponent(hostId)}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        verificationStatus,
        ownerVerificationRemark: verifyRemarkMap[hostId] || '',
      }),
    });
    const data = await res.json();
    if (res.ok) {
      syncOverviewIntoForms(data as OwnerOverview);
      onHostsChanged();
      setActionNotice(`Host verification status updated to "${verificationStatus}".`);
    } else {
      setActionError(data.error || 'Failed to update host verification.');
    }
  };

  const handleUpdateHostRates = async (hostId: string) => {
    if (!ownerToken) return;
    const edit = hostRateEdits[hostId];
    if (!edit) return;
    setActionNotice(null);
    setActionError(null);
    const res = await fetch(`/api/owner/hosts/${encodeURIComponent(hostId)}/rates`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        audioRatePerMin: Number(edit.audio),
        videoRatePerMin: Number(edit.video),
        supportsVideo: edit.supportsVideo,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      syncOverviewIntoForms(data as OwnerOverview);
      onHostsChanged();
      setActionNotice('Host per-minute rates updated live.');
    } else {
      setActionError(data.error || 'Failed to update host rates.');
    }
  };

  const handlePayoutAction = async (payoutId: string, status: 'paid' | 'rejected') => {
    if (!ownerToken) return;
    setActionNotice(null);
    setActionError(null);
    const res = await fetch(`/api/owner/payouts/${encodeURIComponent(payoutId)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (res.ok) {
      syncOverviewIntoForms(data as OwnerOverview);
      setActionNotice(
        status === 'paid'
          ? 'Payout marked as paid.'
          : 'Payout rejected and coins refunded to the host wallet.'
      );
    } else {
      setActionError(data.error || 'Failed to update payout.');
    }
  };

  const handleForceOffline = async (hostId: string) => {
    if (!ownerToken) return;
    const res = await fetch(`/api/owner/hosts/${encodeURIComponent(hostId)}/offline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as OwnerOverview;
      syncOverviewIntoForms(data);
      onHostsChanged();
      setActionNotice('Host set to offline.');
    }
  };

  const handleRemoveHost = async (hostId: string) => {
    if (!ownerToken) return;
    const res = await fetch(`/api/owner/hosts/${encodeURIComponent(hostId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as OwnerOverview;
      syncOverviewIntoForms(data);
      onHostsChanged();
      setActionNotice('Host profile removed from directory.');
    }
  };

  const handleResolveReport = async (reportId: string) => {
    if (!ownerToken) return;
    const res = await fetch(`/api/owner/reports/${encodeURIComponent(reportId)}/resolve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as OwnerOverview;
      syncOverviewIntoForms(data);
      setActionNotice('Report marked as resolved.');
    }
  };

  const handleChangePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerToken) return;
    setPinError(null);
    setActionNotice(null);

    if (newPin.trim().length < 6) {
      setPinError('New PIN/passcode must be at least 6 characters.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('New PIN and confirmation do not match.');
      return;
    }

    setPinSaving(true);
    try {
      const res = await fetch('/api/owner/change-passcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          newPasscode: newPin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPinError(data.error || 'Unable to update Owner PIN.');
        return;
      }
      if (data.token) {
        setOwnerToken(data.token);
      }
      setHasPin(true);
      setNewPin('');
      setConfirmPin('');
      setActionNotice('Owner PIN updated successfully. You can now use this PIN anytime.');
    } catch {
      setPinError('Unable to reach server.');
    } finally {
      setPinSaving(false);
    }
  };

  const handleSetupOwnerAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerToken) return;
    setOwnerAcctError(null);
    setActionNotice(null);

    if (ownerAcctPassword.length < 6 || ownerAcctPassword.length > 100) {
      setOwnerAcctError('Password must be between 6 and 100 characters.');
      return;
    }
    if (ownerAcctPassword !== ownerAcctConfirm) {
      setOwnerAcctError('New password and confirmation do not match.');
      return;
    }

    setOwnerAcctSaving(true);
    try {
      const res = await fetch('/api/owner/setup-owner-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          password: ownerAcctPassword,
          name: 'Anjali Kushwah',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOwnerAcctError(data.error || 'Unable to save Owner account password.');
        return;
      }
      setOwnerAccountExists(true);
      setOwnerAcctPassword('');
      setOwnerAcctConfirm('');
      setActionNotice(
        `Owner account password saved for ${ownerEmail || 'Owner email'}. You can now sign in with Email & Password too.`
      );
      await loadOverview(ownerToken);
    } catch {
      setOwnerAcctError('Unable to reach server.');
    } finally {
      setOwnerAcctSaving(false);
    }
  };

  if (!ownerToken) {
    return (
      <section className="mx-auto max-w-[1280px] px-5 sm:px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="relative mx-auto max-w-md overflow-hidden rounded-[28px] ios-glass p-7 shadow-2xl"
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px]">
            <div className="ios-liquid-sheen absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
          </div>

          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="inline-flex items-center gap-2 text-xs text-[#FF2D55] font-semibold">
                <Shield className="h-4 w-4" />
                <span>Owner Console</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Owner Console"
                className="rounded-xl p-1.5 text-[#9A9AA4] hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h1 className="font-display text-2xl font-semibold text-[#F5F5F7]">Owner Sign In</h1>
            <p className="mt-1.5 text-xs text-[#9A9AA4] leading-relaxed">
              Sign in with your Owner Mobile + OTP{ownerPhoneMasked ? ` (${ownerPhoneMasked})` : ''}, Owner PIN, or Owner Email to manage downloads, online users, tasks, VIP memberships, and UPI payments.
            </p>

            {!ownerBound && (
              <div className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-[11px] text-amber-100 leading-relaxed">
                <strong>New Owner Account Setup:</strong> Close this card and click <strong>Sign In &rarr; Create Account</strong> with your mobile number + OTP — the first account created automatically becomes your new Platform Owner!
              </div>
            )}

            <div className="mt-5 grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-black/25 p-1">
              {(
                [
                  { id: 'phone_otp', label: 'Mobile OTP' },
                  { id: 'pin', label: 'Owner PIN' },
                  { id: 'account', label: 'Email Login' },
                ] as const
              ).map((tab) => {
                const active = loginMethod === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setLoginMethod(tab.id);
                      setAuthError(null);
                    }}
                    className={`relative rounded-xl py-2 text-[11px] font-semibold transition-colors ${
                      active ? 'text-white' : 'text-[#9A9AA4] hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="owner-login-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-[#FF2D55]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {loginMethod === 'phone_otp' ? (
              <form onSubmit={handleOwnerPhoneLogin} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="owner-phone"
                    className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                  >
                    Owner Mobile Number (+91)
                  </label>
                  <div className="flex gap-2">
                    <div className="flex items-center rounded-xl border border-white/12 bg-black/25 px-3 text-xs font-mono text-[#E5E5EA]">
                      +91
                    </div>
                    <input
                      id="owner-phone"
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={14}
                      value={ownerPhoneInput}
                      onChange={(e) => setOwnerPhoneInput(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="flex-1 rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 font-mono text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={ownerSendingOtp || ownerOtpCountdown > 0}
                      onClick={handleSendOwnerOtp}
                      className="shrink-0 rounded-xl border border-[#FF2D55]/40 bg-[#FF2D55]/15 px-3 py-2 text-xs font-semibold text-[#FF2D55] hover:bg-[#FF2D55]/25 disabled:opacity-50 transition-colors whitespace-nowrap"
                    >
                      {ownerSendingOtp
                        ? 'Sending...'
                        : ownerOtpCountdown > 0
                          ? `Resend (${ownerOtpCountdown}s)`
                          : ownerOtpSent
                            ? 'Resend OTP'
                            : 'Send OTP'}
                    </button>
                  </div>
                </div>

                {ownerRelayOtp && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3.5 py-2 text-xs text-emerald-200 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5">
                      <Smartphone className="h-3.5 w-3.5 text-emerald-300" />
                      Instant Owner OTP:
                    </span>
                    <span className="font-mono text-sm font-bold tracking-[0.2em] text-white">
                      {ownerRelayOtp}
                    </span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="owner-otp"
                    className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                  >
                    6-Digit OTP
                  </label>
                  <input
                    id="owner-otp"
                    type="text"
                    inputMode="numeric"
                    required
                    minLength={6}
                    maxLength={6}
                    value={ownerOtpCode}
                    onChange={(e) => setOwnerOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit OTP"
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 font-mono text-sm tracking-[0.2em] text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                {authError && (
                  <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {authError}
                  </p>
                )}

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-2xl bg-[#FF2D55] px-4 py-3 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60 transition-colors shadow-lg shadow-[#FF2D55]/25"
                >
                  {authLoading ? 'Verifying...' : 'Open Owner Dashboard'}
                </motion.button>
              </form>
            ) : loginMethod === 'account' ? (
              <form onSubmit={handleAccountLogin} className="mt-5 space-y-4">
                {ownerAccountExists === false && (
                  <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs text-amber-100 space-y-2">
                    <p className="leading-relaxed">
                      No Milaap account password has been created for{' '}
                      <span className="font-semibold">{ownerEmail || 'your Owner email'}</span> yet.
                      Sign in with the <strong>Owner PIN</strong> tab first, or create your account via Mobile + OTP!
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMethod('pin');
                        setAuthError(null);
                      }}
                      className="rounded-xl bg-amber-400/20 px-3 py-1.5 text-[11px] font-semibold text-amber-100 hover:bg-amber-400/30 transition-colors"
                    >
                      Switch to Owner PIN Tab
                    </button>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="owner-email"
                    className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                  >
                    Owner Email
                  </label>
                  <input
                    id="owner-email"
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="owner-acct-pass"
                    className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                  >
                    Account Password
                  </label>
                  <input
                    id="owner-acct-pass"
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Your Milaap account password"
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                {authError && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200 space-y-1.5">
                    <p>{authError}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMethod('pin');
                        setAuthError(null);
                      }}
                      className="font-semibold text-[#FF2D55] hover:underline"
                    >
                      Try Owner PIN Tab instead
                    </button>
                  </div>
                )}

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-2xl bg-[#FF2D55] px-4 py-3 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60 transition-colors shadow-lg shadow-[#FF2D55]/25"
                >
                  {authLoading ? 'Verifying...' : 'Open Owner Dashboard'}
                </motion.button>
              </form>
            ) : (
              <form onSubmit={handlePinSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="owner-passcode"
                    className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                  >
                    {configured === false ? 'Create Owner PIN' : 'Owner PIN / Passcode'}
                  </label>
                  <input
                    id="owner-passcode"
                    type="password"
                    required
                    minLength={6}
                    maxLength={100}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Enter Owner Passcode or saved PIN"
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                {configured && (
                  <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-[#9A9AA4] leading-relaxed">
                    {viaEnv
                      ? 'Enter your saved Owner PIN or your OWNER_ADMIN_PASSCODE secret.'
                      : hasPin
                        ? 'Enter your saved 6+ character Owner PIN.'
                        : 'Enter your Owner Passcode.'}
                  </p>
                )}

                {authError && (
                  <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {authError}
                  </p>
                )}

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={authLoading || configured === null}
                  className="w-full rounded-2xl bg-[#FF2D55] px-4 py-3 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60 transition-colors shadow-lg shadow-[#FF2D55]/25"
                >
                  {authLoading
                    ? 'Verifying...'
                    : configured === false
                      ? 'Claim Owner Access'
                      : 'Open Owner Dashboard'}
                </motion.button>
              </form>
            )}
          </div>
        </motion.div>
      </section>
    );
  }

  const m = overview?.metrics;
  const filteredOwnerHosts: OwnerHostRecord[] = (overview?.hosts || []).filter((h) => {
    const st = h.verificationStatus || 'unverified';
    if (hostFilter === 'verified') return st === 'verified';
    if (hostFilter === 'verifying') return st === 'verifying' || st === 'unverified';
    if (hostFilter === 'unverified') return st === 'unverified' || st === 'rejected';
    return true;
  });

  const filteredUsers = (overview?.users || []).filter((u) => {
    if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return `${u.name} ${u.phone || ''} ${u.email} ${u.role}`.toLowerCase().includes(q);
  });

  const verificationLabel = (status?: HostVerificationStatus) => {
    if (status === 'verified') return { text: 'Verified Real Host', cls: 'text-emerald-400' };
    if (status === 'verifying') return { text: 'Verifying (In Review)', cls: 'text-amber-300' };
    if (status === 'rejected') return { text: 'Rejected', cls: 'text-rose-400' };
    return { text: 'Unverified', cls: 'text-[#9A9AA4]' };
  };

  return (
    <section className="mx-auto max-w-[1280px] px-5 sm:px-6 py-8">
      {/* Header */}
      <div className="relative overflow-hidden rounded-[28px] ios-glass p-6 sm:p-7">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px]">
          <div className="ios-liquid-sheen absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
        </div>

        <div className="relative z-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF2D55] mb-2">
              <Shield className="h-4 w-4" />
              <span>Milaap Platform Control · Anjali Kushwah</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5F5F7]">
              Owner Dashboard
            </h1>
            <p className="mt-1.5 text-sm text-[#9A9AA4] max-w-2xl">
              Live app downloads, online users, Viewer starter tasks, user coin balance control, UPI approvals, and creator verification.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              disabled={loadingOverview}
              onClick={() => loadOverview(ownerToken)}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
              <span>Refresh Live</span>
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => {
                setOwnerToken(null);
                onClose();
              }}
              className="rounded-2xl bg-[#FF2D55] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#E11D48] transition-colors shadow-lg shadow-[#FF2D55]/25"
            >
              Exit Owner Mode
            </motion.button>
          </div>
        </div>
      </div>

      {/* Live Downloads, Audience & Revenue Metrics */}
      {m && (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="ios-glass ios-glass-interactive rounded-[24px] p-5"
          >
            <div className="flex items-center justify-between text-xs text-[#9A9AA4]">
              <span>App Downloads & Visits</span>
              <Download className="h-4 w-4 text-sky-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F5F7] tabular-nums">
              {(m.appDownloadsCount ?? 0).toLocaleString()} Installs
            </p>
            <p className="mt-1.5 text-xs text-[#9A9AA4] tabular-nums">
              {(m.totalAppVisits ?? 0).toLocaleString()} app visits · {(m.totalTasksClaimed ?? 0).toLocaleString()} tasks claimed
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: 0.03 }}
            className="ios-glass ios-glass-interactive rounded-[24px] p-5"
          >
            <div className="flex items-center justify-between text-xs text-[#9A9AA4]">
              <span>Online Users Now</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Live
              </span>
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
              {(m.onlineUsersCount ?? 0).toLocaleString()} Online
            </p>
            <p className="mt-1.5 text-xs text-[#9A9AA4] tabular-nums">
              {m.onlineViewersCount ?? 0} viewers · {m.onlineHosts} hosts · {m.activeLiveConnections ?? 0} live sessions
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.06 }}
            className="ios-glass ios-glass-interactive rounded-[24px] p-5"
          >
            <div className="flex items-center justify-between text-xs text-[#9A9AA4]">
              <span>Using Milaap (Total)</span>
              <Users className="h-4 w-4 text-violet-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F5F7] tabular-nums">
              {m.totalUsers.toLocaleString()} Users
            </p>
            <p className="mt-1.5 text-xs text-[#9A9AA4] tabular-nums">
              {m.totalViewers} viewers · {m.totalHosts} hosts · {m.totalDirectMessages ?? 0} chats · {m.totalCalls} calls
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.31, delay: 0.09 }}
            className="ios-glass ios-glass-interactive rounded-[24px] p-5"
          >
            <div className="flex items-center justify-between text-xs text-[#9A9AA4]">
              <span>Revenue & Payouts</span>
              <Coins className="h-4 w-4 text-amber-300" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F5F7] tabular-nums">
              ₹{m.grossRevenueInr.toLocaleString()}
            </p>
            <p className="mt-1.5 text-xs text-[#9A9AA4] tabular-nums">
              {m.platformCommissionCoins.toLocaleString()} share ({m.platformSharePercent}%) · {m.activeMembersCount ?? 0} VIP Members · ₹{m.pendingPayoutsInr.toLocaleString()} payouts due
            </p>
          </motion.div>
        </div>
      )}

      {actionNotice && (
        <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
          {actionNotice}
        </div>
      )}
      {actionError && (
        <div className="mt-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          {actionError}
        </div>
      )}

      {/* Animated iOS Glass Sub-Tabs */}
      <div className="mt-7 flex items-center gap-1 rounded-2xl ios-glass p-1.5 overflow-x-auto max-w-full w-fit">
        {(
          [
            {
              id: 'payments',
              label: `Payments & UPI (${overview?.metrics.pendingPaymentRequestsCount ?? 0})`,
            },
            {
              id: 'tasks',
              label: `Users, Passwords & Tasks (${overview?.users.length ?? 0}${
                (overview?.metrics.pendingPasswordResetsCount ?? 0) > 0
                  ? ` · ${overview?.metrics.pendingPasswordResetsCount} Reset`
                  : ''
              })`,
            },
            {
              id: 'hosts',
              label: `Hosts & Rates (${overview?.hosts.length ?? 0})`,
            },
            { id: 'rates', label: 'Rates & Coin Packs' },
            { id: 'payouts', label: `Payouts (${overview?.payouts.length ?? 0})` },
            { id: 'reports', label: `Reports (${overview?.reports.length ?? 0})` },
            { id: 'ledger', label: 'Ledger' },
            { id: 'security', label: hasPin ? 'Change PIN' : 'Set Owner PIN' },
          ] as const
        ).map((tab) => {
          const isSelected = subTab === tab.id;
          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => setSubTab(tab.id)}
              className={`relative rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                isSelected ? 'text-white' : 'text-[#9A9AA4] hover:text-white'
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="owner-subtab-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-[#FF2D55] shadow-md shadow-[#FF2D55]/25"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-6">
        {/* 1. PAYMENTS, SCANNER & UPI TAB */}
        {subTab === 'payments' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 rounded-[26px] ios-glass p-6">
              <form onSubmit={handleSavePaymentSettings} className="lg:col-span-7 space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#FF2D55]">
                  <QrCode className="h-4 w-4" />
                  <span>Owner UPI & QR Scanner Setup</span>
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#F5F5F7]">
                  Receive Coin Payments on Your UPI / Scanner
                </h2>
                <p className="text-xs text-[#9A9AA4] leading-relaxed">
                  Add your UPI ID or upload your GPay / PhonePe / Paytm QR scanner image. When enabled, Viewers scan and pay you directly and submit their UTR number for your approval.
                </p>

                <label className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-xs font-medium text-[#F5F5F7] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={upiPaymentsEnabled}
                    onChange={(e) => setUpiPaymentsEnabled(e.target.checked)}
                    className="h-4 w-4 accent-[#FF2D55]"
                  />
                  <span>
                    Enable UPI & Scanner Payments in Viewer Wallet (requires UTR approval to credit coins)
                  </span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="owner-upi-id"
                      className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                    >
                      Owner UPI ID
                    </label>
                    <input
                      id="owner-upi-id"
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="e.g. yourname@okicici"
                      className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 font-mono text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="owner-payee-name"
                      className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                    >
                      Payee / Account Name
                    </label>
                    <input
                      id="owner-payee-name"
                      type="text"
                      value={payeeName}
                      onChange={(e) => setPayeeName(e.target.value)}
                      placeholder="Milaap Official"
                      className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="owner-payment-note"
                    className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                  >
                    Payment Instructions for Viewers
                  </label>
                  <textarea
                    id="owner-payment-note"
                    rows={2}
                    maxLength={300}
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-xs text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Scanner QR Image</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleScannerFileUpload}
                      className="sr-only"
                    />
                  </label>
                  {scannerImageDataUrl && (
                    <button
                      type="button"
                      onClick={() => setScannerImageDataUrl(null)}
                      className="rounded-xl border border-rose-500/30 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/10"
                    >
                      Use Auto UPI QR Instead
                    </button>
                  )}
                </div>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={savingPaymentSettings}
                  className="rounded-2xl bg-[#FF2D55] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60 transition-colors shadow-lg shadow-[#FF2D55]/25"
                >
                  {savingPaymentSettings ? 'Saving Payment Setup...' : 'Save UPI & Scanner Setup'}
                </motion.button>
              </form>

              <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-black/25 p-6 text-center">
                <p className="text-xs font-semibold text-[#E5E5EA] mb-3">
                  Live Viewer Scanner Preview
                </p>
                <UpiQrCode
                  upiId={upiId}
                  payeeName={payeeName}
                  scannerImageDataUrl={scannerImageDataUrl}
                  size={190}
                />
                <p className="mt-3 text-[11px] text-[#9A9AA4] max-w-xs">
                  {scannerImageDataUrl
                    ? 'Showing your uploaded custom QR scanner image.'
                    : upiId
                      ? 'Auto-generated scannable UPI QR code from your UPI ID.'
                      : 'Enter your UPI ID or upload a scanner image on the left.'}
                </p>
              </div>
            </div>

            {/* Viewer Coin Payment Requests Approval Table */}
            <div>
              <h3 className="font-display text-xl font-semibold text-[#F5F5F7] mb-3">
                Viewer UPI / Scanner Payment Requests
              </h3>
              <div className="overflow-x-auto rounded-[24px] ios-glass">
                {!overview || overview.paymentRequests.length === 0 ? (
                  <p className="p-8 text-center text-xs text-[#9A9AA4]">
                    No UPI / Scanner coin payment submissions yet.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/10 text-[#9A9AA4]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 font-medium">Viewer</th>
                        <th className="px-4 py-3 font-medium">Pack & Coins</th>
                        <th className="px-4 py-3 font-medium text-right">Amount</th>
                        <th className="px-4 py-3 font-medium">UTR / Ref ID</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium text-right">Owner Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {overview.paymentRequests.map((pr) => (
                        <tr key={pr.id} className="hover:bg-white/[0.02]">
                          <td className="px-4 py-3 text-[#9A9AA4] whitespace-nowrap tabular-nums">
                            {new Date(pr.createdAt).toLocaleString()}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#F5F5F7]">{pr.userName}</p>
                            <p className="text-[11px] text-[#9A9AA4]">{pr.userEmail}</p>
                          </td>
                          <td className="px-4 py-3 text-[#E5E5EA]">
                            {pr.packLabel} ({(pr.coins + pr.bonusCoins).toLocaleString()} coins)
                          </td>
                          <td className="px-4 py-3 font-mono text-right text-emerald-400 tabular-nums">
                            ₹{pr.amountInr}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#F5F5F7]">
                            {pr.utr}
                            {pr.note && (
                              <span className="block font-sans text-[11px] text-[#9A9AA4]">
                                {pr.note}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 capitalize">
                            <span
                              className={
                                pr.status === 'approved'
                                  ? 'text-emerald-400 font-semibold'
                                  : pr.status === 'rejected'
                                    ? 'text-rose-400'
                                    : 'text-amber-300 font-semibold'
                              }
                            >
                              {pr.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            {pr.status === 'pending' ? (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handlePaymentRequestAction(pr.id, 'approved')}
                                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                                >
                                  <Check className="h-3 w-3" />
                                  <span>Approve & Credit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handlePaymentRequestAction(pr.id, 'rejected')}
                                  className="rounded-xl border border-white/15 px-3 py-1.5 text-[11px] text-rose-300 hover:bg-white/5"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-[#9A9AA4]">Reviewed</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. TASKS, PASSWORD RESETS & USER COINS TAB */}
        {subTab === 'tasks' && overview && (
          <div className="space-y-8">
            {/* Pending Password Reset Requests */}
            {(overview.passwordResetRequests || []).some((r) => r.status === 'pending') && (
              <div className="rounded-[26px] ios-glass p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                  <KeyRound className="h-4 w-4" />
                  <span>Pending Password Reset Requests</span>
                </div>
                <p className="text-xs text-[#9A9AA4]">
                  Users who clicked &ldquo;Forgot Password?&rdquo; on sign-in appear here. Set a new temporary password for them below.
                </p>
                <div className="space-y-3">
                  {overview.passwordResetRequests
                    .filter((r) => r.status === 'pending')
                    .map((reqItem) => {
                      const busy = resettingUserId === reqItem.userId;
                      return (
                        <div
                          key={reqItem.id}
                          className="rounded-2xl border border-amber-400/25 bg-black/25 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#F5F5F7]">
                              {reqItem.userName}{' '}
                              <span className="font-normal text-xs text-[#9A9AA4]">
                                ({reqItem.userEmail})
                              </span>
                            </p>
                            {reqItem.note && (
                              <p className="mt-0.5 text-xs text-[#E5E5EA]">
                                Note: &ldquo;{reqItem.note}&rdquo;
                              </p>
                            )}
                            <p className="mt-0.5 text-[11px] text-[#9A9AA4]">
                              Requested: {new Date(reqItem.createdAt).toLocaleString()}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              minLength={6}
                              maxLength={100}
                              value={resetPasswordInput[reqItem.userId] || ''}
                              onChange={(e) =>
                                setResetPasswordInput((prev) => ({
                                  ...prev,
                                  [reqItem.userId]: e.target.value,
                                }))
                              }
                              placeholder="New temp password (6+ chars)"
                              className="w-52 rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 text-xs text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleOwnerResetUserPassword(reqItem.userId, reqItem.userName)
                              }
                              className="rounded-xl bg-[#FF2D55] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#E11D48] disabled:opacity-50"
                            >
                              {busy ? 'Resetting...' : 'Reset Password'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDismissPasswordRequest(reqItem.id)}
                              className="rounded-xl border border-white/15 px-3 py-1.5 text-xs text-[#9A9AA4] hover:text-white hover:bg-white/5"
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* User Coin Increase / Decrease & Password Reset Manager */}
            <div className="rounded-[26px] ios-glass p-6 space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#FF2D55]">
                    <Coins className="h-4 w-4" />
                    <span>User Coins & Account Password Control</span>
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-[#F5F5F7]">
                    Increase/Decrease Coins & Reset Passwords
                  </h2>
                  <p className="mt-1 text-xs text-[#9A9AA4]">
                    Adjust any Viewer or Host coin wallet instantly or set a new password if a user forgot theirs.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9A9AA4]" />
                    <input
                      type="search"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search user name or email..."
                      className="w-56 rounded-xl border border-white/12 bg-black/25 py-2 pl-8 pr-3 text-xs text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/25 p-1">
                    {(['all', 'viewer', 'host'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setUserRoleFilter(r)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                          userRoleFilter === r
                            ? 'bg-[#FF2D55] text-white'
                            : 'text-[#9A9AA4] hover:text-white'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {filteredUsers.length === 0 ? (
                <p className="rounded-2xl border border-white/10 bg-black/25 p-6 text-center text-xs text-[#9A9AA4]">
                  No registered users match this filter yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {filteredUsers.map((u) => {
                    const customAmount = coinDeltaInput[u.id] ?? 25;
                    const busy = adjustingUserId === u.id;
                    const pwOpen = resetPasswordTargetId === u.id;
                    const pwBusy = resettingUserId === u.id;
                    return (
                      <div
                        key={u.id}
                        className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-3"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <p className="text-sm font-semibold text-[#F5F5F7] truncate">
                                {u.name}
                              </p>
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#9A9AA4]">
                                · {u.role}
                              </span>
                              {u.isOwner && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                                  <Crown className="h-2.5 w-2.5 text-amber-300" />
                                  Owner
                                </span>
                              )}
                              {u.membershipTier && u.membershipTier !== 'none' && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-violet-300/35 bg-violet-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-200">
                                  {u.membershipTier} VIP
                                </span>
                              )}
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                  u.isOnline ? 'text-emerald-400' : 'text-[#9A9AA4]'
                                }`}
                              >
                                <Wifi className="h-3 w-3" />
                                {u.isOnline ? 'Online Now' : 'Offline'}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[#9A9AA4] truncate">
                              {u.phone ? `+91 ${u.phone.slice(-10)}` : u.email} · {u.tasksClaimedCount} tasks claimed
                            </p>
                            <p className="mt-1.5 font-mono text-sm font-semibold text-amber-300 tabular-nums">
                              {u.coinBalance.toLocaleString()} Coins
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {([-50, -10, 10, 50] as const).map((delta) => (
                              <button
                                key={delta}
                                type="button"
                                disabled={busy}
                                onClick={() => handleAdjustUserCoins(u.id, delta, u.name)}
                                className={`rounded-xl border px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors disabled:opacity-50 ${
                                  delta > 0
                                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                                    : 'border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                                }`}
                              >
                                {delta > 0 ? `+${delta}` : delta}
                              </button>
                            ))}

                            <input
                              type="number"
                              min={1}
                              max={100000}
                              value={customAmount}
                              onChange={(e) =>
                                setCoinDeltaInput((prev) => ({
                                  ...prev,
                                  [u.id]: Math.max(1, Number(e.target.value) || 1),
                                }))
                              }
                              aria-label={`Custom coins for ${u.name}`}
                              className="w-20 rounded-xl border border-white/12 bg-black/25 px-2.5 py-1.5 font-mono text-xs text-[#F5F5F7] tabular-nums focus:border-[#FF2D55] focus:outline-none"
                            />

                            <input
                              type="text"
                              maxLength={80}
                              value={coinReasonInput[u.id] || ''}
                              onChange={(e) =>
                                setCoinReasonInput((prev) => ({
                                  ...prev,
                                  [u.id]: e.target.value,
                                }))
                              }
                              placeholder="Reason (optional)"
                              className="w-32 rounded-xl border border-white/12 bg-black/25 px-2.5 py-1.5 text-xs text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                            />

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleAdjustUserCoins(u.id, Math.abs(customAmount), u.name)
                              }
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Add</span>
                            </button>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleAdjustUserCoins(u.id, -Math.abs(customAmount), u.name)
                              }
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                            >
                              <Minus className="h-3.5 w-3.5" />
                              <span>Deduct</span>
                            </button>

                            <select
                              aria-label={`VIP Membership for ${u.name}`}
                              disabled={busy}
                              value={u.membershipTier || 'none'}
                              onChange={(e) =>
                                handleGrantUserMembership(
                                  u.id,
                                  e.target.value as MembershipTierId,
                                  u.name
                                )
                              }
                              className="rounded-xl border border-amber-400/30 bg-black/35 px-2.5 py-1.5 text-xs font-semibold text-amber-200 focus:border-amber-400 focus:outline-none"
                            >
                              <option value="none">No VIP</option>
                              <option value="silver">Grant Silver</option>
                              <option value="gold">Grant Gold</option>
                              <option value="diamond">Grant Diamond</option>
                            </select>

                            {!u.isOwner && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleMakeUserOwner(u.id, u.name)}
                                className="inline-flex items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-400/25 disabled:opacity-50"
                              >
                                <Crown className="h-3.5 w-3.5 text-amber-300" />
                                <span>Set Owner</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setResetPasswordTargetId(pwOpen ? null : u.id)
                              }
                              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10"
                            >
                              <KeyRound className="h-3.5 w-3.5 text-[#FF2D55]" />
                              <span>{pwOpen ? 'Cancel' : 'Reset Password'}</span>
                            </button>
                          </div>
                        </div>

                        {pwOpen && (
                          <div className="border-t border-white/10 pt-3 flex flex-wrap items-center gap-2.5">
                            <input
                              type="text"
                              minLength={6}
                              maxLength={100}
                              value={resetPasswordInput[u.id] || ''}
                              onChange={(e) =>
                                setResetPasswordInput((prev) => ({
                                  ...prev,
                                  [u.id]: e.target.value,
                                }))
                              }
                              placeholder="Enter new password (min 6 characters)"
                              className="flex-1 min-w-[210px] rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 text-xs text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={pwBusy}
                              onClick={() => handleOwnerResetUserPassword(u.id, u.name)}
                              className="rounded-xl bg-[#FF2D55] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#E11D48] disabled:opacity-50"
                            >
                              {pwBusy ? 'Updating...' : 'Save New Password'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Starter Viewer Tasks Manager */}
            <div className="rounded-[26px] ios-glass p-6 space-y-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#FF2D55]">
                  <ListChecks className="h-4 w-4" />
                  <span>Starter Limited-Coin Tasks</span>
                </div>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#F5F5F7]">
                  Add & Manage Viewer Coin Tasks
                </h2>
                <p className="mt-1 text-xs text-[#9A9AA4]">
                  Create one-time limited reward tasks shown inside Viewer Wallet. Each account can claim each task once.
                </p>
              </div>

              {/* Add New Task Form */}
              <form
                onSubmit={handleAddTask}
                className="rounded-2xl border border-white/10 bg-black/25 p-5 space-y-4"
              >
                <p className="text-xs font-semibold text-[#F5F5F7]">Add New Task</p>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-4">
                    <label className="block text-[11px] text-[#9A9AA4] mb-1">Task Title</label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder="e.g. Weekend Bonus Check-In"
                      className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-2 text-xs text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-[11px] text-[#9A9AA4] mb-1">Action Type</label>
                    <select
                      value={newTaskActionType}
                      onChange={(e) =>
                        setNewTaskActionType(e.target.value as ViewerTaskActionType)
                      }
                      className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-2 text-xs text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                    >
                      {(Object.keys(TASK_ACTION_LABELS) as ViewerTaskActionType[]).map((key) => (
                        <option key={key} value={key}>
                          {TASK_ACTION_LABELS[key]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] text-[#9A9AA4] mb-1">
                      Reward Coins
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      required
                      value={newTaskRewardCoins}
                      onChange={(e) => setNewTaskRewardCoins(Number(e.target.value))}
                      className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-2 font-mono text-xs text-[#F5F5F7] tabular-nums focus:border-[#FF2D55] focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-[11px] text-[#9A9AA4] mb-1">
                      Optional Link URL
                    </label>
                    <input
                      type="url"
                      value={newTaskActionUrl}
                      onChange={(e) => setNewTaskActionUrl(e.target.value)}
                      placeholder="https://t.me/Milaapsupport"
                      className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-2 text-xs text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-end">
                  <div className="flex-1 w-full">
                    <label className="block text-[11px] text-[#9A9AA4] mb-1">
                      Description (shown to Viewers)
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={newTaskDescription}
                      onChange={(e) => setNewTaskDescription(e.target.value)}
                      placeholder="Tell new Viewers how to claim these limited coins"
                      className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-2 text-xs text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                    />
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    disabled={savingTaskId === 'new'}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF2D55] px-5 py-2 text-xs font-semibold text-white hover:bg-[#E11D48] disabled:opacity-50 whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{savingTaskId === 'new' ? 'Adding...' : 'Add Starter Task'}</span>
                  </motion.button>
                </div>
              </form>

              {/* Existing Tasks List */}
              <div className="space-y-3">
                {(overview.viewerTasks || []).map((t) => {
                  const edited = editingTasks[t.id] || t;
                  const busy = savingTaskId === t.id;
                  return (
                    <div
                      key={t.id}
                      className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-3"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                        <div className="md:col-span-4">
                          <label className="block text-[11px] text-[#9A9AA4] mb-1">Title</label>
                          <input
                            type="text"
                            value={edited.title}
                            onChange={(e) =>
                              setEditingTasks((prev) => ({
                                ...prev,
                                [t.id]: { ...edited, title: e.target.value },
                              }))
                            }
                            className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 text-xs text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                          />
                        </div>

                        <div className="md:col-span-3">
                          <label className="block text-[11px] text-[#9A9AA4] mb-1">
                            Action Type
                          </label>
                          <select
                            value={edited.actionType}
                            onChange={(e) =>
                              setEditingTasks((prev) => ({
                                ...prev,
                                [t.id]: {
                                  ...edited,
                                  actionType: e.target.value as ViewerTaskActionType,
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 text-xs text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                          >
                            {(Object.keys(TASK_ACTION_LABELS) as ViewerTaskActionType[]).map(
                              (key) => (
                                <option key={key} value={key}>
                                  {TASK_ACTION_LABELS[key]}
                                </option>
                              )
                            )}
                          </select>
                        </div>

                        <div className="md:col-span-3">
                          <label className="block text-[11px] text-[#9A9AA4] mb-1">
                            Reward Coins
                          </label>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setEditingTasks((prev) => ({
                                  ...prev,
                                  [t.id]: {
                                    ...edited,
                                    rewardCoins: Math.max(1, edited.rewardCoins - 5),
                                  },
                                }))
                              }
                              className="rounded-lg border border-white/12 bg-white/5 px-2 py-1 text-xs font-mono text-[#E5E5EA] hover:bg-white/10"
                            >
                              -5
                            </button>
                            <input
                              type="number"
                              min={1}
                              max={1000}
                              value={edited.rewardCoins}
                              onChange={(e) =>
                                setEditingTasks((prev) => ({
                                  ...prev,
                                  [t.id]: {
                                    ...edited,
                                    rewardCoins: Math.max(1, Number(e.target.value) || 1),
                                  },
                                }))
                              }
                              className="w-20 rounded-xl border border-white/12 bg-black/25 px-2.5 py-1 font-mono text-xs text-[#F5F5F7] tabular-nums focus:border-[#FF2D55] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setEditingTasks((prev) => ({
                                  ...prev,
                                  [t.id]: {
                                    ...edited,
                                    rewardCoins: Math.min(1000, edited.rewardCoins + 5),
                                  },
                                }))
                              }
                              className="rounded-lg border border-white/12 bg-white/5 px-2 py-1 text-xs font-mono text-[#E5E5EA] hover:bg-white/10"
                            >
                              +5
                            </button>
                          </div>
                        </div>

                        <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-2">
                          <label className="inline-flex items-center gap-1.5 text-xs text-[#E5E5EA] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={edited.isActive}
                              onChange={(e) =>
                                setEditingTasks((prev) => ({
                                  ...prev,
                                  [t.id]: { ...edited, isActive: e.target.checked },
                                }))
                              }
                              className="h-4 w-4 accent-[#FF2D55]"
                            />
                            <span>Active</span>
                          </label>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <input
                          type="text"
                          value={edited.description}
                          onChange={(e) =>
                            setEditingTasks((prev) => ({
                              ...prev,
                              [t.id]: { ...edited, description: e.target.value },
                            }))
                          }
                          placeholder="Task description"
                          className="flex-1 min-w-[220px] rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 text-xs text-[#E5E5EA] focus:border-[#FF2D55] focus:outline-none"
                        />
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            t.isActive ? 'text-emerald-400' : 'text-[#9A9AA4]'
                          }`}
                        >
                          {t.isActive ? 'Active in Wallet' : 'Paused'}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleSaveTask(edited)}
                          className="rounded-xl bg-[#FF2D55] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#E11D48] disabled:opacity-50"
                        >
                          {busy ? 'Saving...' : 'Save Task'}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDeleteTask(t.id)}
                          className="rounded-xl border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-500/10"
                          title="Delete Task"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 3. HOST VERIFICATION & PER-HOST RATES TAB */}
        {subTab === 'hosts' && overview && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1 rounded-2xl ios-glass p-1">
                {(
                  [
                    { id: 'all', label: `All (${overview.hosts.length})` },
                    {
                      id: 'verifying',
                      label: `Verifying / Pending (${overview.metrics.verifyingHosts})`,
                    },
                    { id: 'verified', label: `Verified (${overview.metrics.verifiedHosts})` },
                    { id: 'unverified', label: 'Unverified / Rejected' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setHostFilter(f.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                      hostFilter === f.id
                        ? 'bg-[#FF2D55] text-white'
                        : 'text-[#9A9AA4] hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <p className="text-xs text-[#9A9AA4]">
                Online Gate:{' '}
                <strong className="text-[#F5F5F7]">
                  {requireVerificationToGoOnline
                    ? 'Only Verified Hosts can Go Online'
                    : 'All Female Hosts can Go Online'}
                </strong>
              </p>
            </div>

            <div className="space-y-4">
              {filteredOwnerHosts.map((h) => {
                const badge = verificationLabel(h.verificationStatus);
                const rateEdit = hostRateEdits[h.id] || {
                  audio: h.audioRatePerMin,
                  video: h.videoRatePerMin,
                  supportsVideo: h.supportsVideo,
                };
                const isInspecting = inspectHostId === h.id;

                return (
                  <div
                    key={h.id}
                    className="rounded-[24px] ios-glass p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">
                            {h.displayName}
                          </h3>
                          <span className={`text-xs font-semibold ${badge.cls}`}>
                            · {badge.text}
                          </span>
                          <span className="text-xs text-[#9A9AA4]">
                            · {h.isOnline ? 'Online' : 'Offline'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#9A9AA4]">
                          {h.city} · {h.languages.join(', ')}
                          {h.ownerEmail ? ` · Account: ${h.ownerEmail}` : ' · Featured Directory'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleVerifyHost(h.id, 'verifying')}
                          className="inline-flex items-center gap-1 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
                        >
                          <Clock className="h-3.5 w-3.5" />
                          <span>Verifying</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerifyHost(h.id, 'verified')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A84FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0070E0]"
                        >
                          <VerifiedBadge size="xs" />
                          <span>Verify Host</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerifyHost(h.id, 'rejected')}
                          className="rounded-xl border border-rose-500/30 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => setInspectHostId(isInspecting ? null : h.id)}
                          className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#F5F5F7] hover:bg-white/10"
                        >
                          {isInspecting ? 'Hide Verification Details' : 'Inspect Docs & Rates'}
                        </button>
                        {h.isOnline && (
                          <button
                            type="button"
                            onClick={() => handleForceOffline(h.id)}
                            className="rounded-xl border border-white/15 px-3 py-1.5 text-xs text-[#F5F5F7] hover:bg-white/5"
                          >
                            Set Offline
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveHost(h.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10"
                          title="Remove Host"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Quick Rate Row */}
                    <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-white/10 pt-4">
                      <div>
                        <label className="block text-[11px] text-[#9A9AA4] mb-1">
                          Audio Coins/Min
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={2000}
                          value={rateEdit.audio}
                          onChange={(e) =>
                            setHostRateEdits((prev) => ({
                              ...prev,
                              [h.id]: { ...rateEdit, audio: Number(e.target.value) },
                            }))
                          }
                          className="w-28 rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 font-mono text-xs text-[#F5F5F7] tabular-nums focus:border-[#FF2D55] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#9A9AA4] mb-1">
                          Video Coins/Min
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={5000}
                          value={rateEdit.video}
                          onChange={(e) =>
                            setHostRateEdits((prev) => ({
                              ...prev,
                              [h.id]: { ...rateEdit, video: Number(e.target.value) },
                            }))
                          }
                          className="w-28 rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 font-mono text-xs text-[#F5F5F7] tabular-nums focus:border-[#FF2D55] focus:outline-none"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-[#E5E5EA] pb-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rateEdit.supportsVideo}
                          onChange={(e) =>
                            setHostRateEdits((prev) => ({
                              ...prev,
                              [h.id]: { ...rateEdit, supportsVideo: e.target.checked },
                            }))
                          }
                          className="h-4 w-4 accent-[#FF2D55]"
                        />
                        <span>Video Enabled</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleUpdateHostRates(h.id)}
                        className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10"
                      >
                        Save Host Rates
                      </button>
                      <span className="ml-auto font-mono text-xs text-[#9A9AA4] tabular-nums">
                        {h.totalCalls} calls · {(h.totalEarnedCoins || 0).toLocaleString()} coins earned
                      </span>
                    </div>

                    {/* Expanded Verification Inspection Drawer */}
                    {isInspecting && (
                      <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-5 rounded-2xl border border-white/10 bg-black/25 p-4">
                        <div className="md:col-span-5">
                          <p className="text-xs font-semibold text-[#E5E5EA] mb-2">
                            Submitted Verification Photo / Selfie
                          </p>
                          {h.verificationDocDataUrl ? (
                            <img
                              src={h.verificationDocDataUrl}
                              alt={`${h.displayName} verification submission`}
                              className="max-h-60 w-full rounded-xl border border-white/10 object-contain bg-black"
                            />
                          ) : (
                            <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-white/10 text-xs text-[#9A9AA4] px-4 text-center">
                              No verification photo uploaded yet by this host.
                            </div>
                          )}
                        </div>
                        <div className="md:col-span-7 space-y-3">
                          <div>
                            <p className="text-xs font-semibold text-[#E5E5EA]">
                              Host Verification Note
                            </p>
                            <p className="mt-1 text-xs text-[#9A9AA4]">
                              {h.verificationNote || 'No verification note submitted yet.'}
                            </p>
                            {h.verificationSubmittedAt && (
                              <p className="mt-1 text-[11px] text-[#6B6B76]">
                                Submitted: {new Date(h.verificationSubmittedAt).toLocaleString()}
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-[#E5E5EA] mb-1">
                              Owner Verification Remark (visible to Host)
                            </label>
                            <input
                              type="text"
                              value={verifyRemarkMap[h.id] || ''}
                              onChange={(e) =>
                                setVerifyRemarkMap((prev) => ({
                                  ...prev,
                                  [h.id]: e.target.value,
                                }))
                              }
                              placeholder="e.g. Voice & selfie verified · Approved"
                              className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-2 text-xs text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                            />
                          </div>

                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleVerifyHost(h.id, 'verifying')}
                              className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
                            >
                              Keep Verifying
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVerifyHost(h.id, 'verified')}
                              className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              Approve Real Verification
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVerifyHost(h.id, 'rejected')}
                              className="rounded-xl border border-rose-500/30 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10"
                            >
                              Reject Verification
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. GLOBAL RATES & COIN PACKS TAB */}
        {subTab === 'rates' && (
          <div className="space-y-8">
            <form
              onSubmit={handleSaveRateSettings}
              className="rounded-[26px] ios-glass p-6 space-y-5"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#FF2D55]">
                <Sliders className="h-4 w-4" />
                <span>Platform Revenue Split, Payout Rate & Host Rate Limits</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                    Host Revenue Share (%)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={95}
                    value={hostSharePercent}
                    onChange={(e) => setHostSharePercent(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2 font-mono text-sm text-[#F5F5F7] tabular-nums focus:border-[#FF2D55] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[#9A9AA4]">
                    Platform keeps {Math.max(5, 100 - hostSharePercent)}% commission
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                    Host Payout Value (₹ per Coin)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min={0.1}
                    max={10}
                    value={coinToInrPayoutRate}
                    onChange={(e) => setCoinToInrPayoutRate(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2 font-mono text-sm text-[#F5F5F7] tabular-nums focus:border-[#FF2D55] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[#9A9AA4]">
                    100 coins = ₹{Math.round(100 * coinToInrPayoutRate)}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                    Min Payout Withdrawal (Coins)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={10000}
                    value={minPayoutCoins}
                    onChange={(e) => setMinPayoutCoins(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2 font-mono text-sm text-[#F5F5F7] tabular-nums focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                    Min Audio Coins/Min
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={minAudioRate}
                    onChange={(e) => setMinAudioRate(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-2 font-mono text-sm text-[#F5F5F7] tabular-nums focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                    Max Audio Coins/Min
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    value={maxAudioRate}
                    onChange={(e) => setMaxAudioRate(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-2 font-mono text-sm text-[#F5F5F7] tabular-nums focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                    Min Video Coins/Min
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={minVideoRate}
                    onChange={(e) => setMinVideoRate(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-2 font-mono text-sm text-[#F5F5F7] tabular-nums focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                    Max Video Coins/Min
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={maxVideoRate}
                    onChange={(e) => setMaxVideoRate(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-2 font-mono text-sm text-[#F5F5F7] tabular-nums focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-xs font-medium text-[#F5F5F7] cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireVerificationToGoOnline}
                  onChange={(e) => setRequireVerificationToGoOnline(e.target.checked)}
                  className="h-4 w-4 accent-[#FF2D55]"
                />
                <span>
                  Require Owner Verification ("Verified Real Host") before a female Host can Go Online
                </span>
              </label>

              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={savingRateSettings}
                className="rounded-2xl bg-[#FF2D55] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60 transition-colors shadow-lg shadow-[#FF2D55]/25"
              >
                {savingRateSettings ? 'Saving Rates...' : 'Save Global Rate & Rule Settings'}
              </motion.button>
            </form>

            {/* Coin Packs Setup */}
            <div className="rounded-[26px] ios-glass p-6 space-y-6">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#F5F5F7]">
                  Viewer Coin Pack Pricing
                </h2>
                <p className="mt-1 text-xs text-[#9A9AA4]">
                  Customize coin quantities, bonus coins, and ₹ price shown in the Viewer Wallet.
                </p>
              </div>

              <div className="space-y-3">
                {overview?.coinPacks.map((p) => {
                  const edited = editingPacks[p.id] || p;
                  return (
                    <div
                      key={p.id}
                      className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end rounded-2xl border border-white/10 bg-black/25 p-4"
                    >
                      <div className="md:col-span-3">
                        <label className="block text-[11px] text-[#9A9AA4] mb-1">Pack Name</label>
                        <input
                          type="text"
                          value={edited.label}
                          onChange={(e) =>
                            setEditingPacks((prev) => ({
                              ...prev,
                              [p.id]: { ...edited, label: e.target.value },
                            }))
                          }
                          className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 text-xs text-[#F5F5F7]"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] text-[#9A9AA4] mb-1">Coins</label>
                        <input
                          type="number"
                          min={10}
                          value={edited.coins}
                          onChange={(e) =>
                            setEditingPacks((prev) => ({
                              ...prev,
                              [p.id]: { ...edited, coins: Number(e.target.value) },
                            }))
                          }
                          className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 font-mono text-xs text-[#F5F5F7] tabular-nums"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] text-[#9A9AA4] mb-1">Bonus</label>
                        <input
                          type="number"
                          min={0}
                          value={edited.bonusCoins}
                          onChange={(e) =>
                            setEditingPacks((prev) => ({
                              ...prev,
                              [p.id]: { ...edited, bonusCoins: Number(e.target.value) },
                            }))
                          }
                          className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 font-mono text-xs text-[#F5F5F7] tabular-nums"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] text-[#9A9AA4] mb-1">Price (₹)</label>
                        <input
                          type="number"
                          min={1}
                          value={edited.priceInr}
                          onChange={(e) =>
                            setEditingPacks((prev) => ({
                              ...prev,
                              [p.id]: { ...edited, priceInr: Number(e.target.value) },
                            }))
                          }
                          className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 font-mono text-xs text-[#F5F5F7] tabular-nums"
                        />
                      </div>
                      <div className="md:col-span-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveCoinPack(edited)}
                          className="flex-1 rounded-xl bg-[#FF2D55] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#E11D48]"
                        >
                          Save Pack
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoinPack(p.id)}
                          className="rounded-xl border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-500/10"
                          title="Delete Pack"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleAddCoinPack}
                className="border-t border-white/10 pt-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
              >
                <div className="md:col-span-3">
                  <label className="block text-[11px] text-[#9A9AA4] mb-1">New Pack Name</label>
                  <input
                    type="text"
                    required
                    value={newPackLabel}
                    onChange={(e) => setNewPackLabel(e.target.value)}
                    placeholder="e.g. Weekend Pack"
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 text-xs text-[#F5F5F7]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-[#9A9AA4] mb-1">Coins</label>
                  <input
                    type="number"
                    min={10}
                    required
                    value={newPackCoins}
                    onChange={(e) => setNewPackCoins(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 font-mono text-xs text-[#F5F5F7] tabular-nums"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-[#9A9AA4] mb-1">Bonus</label>
                  <input
                    type="number"
                    min={0}
                    value={newPackBonus}
                    onChange={(e) => setNewPackBonus(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 font-mono text-xs text-[#F5F5F7] tabular-nums"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-[#9A9AA4] mb-1">Price (₹)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newPackPrice}
                    onChange={(e) => setNewPackPrice(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3 py-1.5 font-mono text-xs text-[#F5F5F7] tabular-nums"
                  />
                </div>
                <div className="md:col-span-3">
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Coin Pack</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 5. HOST PAYOUTS TAB */}
        {subTab === 'payouts' && (
          <div className="overflow-x-auto rounded-[24px] ios-glass">
            {!overview || overview.payouts.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#9A9AA4]">
                No host payout requests submitted yet.
              </p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[#9A9AA4]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Host</th>
                    <th className="px-4 py-3 font-medium">Method & Destination</th>
                    <th className="px-4 py-3 font-medium text-right">Coins</th>
                    <th className="px-4 py-3 font-medium text-right">Amount</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {overview.payouts.map((p) => (
                    <tr key={p.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 text-[#9A9AA4] whitespace-nowrap tabular-nums">
                        {new Date(p.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#F5F5F7]">{p.hostName}</td>
                      <td className="px-4 py-3 text-[#E5E5EA]">
                        {p.method.toUpperCase()} · {p.destination}
                      </td>
                      <td className="px-4 py-3 font-mono text-right tabular-nums">
                        {p.amountCoins}
                      </td>
                      <td className="px-4 py-3 font-mono text-right text-emerald-400 tabular-nums">
                        ₹{p.amountInr}
                      </td>
                      <td className="px-4 py-3 capitalize">{p.status}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {p.status === 'pending' || p.status === 'processing' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handlePayoutAction(p.id, 'paid')}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                            >
                              <Check className="h-3 w-3" />
                              <span>Mark Paid</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePayoutAction(p.id, 'rejected')}
                              className="rounded-xl border border-white/15 px-3 py-1.5 text-[11px] text-rose-300 hover:bg-white/5"
                            >
                              Reject & Refund
                            </button>
                          </div>
                        ) : (
                          <span className="text-[#9A9AA4]">Settled</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* 6. SAFETY REPORTS TAB */}
        {subTab === 'reports' && overview && (
          <div className="overflow-x-auto rounded-[24px] ios-glass">
            {overview.reports.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#9A9AA4]">
                No safety reports have been submitted.
              </p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[#9A9AA4]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Target Host ID</th>
                    <th className="px-4 py-3 font-medium">Reason & Details</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {overview.reports.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 text-[#9A9AA4] whitespace-nowrap tabular-nums">
                        {new Date(r.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#E5E5EA]">{r.targetHostId}</td>
                      <td className="px-4 py-3 text-[#F5F5F7]">
                        <strong>{r.reason}</strong> — {r.details}
                      </td>
                      <td className="px-4 py-3 capitalize">{r.status || 'open'}</td>
                      <td className="px-4 py-3 text-right">
                        {r.status !== 'resolved' ? (
                          <button
                            type="button"
                            onClick={() => handleResolveReport(r.id)}
                            className="rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            Resolve
                          </button>
                        ) : (
                          <span className="text-[#9A9AA4]">Closed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* 7. CALLS & LEDGER TAB */}
        {subTab === 'ledger' && overview && (
          <div className="overflow-x-auto rounded-[24px] ios-glass">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[#9A9AA4]">
                <tr>
                  <th className="px-4 py-3 font-medium">Time</th>
                  <th className="px-4 py-3 font-medium">Call / Transaction</th>
                  <th className="px-4 py-3 font-medium">Reference</th>
                  <th className="px-4 py-3 font-medium text-right">Coins</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {overview.transactions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-[#9A9AA4]">
                      No transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  overview.transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="px-4 py-3 text-[#9A9AA4] whitespace-nowrap tabular-nums">
                        {new Date(tx.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-[#F5F5F7]">{tx.description}</td>
                      <td className="px-4 py-3 font-mono text-[#9A9AA4]">{tx.referenceId}</td>
                      <td
                        className={`px-4 py-3 font-mono font-semibold text-right tabular-nums ${
                          tx.amountCoins >= 0 ? 'text-emerald-400' : 'text-rose-300'
                        }`}
                      >
                        {tx.amountCoins >= 0 ? `+${tx.amountCoins}` : tx.amountCoins}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 8. SECURITY / PIN TAB */}
        {subTab === 'security' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 max-w-4xl">
            <div className="rounded-[26px] ios-glass p-6">
              <h2 className="font-display text-xl font-semibold text-[#F5F5F7]">
                {hasPin ? 'Change Owner PIN / Passcode' : 'Set Owner PIN / Passcode'}
              </h2>
              <p className="mt-1 text-xs text-[#9A9AA4]">
                Choose a 6+ character PIN to unlock the Owner Console anytime from the Owner PIN tab.
              </p>
              <form onSubmit={handleChangePasscode} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="new-owner-pin"
                    className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                  >
                    New PIN / Passcode (min 6 characters)
                  </label>
                  <input
                    id="new-owner-pin"
                    type="password"
                    required
                    minLength={6}
                    maxLength={100}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="confirm-owner-pin"
                    className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                  >
                    Confirm New PIN / Passcode
                  </label>
                  <input
                    id="confirm-owner-pin"
                    type="password"
                    required
                    minLength={6}
                    maxLength={100}
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                {pinError && (
                  <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {pinError}
                  </p>
                )}

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={pinSaving}
                  className="w-full rounded-2xl bg-[#FF2D55] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60 transition-colors shadow-lg shadow-[#FF2D55]/25"
                >
                  {pinSaving ? 'Saving PIN...' : 'Save Owner PIN'}
                </motion.button>
              </form>
            </div>

            <div className="rounded-[26px] ios-glass p-6">
              <h2 className="font-display text-xl font-semibold text-[#F5F5F7]">
                {ownerAccountExists ? 'Reset Owner Account Password' : 'Create Owner Account Password'}
              </h2>
              <p className="mt-1 text-xs text-[#9A9AA4]">
                Set or reset the login password for{' '}
                <span className="font-semibold text-[#F5F5F7]">{ownerEmail || 'Owner email'}</span>{' '}
                so you can also sign in directly via Email &amp; Password.
              </p>
              <form onSubmit={handleSetupOwnerAccount} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="owner-account-pass"
                    className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                  >
                    New Account Password (min 6 characters)
                  </label>
                  <input
                    id="owner-account-pass"
                    type="password"
                    required
                    minLength={6}
                    maxLength={100}
                    value={ownerAcctPassword}
                    onChange={(e) => setOwnerAcctPassword(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="owner-account-confirm"
                    className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                  >
                    Confirm Account Password
                  </label>
                  <input
                    id="owner-account-confirm"
                    type="password"
                    required
                    minLength={6}
                    maxLength={100}
                    value={ownerAcctConfirm}
                    onChange={(e) => setOwnerAcctConfirm(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                {ownerAcctError && (
                  <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {ownerAcctError}
                  </p>
                )}

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={ownerAcctSaving}
                  className="w-full rounded-2xl bg-[#FF2D55] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60 transition-colors shadow-lg shadow-[#FF2D55]/25"
                >
                  {ownerAcctSaving
                    ? 'Saving Password...'
                    : ownerAccountExists
                      ? 'Update Owner Account Password'
                      : 'Create Owner Account Password'}
                </motion.button>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

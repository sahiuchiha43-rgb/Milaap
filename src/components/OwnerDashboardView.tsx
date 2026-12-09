import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Plus,
  QrCode,
  RefreshCw,
  Shield,
  Sliders,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CoinPack,
  HostVerificationStatus,
  OwnerHostRecord,
  OwnerOverview,
  PublicUser,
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
  | 'hosts'
  | 'rates'
  | 'payouts'
  | 'reports'
  | 'ledger'
  | 'security';

export const OwnerDashboardView: React.FC<OwnerDashboardViewProps> = ({
  authToken,
  currentUser,
  onClose,
  onHostsChanged,
}) => {
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [hasPin, setHasPin] = useState(false);
  const [ownerEmail, setOwnerEmail] = useState<string>('');
  const [loginMethod, setLoginMethod] = useState<'account' | 'pin'>('account');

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
    fetch('/api/owner/status')
      .then((r) => r.json())
      .then((d) => {
        setConfigured(Boolean(d.configured));
        setHasPin(Boolean(d.hasPin));
        if (d.ownerEmail) {
          setOwnerEmail(String(d.ownerEmail));
          setEmailInput(String(d.ownerEmail));
        }
      })
      .catch(() => setConfigured(true));
  }, []);

  // Auto-open Owner Dashboard if already signed in as the verified Owner email
  useEffect(() => {
    if (
      !ownerToken &&
      authToken &&
      currentUser &&
      ownerEmail &&
      currentUser.email.toLowerCase() === ownerEmail.toLowerCase()
    ) {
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

  if (!ownerToken) {
    return (
      <section className="mx-auto max-w-[1280px] px-6 py-14">
        <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-[#16141B] p-7 shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <div className="inline-flex items-center gap-2 text-xs text-[#E11D48] font-semibold">
              <Shield className="h-4 w-4" />
              <span>Owner Console</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Owner Console"
              className="rounded-lg p-1.5 text-[#A8A29E] hover:bg-white/5 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <h1 className="font-display text-2xl font-semibold text-[#F4F1EC]">Owner Sign In</h1>
          <p className="mt-1.5 text-xs text-[#A8A29E] leading-relaxed">
            Sign in with your Owner account password ({ownerEmail || 'registered owner email'}) or
            your Owner PIN to access UPI payments, host verification, and rates.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-[#0D0C10] p-1">
            <button
              type="button"
              onClick={() => {
                setLoginMethod('account');
                setAuthError(null);
              }}
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                loginMethod === 'account'
                  ? 'bg-[#1F1C26] text-white'
                  : 'text-[#A8A29E] hover:text-white'
              }`}
            >
              Owner Account
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMethod('pin');
                setAuthError(null);
              }}
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                loginMethod === 'pin'
                  ? 'bg-[#1F1C26] text-white'
                  : 'text-[#A8A29E] hover:text-white'
              }`}
            >
              Owner PIN
            </button>
          </div>

          {loginMethod === 'account' ? (
            <form onSubmit={handleAccountLogin} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="owner-email"
                  className="block text-xs font-medium text-[#E5E0D8] mb-1.5"
                >
                  Owner Email
                </label>
                <input
                  id="owner-email"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2.5 text-sm text-[#F4F1EC] focus:border-[#E11D48] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="owner-acct-pass"
                  className="block text-xs font-medium text-[#E5E0D8] mb-1.5"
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
                  className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2.5 text-sm text-[#F4F1EC] focus:border-[#E11D48] focus:outline-none"
                />
              </div>

              {authError && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-lg bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#BE123C] disabled:opacity-60 transition-colors"
              >
                {authLoading ? 'Verifying...' : 'Open Owner Dashboard'}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePinSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="owner-passcode"
                  className="block text-xs font-medium text-[#E5E0D8] mb-1.5"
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
                  placeholder="At least 6 characters"
                  className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2.5 text-sm text-[#F4F1EC] focus:border-[#E11D48] focus:outline-none"
                />
              </div>

              {authError && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading || configured === null}
                className="w-full rounded-lg bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#BE123C] disabled:opacity-60 transition-colors"
              >
                {authLoading
                  ? 'Verifying...'
                  : configured === false
                    ? 'Claim Owner Access'
                    : 'Open Owner Dashboard'}
              </button>
            </form>
          )}
        </div>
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

  const verificationLabel = (status?: HostVerificationStatus) => {
    if (status === 'verified') return { text: 'Verified Real Host', cls: 'text-emerald-400' };
    if (status === 'verifying') return { text: 'Verifying (In Review)', cls: 'text-amber-300' };
    if (status === 'rejected') return { text: 'Rejected', cls: 'text-rose-400' };
    return { text: 'Unverified', cls: 'text-[#A8A29E]' };
  };

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-8">
        <div>
          <p className="text-xs text-[#A8A29E] mb-2">Platform Administration</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EC]">
            Owner Dashboard
          </h1>
          <p className="mt-2 text-sm text-[#A8A29E]">
            Configure UPI & Scanner payments, verify female Hosts in real time, and control all call rates & coin packs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={loadingOverview}
            onClick={() => loadOverview(ownerToken)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#F4F1EC] hover:bg-white/10 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOwnerToken(null);
              onClose();
            }}
            className="rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white hover:bg-[#BE123C] transition-colors"
          >
            Exit Owner Mode
          </button>
        </div>
      </div>

      {/* 4-Column Metrics */}
      {m && (
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-6 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs text-[#A8A29E]">Gross Coin Sales</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#F4F1EC] tabular-nums">
              ₹{m.grossRevenueInr.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#A8A29E] tabular-nums">
              {m.totalRechargedCoins.toLocaleString()} coins sold · {m.pendingPaymentRequestsCount} UPI pending
            </p>
          </div>

          <div>
            <p className="text-xs text-[#A8A29E]">Platform {m.platformSharePercent}% Share</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
              {m.platformCommissionCoins.toLocaleString()} Coins
            </p>
            <p className="mt-1 text-xs text-[#A8A29E] tabular-nums">
              Host {m.hostSharePercent}% share: {m.hostShareCoins.toLocaleString()} coins
            </p>
          </div>

          <div>
            <p className="text-xs text-[#A8A29E]">Host Verification</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-amber-300 tabular-nums">
              {m.verifiedHosts} / {m.totalHosts} Verified
            </p>
            <p className="mt-1 text-xs text-[#A8A29E] tabular-nums">
              {m.verifyingHosts} awaiting verification · {m.onlineHosts} online
            </p>
          </div>

          <div>
            <p className="text-xs text-[#A8A29E]">Payouts & Calls</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#F4F1EC] tabular-nums">
              ₹{m.pendingPayoutsInr.toLocaleString()} Pending
            </p>
            <p className="mt-1 text-xs text-[#A8A29E] tabular-nums">
              {m.pendingPayoutsCount} payout reqs · {m.totalCalls} calls · {m.totalViewers} viewers
            </p>
          </div>
        </div>
      )}

      {actionNotice && (
        <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          {actionNotice}
        </div>
      )}
      {actionError && (
        <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {actionError}
        </div>
      )}

      {/* Segmented Tabs */}
      <div className="mt-8 flex flex-wrap items-center gap-1 rounded-lg bg-[#16141B] p-1 border border-white/10 w-fit">
        {(
          [
            {
              id: 'payments',
              label: `Payments & UPI (${overview?.metrics.pendingPaymentRequestsCount ?? 0})`,
            },
            {
              id: 'hosts',
              label: `Host Verification & Rates (${overview?.hosts.length ?? 0})`,
            },
            { id: 'rates', label: 'Rates & Coin Packs' },
            { id: 'payouts', label: `Payouts (${overview?.payouts.length ?? 0})` },
            { id: 'reports', label: `Reports (${overview?.reports.length ?? 0})` },
            { id: 'ledger', label: 'Ledger' },
            { id: 'security', label: hasPin ? 'Change PIN' : 'Set Owner PIN' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-[#E11D48] text-white'
                : 'text-[#A8A29E] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {/* 1. PAYMENTS, SCANNER & UPI TAB */}
        {subTab === 'payments' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 rounded-xl border border-white/10 bg-[#16141B] p-6">
              <form onSubmit={handleSavePaymentSettings} className="lg:col-span-7 space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E11D48]">
                  <QrCode className="h-4 w-4" />
                  <span>Owner UPI & QR Scanner Setup</span>
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#F4F1EC]">
                  Receive Coin Payments on Your UPI / Scanner
                </h2>
                <p className="text-xs text-[#A8A29E] leading-relaxed">
                  Add your UPI ID or upload your GPay / PhonePe / Paytm QR scanner image. When enabled, Viewers scan and pay you directly and submit their UTR number for your approval.
                </p>

                <label className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#0D0C10] px-4 py-3 text-xs font-medium text-[#F4F1EC] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={upiPaymentsEnabled}
                    onChange={(e) => setUpiPaymentsEnabled(e.target.checked)}
                    className="h-4 w-4 accent-[#E11D48]"
                  />
                  <span>
                    Enable UPI & Scanner Payments in Viewer Wallet (requires UTR approval to credit coins)
                  </span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="owner-upi-id"
                      className="block text-xs font-medium text-[#E5E0D8] mb-1.5"
                    >
                      Owner UPI ID
                    </label>
                    <input
                      id="owner-upi-id"
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="e.g. yourname@okicici"
                      className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2.5 font-mono text-sm text-[#F4F1EC] focus:border-[#E11D48] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="owner-payee-name"
                      className="block text-xs font-medium text-[#E5E0D8] mb-1.5"
                    >
                      Payee / Account Name
                    </label>
                    <input
                      id="owner-payee-name"
                      type="text"
                      value={payeeName}
                      onChange={(e) => setPayeeName(e.target.value)}
                      placeholder="Milaap Official"
                      className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2.5 text-sm text-[#F4F1EC] focus:border-[#E11D48] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="owner-payment-note"
                    className="block text-xs font-medium text-[#E5E0D8] mb-1.5"
                  >
                    Payment Instructions for Viewers
                  </label>
                  <textarea
                    id="owner-payment-note"
                    rows={2}
                    maxLength={300}
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2.5 text-xs text-[#F4F1EC] focus:border-[#E11D48] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#F4F1EC] hover:bg-white/10 transition-colors">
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
                      className="rounded-lg border border-rose-500/30 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/10"
                    >
                      Use Auto UPI QR Instead
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={savingPaymentSettings}
                  className="rounded-lg bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#BE123C] disabled:opacity-60 transition-colors"
                >
                  {savingPaymentSettings ? 'Saving Payment Setup...' : 'Save UPI & Scanner Setup'}
                </button>
              </form>

              <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#0D0C10] p-6 text-center">
                <p className="text-xs font-semibold text-[#E5E0D8] mb-3">
                  Live Viewer Scanner Preview
                </p>
                <UpiQrCode
                  upiId={upiId}
                  payeeName={payeeName}
                  scannerImageDataUrl={scannerImageDataUrl}
                  size={190}
                />
                <p className="mt-3 text-[11px] text-[#A8A29E] max-w-xs">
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
              <h3 className="font-display text-xl font-semibold text-[#F4F1EC] mb-3">
                Viewer UPI / Scanner Payment Requests
              </h3>
              <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#16141B]">
                {!overview || overview.paymentRequests.length === 0 ? (
                  <p className="p-8 text-center text-xs text-[#A8A29E]">
                    No UPI / Scanner coin payment submissions yet.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/10 text-[#A8A29E]">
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
                          <td className="px-4 py-3 text-[#A8A29E] whitespace-nowrap tabular-nums">
                            {new Date(pr.createdAt).toLocaleString()}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#F4F1EC]">{pr.userName}</p>
                            <p className="text-[11px] text-[#A8A29E]">{pr.userEmail}</p>
                          </td>
                          <td className="px-4 py-3 text-[#E5E0D8]">
                            {pr.packLabel} ({(pr.coins + pr.bonusCoins).toLocaleString()} coins)
                          </td>
                          <td className="px-4 py-3 font-mono text-right text-emerald-400 tabular-nums">
                            ₹{pr.amountInr}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#F4F1EC]">
                            {pr.utr}
                            {pr.note && (
                              <span className="block font-sans text-[11px] text-[#A8A29E]">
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
                                  className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                                >
                                  <Check className="h-3 w-3" />
                                  <span>Approve & Credit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handlePaymentRequestAction(pr.id, 'rejected')}
                                  className="rounded border border-white/15 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-white/5"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-[#A8A29E]">Reviewed</span>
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

        {/* 2. HOST VERIFICATION & PER-HOST RATES TAB */}
        {subTab === 'hosts' && overview && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#16141B] p-1 border border-white/10">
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
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      hostFilter === f.id
                        ? 'bg-[#1F1C26] text-white'
                        : 'text-[#A8A29E] hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <p className="text-xs text-[#A8A29E]">
                Online Gate:{' '}
                <strong className="text-[#F4F1EC]">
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
                    className="rounded-xl border border-white/10 bg-[#16141B] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="font-display text-lg font-semibold text-[#F4F1EC]">
                            {h.displayName}
                          </h3>
                          <span className={`text-xs font-semibold ${badge.cls}`}>
                            · {badge.text}
                          </span>
                          <span className="text-xs text-[#A8A29E]">
                            · {h.isOnline ? 'Online' : 'Offline'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#A8A29E]">
                          {h.city} · {h.languages.join(', ')}
                          {h.ownerEmail ? ` · Account: ${h.ownerEmail}` : ' · Featured Directory'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleVerifyHost(h.id, 'verifying')}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
                        >
                          <Clock className="h-3.5 w-3.5" />
                          <span>Verifying</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerifyHost(h.id, 'verified')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A84FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0070E0]"
                        >
                          <VerifiedBadge size="xs" />
                          <span>Verify Host</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerifyHost(h.id, 'rejected')}
                          className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => setInspectHostId(isInspecting ? null : h.id)}
                          className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#F4F1EC] hover:bg-white/10"
                        >
                          {isInspecting ? 'Hide Verification Details' : 'Inspect Docs & Rates'}
                        </button>
                        {h.isOnline && (
                          <button
                            type="button"
                            onClick={() => handleForceOffline(h.id)}
                            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#F4F1EC] hover:bg-white/5"
                          >
                            Set Offline
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveHost(h.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10"
                          title="Remove Host"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Quick Rate Row */}
                    <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-white/10 pt-4">
                      <div>
                        <label className="block text-[11px] text-[#A8A29E] mb-1">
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
                          className="w-28 rounded-lg border border-white/10 bg-[#0D0C10] px-3 py-1.5 font-mono text-xs text-[#F4F1EC] tabular-nums focus:border-[#E11D48] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#A8A29E] mb-1">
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
                          className="w-28 rounded-lg border border-white/10 bg-[#0D0C10] px-3 py-1.5 font-mono text-xs text-[#F4F1EC] tabular-nums focus:border-[#E11D48] focus:outline-none"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-[#E5E0D8] pb-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rateEdit.supportsVideo}
                          onChange={(e) =>
                            setHostRateEdits((prev) => ({
                              ...prev,
                              [h.id]: { ...rateEdit, supportsVideo: e.target.checked },
                            }))
                          }
                          className="h-4 w-4 accent-[#E11D48]"
                        />
                        <span>Video Enabled</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleUpdateHostRates(h.id)}
                        className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-[#F4F1EC] hover:bg-white/10"
                      >
                        Save Host Rates
                      </button>
                      <span className="ml-auto font-mono text-xs text-[#A8A29E] tabular-nums">
                        {h.totalCalls} calls · {(h.totalEarnedCoins || 0).toLocaleString()} coins earned
                      </span>
                    </div>

                    {/* Expanded Verification Inspection Drawer */}
                    {isInspecting && (
                      <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-5 rounded-xl border border-white/10 bg-[#0D0C10] p-4">
                        <div className="md:col-span-5">
                          <p className="text-xs font-semibold text-[#E5E0D8] mb-2">
                            Submitted Verification Photo / Selfie
                          </p>
                          {h.verificationDocDataUrl ? (
                            <img
                              src={h.verificationDocDataUrl}
                              alt={`${h.displayName} verification submission`}
                              className="max-h-60 w-full rounded-lg border border-white/10 object-contain bg-black"
                            />
                          ) : (
                            <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-white/10 text-xs text-[#A8A29E] px-4 text-center">
                              No verification photo uploaded yet by this host.
                            </div>
                          )}
                        </div>
                        <div className="md:col-span-7 space-y-3">
                          <div>
                            <p className="text-xs font-semibold text-[#E5E0D8]">
                              Host Verification Note
                            </p>
                            <p className="mt-1 text-xs text-[#A8A29E]">
                              {h.verificationNote || 'No verification note submitted yet.'}
                            </p>
                            {h.verificationSubmittedAt && (
                              <p className="mt-1 text-[11px] text-[#6B6661]">
                                Submitted: {new Date(h.verificationSubmittedAt).toLocaleString()}
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-[#E5E0D8] mb-1">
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
                              className="w-full rounded-lg border border-white/10 bg-[#16141B] px-3 py-2 text-xs text-[#F4F1EC] focus:border-[#E11D48] focus:outline-none"
                            />
                          </div>

                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleVerifyHost(h.id, 'verifying')}
                              className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
                            >
                              Keep Verifying
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVerifyHost(h.id, 'verified')}
                              className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              Approve Real Verification
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVerifyHost(h.id, 'rejected')}
                              className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10"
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

        {/* 3. GLOBAL RATES & COIN PACKS TAB */}
        {subTab === 'rates' && (
          <div className="space-y-8">
            <form
              onSubmit={handleSaveRateSettings}
              className="rounded-xl border border-white/10 bg-[#16141B] p-6 space-y-5"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E11D48]">
                <Sliders className="h-4 w-4" />
                <span>Platform Revenue Split, Payout Rate & Host Rate Limits</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8] mb-1.5">
                    Host Revenue Share (%)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={95}
                    value={hostSharePercent}
                    onChange={(e) => setHostSharePercent(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2 font-mono text-sm text-[#F4F1EC] tabular-nums focus:border-[#E11D48] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[#A8A29E]">
                    Platform keeps {Math.max(5, 100 - hostSharePercent)}% commission
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8] mb-1.5">
                    Host Payout Value (₹ per Coin)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min={0.1}
                    max={10}
                    value={coinToInrPayoutRate}
                    onChange={(e) => setCoinToInrPayoutRate(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2 font-mono text-sm text-[#F4F1EC] tabular-nums focus:border-[#E11D48] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[#A8A29E]">
                    100 coins = ₹{Math.round(100 * coinToInrPayoutRate)}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8] mb-1.5">
                    Min Payout Withdrawal (Coins)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={10000}
                    value={minPayoutCoins}
                    onChange={(e) => setMinPayoutCoins(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2 font-mono text-sm text-[#F4F1EC] tabular-nums focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8] mb-1.5">
                    Min Audio Coins/Min
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={minAudioRate}
                    onChange={(e) => setMinAudioRate(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3 py-2 font-mono text-sm text-[#F4F1EC] tabular-nums focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8] mb-1.5">
                    Max Audio Coins/Min
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    value={maxAudioRate}
                    onChange={(e) => setMaxAudioRate(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3 py-2 font-mono text-sm text-[#F4F1EC] tabular-nums focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8] mb-1.5">
                    Min Video Coins/Min
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={minVideoRate}
                    onChange={(e) => setMinVideoRate(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3 py-2 font-mono text-sm text-[#F4F1EC] tabular-nums focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8] mb-1.5">
                    Max Video Coins/Min
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={maxVideoRate}
                    onChange={(e) => setMaxVideoRate(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3 py-2 font-mono text-sm text-[#F4F1EC] tabular-nums focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#0D0C10] px-4 py-3 text-xs font-medium text-[#F4F1EC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireVerificationToGoOnline}
                  onChange={(e) => setRequireVerificationToGoOnline(e.target.checked)}
                  className="h-4 w-4 accent-[#E11D48]"
                />
                <span>
                  Require Owner Verification ("Verified Real Host") before a female Host can Go Online
                </span>
              </label>

              <button
                type="submit"
                disabled={savingRateSettings}
                className="rounded-lg bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#BE123C] disabled:opacity-60 transition-colors"
              >
                {savingRateSettings ? 'Saving Rates...' : 'Save Global Rate & Rule Settings'}
              </button>
            </form>

            {/* Coin Packs Setup */}
            <div className="rounded-xl border border-white/10 bg-[#16141B] p-6 space-y-6">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#F4F1EC]">
                  Viewer Coin Pack Pricing
                </h2>
                <p className="mt-1 text-xs text-[#A8A29E]">
                  Customize coin quantities, bonus coins, and ₹ price shown in the Viewer Wallet.
                </p>
              </div>

              <div className="space-y-3">
                {overview?.coinPacks.map((p) => {
                  const edited = editingPacks[p.id] || p;
                  return (
                    <div
                      key={p.id}
                      className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end rounded-lg border border-white/10 bg-[#0D0C10] p-4"
                    >
                      <div className="md:col-span-3">
                        <label className="block text-[11px] text-[#A8A29E] mb-1">Pack Name</label>
                        <input
                          type="text"
                          value={edited.label}
                          onChange={(e) =>
                            setEditingPacks((prev) => ({
                              ...prev,
                              [p.id]: { ...edited, label: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-white/10 bg-[#16141B] px-3 py-1.5 text-xs text-[#F4F1EC]"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] text-[#A8A29E] mb-1">Coins</label>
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
                          className="w-full rounded-lg border border-white/10 bg-[#16141B] px-3 py-1.5 font-mono text-xs text-[#F4F1EC] tabular-nums"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] text-[#A8A29E] mb-1">Bonus</label>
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
                          className="w-full rounded-lg border border-white/10 bg-[#16141B] px-3 py-1.5 font-mono text-xs text-[#F4F1EC] tabular-nums"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] text-[#A8A29E] mb-1">Price (₹)</label>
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
                          className="w-full rounded-lg border border-white/10 bg-[#16141B] px-3 py-1.5 font-mono text-xs text-[#F4F1EC] tabular-nums"
                        />
                      </div>
                      <div className="md:col-span-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveCoinPack(edited)}
                          className="flex-1 rounded-lg bg-[#E11D48] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#BE123C]"
                        >
                          Save Pack
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoinPack(p.id)}
                          className="rounded-lg border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-500/10"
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
                  <label className="block text-[11px] text-[#A8A29E] mb-1">New Pack Name</label>
                  <input
                    type="text"
                    required
                    value={newPackLabel}
                    onChange={(e) => setNewPackLabel(e.target.value)}
                    placeholder="e.g. Weekend Pack"
                    className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3 py-1.5 text-xs text-[#F4F1EC]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-[#A8A29E] mb-1">Coins</label>
                  <input
                    type="number"
                    min={10}
                    required
                    value={newPackCoins}
                    onChange={(e) => setNewPackCoins(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3 py-1.5 font-mono text-xs text-[#F4F1EC] tabular-nums"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-[#A8A29E] mb-1">Bonus</label>
                  <input
                    type="number"
                    min={0}
                    value={newPackBonus}
                    onChange={(e) => setNewPackBonus(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3 py-1.5 font-mono text-xs text-[#F4F1EC] tabular-nums"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-[#A8A29E] mb-1">Price (₹)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newPackPrice}
                    onChange={(e) => setNewPackPrice(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3 py-1.5 font-mono text-xs text-[#F4F1EC] tabular-nums"
                  />
                </div>
                <div className="md:col-span-3">
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#F4F1EC] hover:bg-white/10"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Coin Pack</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 4. HOST PAYOUTS TAB */}
        {subTab === 'payouts' && (
          <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#16141B]">
            {!overview || overview.payouts.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#A8A29E]">
                No host payout requests submitted yet.
              </p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[#A8A29E]">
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
                      <td className="px-4 py-3 text-[#A8A29E] whitespace-nowrap tabular-nums">
                        {new Date(p.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#F4F1EC]">{p.hostName}</td>
                      <td className="px-4 py-3 text-[#E5E0D8]">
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
                              className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                            >
                              <Check className="h-3 w-3" />
                              <span>Mark Paid</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePayoutAction(p.id, 'rejected')}
                              className="rounded border border-white/15 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-white/5"
                            >
                              Reject & Refund
                            </button>
                          </div>
                        ) : (
                          <span className="text-[#A8A29E]">Settled</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* 5. SAFETY REPORTS TAB */}
        {subTab === 'reports' && overview && (
          <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#16141B]">
            {overview.reports.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#A8A29E]">
                No safety reports have been submitted.
              </p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[#A8A29E]">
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
                      <td className="px-4 py-3 text-[#A8A29E] whitespace-nowrap tabular-nums">
                        {new Date(r.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#E5E0D8]">{r.targetHostId}</td>
                      <td className="px-4 py-3 text-[#F4F1EC]">
                        <strong>{r.reason}</strong> — {r.details}
                      </td>
                      <td className="px-4 py-3 capitalize">{r.status || 'open'}</td>
                      <td className="px-4 py-3 text-right">
                        {r.status !== 'resolved' ? (
                          <button
                            type="button"
                            onClick={() => handleResolveReport(r.id)}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            Resolve
                          </button>
                        ) : (
                          <span className="text-[#A8A29E]">Closed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* 6. CALLS & LEDGER TAB */}
        {subTab === 'ledger' && overview && (
          <div className="space-y-6">
            <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#16141B]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[#A8A29E]">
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
                      <td colSpan={4} className="p-8 text-center text-[#A8A29E]">
                        No transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    overview.transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="px-4 py-3 text-[#A8A29E] whitespace-nowrap tabular-nums">
                          {new Date(tx.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-[#F4F1EC]">{tx.description}</td>
                        <td className="px-4 py-3 font-mono text-[#A8A29E]">{tx.referenceId}</td>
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
          </div>
        )}

        {/* 7. SECURITY / PIN TAB */}
        {subTab === 'security' && (
          <div className="max-w-md rounded-xl border border-white/10 bg-[#16141B] p-6">
            <h2 className="font-display text-xl font-semibold text-[#F4F1EC]">
              {hasPin ? 'Change Owner PIN / Passcode' : 'Set Owner PIN / Passcode'}
            </h2>
            <p className="mt-1 text-xs text-[#A8A29E]">
              Choose a new 6+ character PIN to use anytime on the Owner PIN login tab.
            </p>
            <form onSubmit={handleChangePasscode} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="new-owner-pin"
                  className="block text-xs font-medium text-[#E5E0D8] mb-1.5"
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
                  className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2.5 text-sm text-[#F4F1EC] focus:border-[#E11D48] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-owner-pin"
                  className="block text-xs font-medium text-[#E5E0D8] mb-1.5"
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
                  className="w-full rounded-lg border border-white/10 bg-[#0D0C10] px-3.5 py-2.5 text-sm text-[#F4F1EC] focus:border-[#E11D48] focus:outline-none"
                />
              </div>

              {pinError && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {pinError}
                </p>
              )}

              <button
                type="submit"
                disabled={pinSaving}
                className="w-full rounded-lg bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#BE123C] disabled:opacity-60 transition-colors"
              >
                {pinSaving ? 'Saving PIN...' : 'Save Owner PIN'}
              </button>
            </form>
          </div>
        )}
      </div>
    </section>
  );
};

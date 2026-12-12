import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Coins, Heart, MessageCircle, Radio, Search, Users, Video } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { AuthModal } from './components/AuthModal';
import { BottomTabBar } from './components/BottomTabBar';
import { CallbackModal } from './components/CallbackModal';
import { CallsHubView } from './components/CallsHubView';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { ChatHubView } from './components/ChatHubView';
import { HeroSection } from './components/HeroSection';
import { HostCard } from './components/HostCard';
import { HostDetailModal } from './components/HostDetailModal';
import { HostEarningsView } from './components/HostEarningsView';
import { HostStudioView } from './components/HostStudioView';
import { LiveCallRoom, LiveCallState, WebRtcSignalEvent } from './components/LiveCallRoom';
import { MembershipShowcase } from './components/MembershipShowcase';
import { OwnerDashboardView } from './components/OwnerDashboardView';
import { ReportModal } from './components/ReportModal';
import { SafetyView } from './components/SafetyView';
import {
  TELEGRAM_SUPPORT_HANDLE,
  TELEGRAM_SUPPORT_URL,
  TelegramSupportModal,
} from './components/TelegramSupportModal';
import { ActiveTab, TopBar } from './components/TopBar';
import { VerifiedBadge } from './components/VerifiedBadge';
import { WalletView } from './components/WalletView';
import {
  CallbackRequest,
  CallMode,
  CallRecord,
  ChatMessage,
  CoinPack,
  CoinPaymentRequest,
  DirectMessage,
  HostProfile,
  MembershipPlan,
  OwnerHostRecord,
  PayoutRequest,
  PlatformSettings,
  PublicUser,
  ViewerTask,
  WalletTransaction,
} from './types';

export default function App() {
  const [ownerMode, setOwnerMode] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.pathname === '/owner'
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('milaap_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'dark';
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>('discover');
  const [hosts, setHosts] = useState<HostProfile[]>([]);
  const [coinPacks, setCoinPacks] = useState<CoinPack[]>([]);
  const [membershipPlans, setMembershipPlans] = useState<MembershipPlan[]>([]);
  const [membershipHeroPosterUrl, setMembershipHeroPosterUrl] = useState<string>('');
  const [ownerSetupOpen, setOwnerSetupOpen] = useState<boolean>(false);
  const [viewerTasks, setViewerTasks] = useState<ViewerTask[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);

  // Auth & private account state (token held strictly in React memory)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [myHostProfile, setMyHostProfile] = useState<OwnerHostRecord | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [callbacks, setCallbacks] = useState<CallbackRequest[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [paymentRequests, setPaymentRequests] = useState<CoinPaymentRequest[]>([]);
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [claimedTaskIds, setClaimedTaskIds] = useState<string[]>([]);
  const [selectedChatPeerId, setSelectedChatPeerId] = useState<string | null>(null);
  const [unreadChatsCount, setUnreadChatsCount] = useState(0);

  // Discovery filters & favorites
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'online' | 'video' | 'saved'>('all');
  const [languageFilter, setLanguageFilter] = useState<string>('All');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [favoriteHostIds, setFavoriteHostIds] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = window.localStorage.getItem('milaap_favorites');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        // ignore storage errors
      }
    }
    return [];
  });

  // Modals & notifications
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [selectedHost, setSelectedHost] = useState<HostProfile | null>(null);
  const [callbackTarget, setCallbackTarget] = useState<HostProfile | null>(null);
  const [reportTarget, setReportTarget] = useState<HostProfile | null>(null);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Live WebSocket & Call state
  const [wsConnected, setWsConnected] = useState(false);
  const [liveCall, setLiveCall] = useState<LiveCallState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const userRef = useRef<PublicUser | null>(null);
  const activeTabRef = useRef<ActiveTab>('discover');
  const signalHandlerRef = useRef<((ev: WebRtcSignalEvent) => void) | null>(null);
  const directoryRef = useRef<HTMLElement | null>(null);

  const isHostAccount = Boolean(user && user.gender === 'female' && user.role === 'host');

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    activeTabRef.current = activeTab;
    if (activeTab === 'chats') {
      setUnreadChatsCount(0);
    }
  }, [activeTab]);

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    try {
      window.localStorage.setItem('milaap_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 5000);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const fetchBootstrap = useCallback(async () => {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const res = await fetch('/api/bootstrap');
        if (res.ok) {
          const data = await res.json();
          setHosts(data.hosts || []);
          setCoinPacks(data.coinPacks || []);
          setMembershipPlans(data.membershipPlans || []);
          if (typeof data.membershipHeroPosterUrl === 'string') {
            setMembershipHeroPosterUrl(data.membershipHeroPosterUrl);
          }
          setOwnerSetupOpen(Boolean(data.ownerSetupOpen));
          setViewerTasks(data.viewerTasks || []);
          if (data.settings) setSettings(data.settings);
          setLoadingBootstrap(false);
          return;
        }
      } catch {
        // retry once after short delay
      }
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 700));
      }
    }
    setLoadingBootstrap(false);
  }, []);

  useEffect(() => {
    fetchBootstrap();
  }, [fetchBootstrap]);

  // Track real session visit and PWA app installation events
  useEffect(() => {
    try {
      if (!window.sessionStorage.getItem('milaap_visit_counted')) {
        window.sessionStorage.setItem('milaap_visit_counted', '1');
        fetch('/api/analytics/visit', { method: 'POST' }).catch(() => {});
      }
    } catch {
      // ignore sessionStorage restrictions
    }

    const handleAppInstalled = () => {
      fetch('/api/analytics/install', { method: 'POST' }).catch(() => {});
    };
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => window.removeEventListener('appinstalled', handleAppInstalled);
  }, []);

  const clearSessionState = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setMyHostProfile(null);
    setTransactions([]);
    setCalls([]);
    setCallbacks([]);
    setPayouts([]);
    setPaymentRequests([]);
    setDirectMessages([]);
    setClaimedTaskIds([]);
    setSelectedChatPeerId(null);
    setUnreadChatsCount(0);
    setLiveCall(null);
    setActiveTab('discover');
  }, []);

  const refreshMe = useCallback(
    async (token: string) => {
      try {
        const res = await fetch('/api/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          clearSessionState();
          showToast('Your session expired. Please sign in again.');
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        setUser(data.user);
        setMyHostProfile(data.myHostProfile);
        setTransactions(data.transactions || []);
        setCalls(data.calls || []);
        setCallbacks(data.callbacks || []);
        setPayouts(data.payouts || []);
        setPaymentRequests(data.paymentRequests || []);
        setDirectMessages(data.directMessages || []);
        setClaimedTaskIds(data.claimedTaskIds || []);
      } catch {
        // transient network error; keep existing state
      }
    },
    [clearSessionState, showToast]
  );

  // Resilient WebSocket connection with client heartbeat & automatic reconnect
  useEffect(() => {
    if (!authToken) {
      wsRef.current?.close();
      wsRef.current = null;
      setWsConnected(false);
      return;
    }

    let disposed = false;
    let reconnectAttempt = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        reconnectAttempt = 0;
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'auth', token: authToken }));
        }
        if (pingTimer) clearInterval(pingTimer);
        pingTimer = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 20000);
      };

    ws.onmessage = (event) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(event.data as string) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = data.type as string;

      if (type === 'pong') return;

      if (type === 'auth:ok') {
        setWsConnected(true);
        if (Array.isArray(data.hosts)) {
          setHosts(data.hosts as HostProfile[]);
        }
      } else if (type === 'hosts:updated') {
        if (Array.isArray(data.hosts)) {
          const nextHosts = data.hosts as HostProfile[];
          setHosts(nextHosts);
          setMyHostProfile((prev) =>
            prev ? nextHosts.find((h) => h.id === prev.id) || prev : null
          );
        }
      } else if (type === 'settings:updated') {
        if (data.settings) setSettings(data.settings as PlatformSettings);
        if (Array.isArray(data.coinPacks)) setCoinPacks(data.coinPacks as CoinPack[]);
        if (Array.isArray(data.viewerTasks)) setViewerTasks(data.viewerTasks as ViewerTask[]);
      } else if (type === 'wallet:updated') {
        const bal = Number(data.coinBalance);
        setUser((prev) => (prev ? { ...prev, coinBalance: bal } : prev));
        if (authToken) refreshMe(authToken);
      } else if (type === 'callback:new') {
        const cb = data.callback as CallbackRequest;
        setCallbacks((prev) => [cb, ...prev]);
        showToast(`New callback request from ${cb.requesterName}`);
      } else if (type === 'call:error') {
        showToast(String(data.error || 'Unable to connect call.'));
      } else if (type === 'call:ringing') {
        setChatMessages([]);
        setLiveCall({
          phase: 'ringing',
          callId: String(data.callId),
          role: 'caller',
          peerName: String(data.hostName),
          mode: (data.mode as CallMode) || 'audio',
          ratePerMin: Number(data.ratePerMin),
          elapsedSeconds: 0,
          coinsChargedOrEarned: 0,
          coinBalance: userRef.current?.coinBalance ?? 0,
        });
      } else if (type === 'call:incoming') {
        setChatMessages([]);
        setLiveCall({
          phase: 'incoming',
          callId: String(data.callId),
          role: 'host',
          peerName: String(data.callerName),
          mode: (data.mode as CallMode) || 'audio',
          ratePerMin: Number(data.ratePerMin),
          elapsedSeconds: 0,
          coinsChargedOrEarned: 0,
          coinBalance: userRef.current?.coinBalance ?? 0,
        });
      } else if (type === 'call:accepted') {
        const role = data.role === 'host' ? 'host' : 'caller';
        const balance =
          role === 'caller' ? Number(data.callerBalance) : Number(data.hostBalance);
        const chargedOrEarned =
          role === 'caller'
            ? Number(data.totalCoinsCharged)
            : Number(data.hostEarnedCoins);

        setUser((prev) => (prev ? { ...prev, coinBalance: balance } : prev));
        setLiveCall({
          phase: 'active',
          callId: String(data.callId),
          role,
          peerName: role === 'caller' ? String(data.hostName) : String(data.callerName),
          mode: (data.mode as CallMode) || 'audio',
          ratePerMin: Number(data.ratePerMin),
          elapsedSeconds: 0,
          coinsChargedOrEarned: chargedOrEarned,
          coinBalance: balance,
        });
      } else if (type === 'call:tick') {
        const elapsed = Number(data.elapsedSeconds);
        const bal = Number(data.coinBalance);
        setUser((prev) => (prev ? { ...prev, coinBalance: bal } : prev));
        setLiveCall((prev) => {
          if (!prev || prev.callId !== data.callId) return prev;
          const amount =
            prev.role === 'caller'
              ? Number(data.totalCoinsCharged ?? prev.coinsChargedOrEarned)
              : Number(data.hostEarnedCoins ?? prev.coinsChargedOrEarned);
          return {
            ...prev,
            elapsedSeconds: elapsed,
            coinBalance: bal,
            coinsChargedOrEarned: amount,
          };
        });
      } else if (type === 'call:ended') {
        const reason = String(data.reason || 'completed');
        const bal = Number(data.coinBalance);
        setUser((prev) => (prev ? { ...prev, coinBalance: bal } : prev));
        setLiveCall(null);
        setChatMessages([]);
        if (reason === 'insufficient_balance') {
          showToast('Call ended because coin balance reached zero.');
        } else if (reason === 'declined') {
          showToast('The host declined the call.');
        } else if (reason === 'peer_disconnected') {
          showToast('Call ended because the other participant disconnected.');
        } else {
          showToast('Call ended and settled to your ledger.');
        }
        refreshMe(authToken);
      } else if (type === 'call:chat') {
        const msg = data.message as ChatMessage;
        setChatMessages((prev) => [...prev, msg]);
      } else if (type === 'dm:new') {
        const msg = data.message as DirectMessage;
        setDirectMessages((prev) =>
          prev.some((existing) => existing.id === msg.id) ? prev : [...prev, msg]
        );
        if (msg.senderId !== userRef.current?.id) {
          if (activeTabRef.current !== 'chats') {
            setUnreadChatsCount((c) => c + 1);
          }
          showToast(`New message from ${msg.senderName}`);
        }
      } else if (
        type === 'webrtc:offer' ||
        type === 'webrtc:answer' ||
        type === 'webrtc:ice'
      ) {
        signalHandlerRef.current?.({
          type,
          callId: String(data.callId),
          payload: data.payload,
        });
      }
    };

      ws.onerror = () => {
        // handled by onclose reconnect
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (pingTimer) {
          clearInterval(pingTimer);
          pingTimer = null;
        }
        if (wsRef.current === ws) {
          wsRef.current = null;
        }
        if (!disposed) {
          reconnectAttempt += 1;
          const delayMs = Math.min(1500 * reconnectAttempt, 6000);
          reconnectTimer = setTimeout(connect, delayMs);
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pingTimer) clearInterval(pingTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [authToken, refreshMe, showToast]);

  const handleAuthenticated = async (
    token: string,
    loggedUser: PublicUser,
    becameOwner?: boolean
  ) => {
    setAuthToken(token);
    setUser(loggedUser);
    setAuthModalOpen(false);
    if (becameOwner || loggedUser.isOwner) {
      setOwnerSetupOpen(false);
      showToast(
        'Welcome! This account is now bound as the Platform Owner. Open Owner Console anytime from the footer.'
      );
    }
    if (loggedUser.gender === 'female' && loggedUser.role === 'host') {
      setActiveTab('desk');
    } else {
      setActiveTab('discover');
    }
    await refreshMe(token);
  };

  const handleSignOut = () => {
    clearSessionState();
  };

  const handleChatHost = (host: HostProfile) => {
    setSelectedHost(null);
    if (!authToken || !user) {
      setAuthModalOpen(true);
      return;
    }
    setSelectedChatPeerId(host.ownerUserId);
    setOwnerMode(false);
    setActiveTab('chats');
  };

  const handleSendDirectMessage = async (peerUserId: string, text: string) => {
    if (!authToken) {
      setAuthModalOpen(true);
      return;
    }
    const res = await fetch(`/api/chats/${encodeURIComponent(peerUserId)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to send message.');
    const msg = data.message as DirectMessage;
    setDirectMessages((prev) =>
      prev.some((existing) => existing.id === msg.id) ? prev : [...prev, msg]
    );
  };

  const handleInstantMatch = () => {
    const liveCandidate = hosts.find(
      (h) => h.isOnline && !h.isBusy && (!user || h.ownerUserId !== user.id)
    );
    if (!liveCandidate) {
      directoryRef.current?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    setSelectedHost(liveCandidate);
  };

  const handleStartCall = (host: HostProfile, mode: CallMode) => {
    if (!authToken || !user) {
      setAuthModalOpen(true);
      return;
    }
    const rate = mode === 'video' ? host.videoRatePerMin : host.audioRatePerMin;
    if (user.coinBalance < rate) {
      showToast(`Need at least ${rate} coins for 1 minute. Opening your Wallet.`);
      setSelectedHost(null);
      setActiveTab('wallet');
      return;
    }
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      showToast('Live call server is connecting. Please try again in a moment.');
      return;
    }
    setSelectedHost(null);
    wsRef.current.send(
      JSON.stringify({
        type: 'call:initiate',
        hostId: host.id,
        mode,
      })
    );
  };

  const handleClaimTask = async (taskId: string) => {
    if (!authToken) {
      setAuthModalOpen(true);
      return;
    }
    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}/claim`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Unable to claim task reward.');
    setUser(data.user);
    setTransactions((prev) => [data.transaction, ...prev]);
    setClaimedTaskIds(data.claimedTaskIds || []);
  };

  const handleTopUp = async (packId: string) => {
    if (!authToken) {
      setAuthModalOpen(true);
      return;
    }
    const res = await fetch('/api/wallet/topup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ packId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Top-up failed.');
    setUser(data.user);
    setTransactions((prev) => [data.transaction, ...prev]);
  };

  const handleSubmitUpiPayment = async (payload: {
    packId: string;
    utr: string;
    note: string;
  }) => {
    if (!authToken) {
      setAuthModalOpen(true);
      return;
    }
    const res = await fetch('/api/wallet/payment-requests', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to submit UPI payment.');
    setPaymentRequests((prev) => [data.paymentRequest, ...prev]);
  };

  const handleSubscribeMembership = async (payload: {
    tierId: MembershipPlan['id'];
    utr?: string;
    note?: string;
  }) => {
    if (!authToken) {
      setAuthModalOpen(true);
      return;
    }
    const res = await fetch('/api/membership/subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Unable to process membership.');
    if (data.pending && data.paymentRequest) {
      setPaymentRequests((prev) => [data.paymentRequest, ...prev]);
      showToast('VIP Membership payment submitted for Owner verification.');
    } else if (data.user) {
      setUser(data.user);
      if (data.transaction) {
        setTransactions((prev) => [data.transaction, ...prev]);
      }
      showToast(`${data.user.membershipTier?.toUpperCase()} VIP Membership is now active!`);
    }
  };

  const handleSaveHostProfile = async (payload: {
    displayName: string;
    city: string;
    headline: string;
    bio: string;
    languages: string[];
    topics: string[];
    audioRatePerMin: number;
    videoRatePerMin: number;
    supportsVideo: boolean;
  }) => {
    if (!authToken) return;
    const res = await fetch('/api/hosts/profile', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Unable to save host profile.');
    setUser(data.user);
    setMyHostProfile(data.hostProfile);
    setHosts(data.hosts);
  };

  const handleSubmitVerification = async (payload: {
    verificationNote: string;
    verificationDocDataUrl?: string | null;
  }) => {
    if (!authToken) return;
    const res = await fetch('/api/hosts/verification', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Unable to submit verification.');
    setMyHostProfile(data.hostProfile);
    setHosts(data.hosts);
  };

  const handleToggleOnline = async (nextOnline: boolean) => {
    if (!authToken) return;
    const res = await fetch('/api/hosts/status', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ isOnline: nextOnline }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Unable to update availability.');
    setMyHostProfile(data.hostProfile);
    setHosts(data.hosts);
  };

  const handleRequestPayout = async (payload: {
    amountCoins: number;
    method: 'upi' | 'bank';
    destination: string;
  }) => {
    if (!authToken) return;
    const res = await fetch('/api/payouts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Unable to request payout.');
    setUser(data.user);
    setPayouts((prev) => [data.payout, ...prev]);
    setTransactions((prev) => [data.transaction, ...prev]);
  };

  const handleRequestCallback = (host: HostProfile) => {
    if (!authToken) {
      setAuthModalOpen(true);
      return;
    }
    setSelectedHost(null);
    setCallbackTarget(host);
  };

  const handleSubmitCallback = async (payload: {
    hostId: string;
    mode: CallMode;
    preferredTime: string;
    note: string;
  }) => {
    if (!authToken) return;
    const res = await fetch('/api/callbacks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to schedule callback.');
    setCallbacks((prev) => [data.callback, ...prev]);
    showToast(`Callback request sent to ${data.callback.hostName}.`);
  };

  const handleSubmitReport = async (payload: {
    targetHostId: string;
    reason: string;
    details: string;
  }) => {
    if (!authToken) {
      setAuthModalOpen(true);
      return;
    }
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      showToast('Safety report submitted. Thank you for helping keep Milaap respectful.');
    }
  };

  const handleChangePassword = async (payload: {
    currentPassword: string;
    newPassword: string;
  }) => {
    if (!authToken) {
      throw new Error('Please sign in first.');
    }
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Unable to update password.');
    }
    showToast('Your account password has been reset successfully.');
  };

  const handleToggleFavorite = (hostId: string) => {
    setFavoriteHostIds((prev) => {
      const next = prev.includes(hostId)
        ? prev.filter((id) => id !== hostId)
        : [...prev, hostId];
      try {
        window.localStorage.setItem('milaap_favorites', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const availableLanguages = useMemo(() => {
    const langs = new Set<string>(['All']);
    hosts.forEach((h) => h.languages.forEach((l) => langs.add(l)));
    return Array.from(langs);
  }, [hosts]);

  const availableTopics = useMemo(() => {
    const topics = new Set<string>(['All']);
    hosts.forEach((h) => h.topics.forEach((t) => topics.add(t)));
    return Array.from(topics).slice(0, 8);
  }, [hosts]);

  const filteredHosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hosts
      .filter((h) => {
        if (availabilityFilter === 'online' && !h.isOnline) return false;
        if (availabilityFilter === 'video' && !h.supportsVideo) return false;
        if (availabilityFilter === 'saved' && !favoriteHostIds.includes(h.id)) return false;
        if (languageFilter !== 'All' && !h.languages.includes(languageFilter)) return false;
        if (topicFilter !== 'All' && !h.topics.includes(topicFilter)) return false;
        if (q) {
          const haystack = `${h.displayName} ${h.city} ${h.headline} ${h.topics.join(' ')} ${h.languages.join(' ')}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.isOnline) - Number(a.isOnline));
  }, [hosts, availabilityFilter, languageFilter, topicFilter, searchQuery, favoriteHostIds]);

  const onlineCount = useMemo(() => hosts.filter((h) => h.isOnline).length, [hosts]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen flex flex-col text-[#F5F5F7] overflow-x-hidden">
        {/* Dynamic Ambient Liquid Aura Layer for iOS Glass Refraction */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="ios-ambient-orb-a absolute -top-28 -left-24 h-[360px] w-[360px] rounded-full bg-[#FF2D55]/14 blur-[110px]" />
          <div className="ios-ambient-orb-b absolute top-[28%] -right-24 h-[340px] w-[340px] rounded-full bg-[#7C3AED]/14 blur-[115px]" />
          <div className="ios-ambient-orb-a absolute bottom-0 left-[22%] h-[280px] w-[280px] rounded-full bg-[#0EA5E9]/10 blur-[110px]" />
        </div>

        <TopBar
          isHostAccount={isHostAccount}
          onSelectTab={(tab) => {
            setOwnerMode(false);
            setActiveTab(tab);
          }}
          user={user}
          myHostProfile={myHostProfile}
          onOpenAuth={() => setAuthModalOpen(true)}
          onToggleHostOnline={() => {
            if (myHostProfile) {
              handleToggleOnline(!myHostProfile.isOnline).catch((err) =>
                showToast(err instanceof Error ? err.message : 'Unable to toggle online status.')
              );
            }
          }}
          onOpenSupport={() => setSupportModalOpen(true)}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        />

        <AnimatePresence>
          {toastMessage && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="mx-auto mt-4 w-full max-w-[1280px] px-5 sm:px-6"
            >
              <div className="ios-glass flex items-center justify-between rounded-2xl px-4 py-3 text-xs text-[#F5F5F7]">
                <span>{toastMessage}</span>
                <button
                  type="button"
                  onClick={() => setToastMessage(null)}
                  className="text-[#9A9AA4] hover:text-white ml-4"
                >
                  Dismiss
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1">
          {ownerMode ? (
            <motion.div
              key="owner-mode"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              <OwnerDashboardView
                authToken={authToken}
                currentUser={user}
                onClose={() => setOwnerMode(false)}
                onHostsChanged={fetchBootstrap}
              />
            </motion.div>
          ) : (
            <motion.div
              key={`${isHostAccount ? 'host' : 'viewer'}-${activeTab}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
                {!isHostAccount && activeTab === 'discover' && (
                  <>
                    <HeroSection
                      hosts={hosts}
                      onlineCount={onlineCount}
                      isSignedIn={Boolean(user)}
                      onSelectStoryHost={setSelectedHost}
                      onChatHost={handleChatHost}
                      onCallHost={handleStartCall}
                      onInstantMatch={handleInstantMatch}
                      onOpenChats={() => {
                        setOwnerMode(false);
                        setActiveTab('chats');
                      }}
                      onSignInClick={() => setAuthModalOpen(true)}
                    />

                    <section ref={directoryRef} className="mx-auto max-w-[1280px] px-5 sm:px-6 pb-12">
                      {/* Visitor Welcome & Platform Perks Strip */}
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                        className="ios-glass ios-glass-interactive mb-8 grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-[24px] p-4 sm:p-5"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FF2D55]/15 text-[#FF2D55]">
                            <Coins className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-[#F5F5F7]">50 Free Welcome Coins</p>
                            <p className="text-[11px] text-[#9A9AA4]">Instant bonus on free sign-up</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/15">
                            <VerifiedBadge size="md" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-[#F5F5F7]">Blue-Tick Verified Creators</p>
                            <p className="text-[11px] text-[#9A9AA4]">Real selfie-checked hosts only</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-400">
                            <MessageCircle className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-[#F5F5F7]">Chat First, Call Anytime</p>
                            <p className="text-[11px] text-[#9A9AA4]">Text free, pay only for live minutes</p>
                          </div>
                        </div>
                      </motion.div>

                      <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
                        <div>
                          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F5F7]">
                            Live Creators & Chat Rooms
                          </h2>
                          <p className="mt-1 text-xs text-[#9A9AA4]">
                            Message anyone first or connect live over audio and video.
                          </p>
                        </div>

                        {/* iOS Control Center Filter Strip */}
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9A9AA4]" />
                            <input
                              type="search"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="Search name, city, topic..."
                              className="ios-glass-control w-56 rounded-[15px] py-2.5 pl-8 pr-3 text-xs text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                            />
                          </div>

                          <div className="ios-glass-control flex items-center gap-1 rounded-[16px] p-1 overflow-x-auto">
                            {(
                              [
                                { id: 'all', label: 'All', icon: Users },
                                { id: 'online', label: `Online (${onlineCount})`, icon: Radio },
                                { id: 'video', label: 'Video', icon: Video },
                                { id: 'saved', label: `Saved (${favoriteHostIds.length})`, icon: Heart },
                              ] as const
                            ).map((seg) => {
                              const SegIcon = seg.icon;
                              const isSelected = availabilityFilter === seg.id;
                              return (
                                <motion.button
                                  key={seg.id}
                                  type="button"
                                  whileTap={{ scale: 0.94 }}
                                  onClick={() => setAvailabilityFilter(seg.id)}
                                  className={`relative inline-flex min-h-[34px] items-center gap-1.5 rounded-[12px] px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                                    isSelected ? 'text-white' : 'text-[#9A9AA4] hover:text-white'
                                  }`}
                                >
                                  {isSelected && (
                                    <motion.span
                                      layoutId="ios-filter-pill"
                                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                                      className="absolute inset-0 rounded-[12px] bg-[#FF2D55] shadow-md shadow-[#FF2D55]/30"
                                    />
                                  )}
                                  <motion.span
                                    animate={{
                                      scale: isSelected ? 1.12 : 0.95,
                                      rotate: isSelected ? 0 : -6,
                                    }}
                                    transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                                    className="relative z-10 flex items-center"
                                  >
                                    <SegIcon className="h-3.5 w-3.5" />
                                  </motion.span>
                                  <span className="relative z-10">{seg.label}</span>
                                </motion.button>
                              );
                            })}
                          </div>

                          <select
                            aria-label="Filter by language"
                            value={languageFilter}
                            onChange={(e) => setLanguageFilter(e.target.value)}
                            className="ios-glass-control rounded-[15px] px-3.5 py-2.5 text-xs text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                          >
                            {availableLanguages.map((lang) => (
                              <option key={lang} value={lang}>
                                {lang === 'All' ? 'All Languages' : lang}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Topic Vibe Selector Strip */}
                      {availableTopics.length > 1 && (
                        <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1">
                          {availableTopics.map((topic) => {
                            const active = topicFilter === topic;
                            return (
                              <motion.button
                                key={topic}
                                type="button"
                                whileTap={{ scale: 0.94 }}
                                onClick={() => setTopicFilter(topic)}
                                className={`shrink-0 rounded-[14px] px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                                  active
                                    ? 'bg-[#FF2D55]/22 text-[#FF2D55] border border-[#FF2D55]/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                                    : 'ios-glass-control text-[#9A9AA4] hover:text-white'
                                }`}
                              >
                                {topic === 'All' ? 'All Vibes' : topic}
                              </motion.button>
                            );
                          })}
                        </div>
                      )}

                      {loadingBootstrap ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {[1, 2, 3].map((n) => (
                            <div
                              key={n}
                              className="ios-glass h-[460px] rounded-[24px]"
                            />
                          ))}
                        </div>
                      ) : filteredHosts.length === 0 ? (
                        <div className="ios-glass rounded-[24px] p-12 text-center">
                          <p className="text-sm text-[#9A9AA4]">
                            {availabilityFilter === 'saved'
                              ? 'No saved creators yet. Tap the heart icon on any creator card to bookmark them.'
                              : 'No hosts match your current filter.'}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setAvailabilityFilter('all');
                              setLanguageFilter('All');
                              setTopicFilter('All');
                              setSearchQuery('');
                            }}
                            className="mt-4 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10"
                          >
                            Reset Filters
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {filteredHosts.map((host, idx) => (
                            <HostCard
                              key={host.id}
                              host={host}
                              index={idx}
                              isOwnHost={Boolean(user && host.ownerUserId === user.id)}
                              isFavorite={favoriteHostIds.includes(host.id)}
                              onToggleFavorite={handleToggleFavorite}
                              onCall={handleStartCall}
                              onChatHost={handleChatHost}
                              onRequestCallback={handleRequestCallback}
                              onSelectHost={setSelectedHost}
                            />
                          ))}
                        </div>
                      )}
                    </section>

                    <MembershipShowcase
                      user={user}
                      plans={membershipPlans}
                      heroPosterUrl={membershipHeroPosterUrl}
                      settings={settings}
                      onOpenAuth={() => setAuthModalOpen(true)}
                      onSubscribe={handleSubscribeMembership}
                    />
                  </>
                )}

                {activeTab === 'chats' && (
                  <ChatHubView
                    user={user}
                    hosts={hosts}
                    messages={directMessages}
                    selectedPeerId={selectedChatPeerId}
                    onSelectPeer={setSelectedChatPeerId}
                    onSendMessage={handleSendDirectMessage}
                    onCallHost={handleStartCall}
                    onOpenAuth={() => setAuthModalOpen(true)}
                  />
                )}

                {!isHostAccount && activeTab === 'wallet' && (
                  <WalletView
                    user={user}
                    coinPacks={coinPacks}
                    membershipPlans={membershipPlans}
                    membershipHeroPosterUrl={membershipHeroPosterUrl}
                    viewerTasks={viewerTasks}
                    claimedTaskIds={claimedTaskIds}
                    settings={settings}
                    paymentRequests={paymentRequests}
                    transactions={transactions}
                    onOpenAuth={() => setAuthModalOpen(true)}
                    onClaimTask={handleClaimTask}
                    onTopUp={handleTopUp}
                    onSubmitUpiPayment={handleSubmitUpiPayment}
                    onSubscribeMembership={handleSubscribeMembership}
                    onSignOut={handleSignOut}
                    onOpenSupport={() => setSupportModalOpen(true)}
                    onOpenChangePassword={() => setChangePasswordOpen(true)}
                    onNavigateChats={() => setActiveTab('chats')}
                    onNavigateDiscover={() => setActiveTab('discover')}
                  />
                )}

                {isHostAccount && activeTab === 'desk' && (
                  <HostStudioView
                    user={user}
                    myHostProfile={myHostProfile}
                    settings={settings}
                    callbacks={callbacks}
                    wsConnected={wsConnected}
                    onOpenHostAuth={() => setAuthModalOpen(true)}
                    onSaveHostProfile={handleSaveHostProfile}
                    onSubmitVerification={handleSubmitVerification}
                    onToggleOnline={handleToggleOnline}
                  />
                )}

                {isHostAccount && activeTab === 'earnings' && (
                  <HostEarningsView
                    user={user}
                    myHostProfile={myHostProfile}
                    settings={settings}
                    payouts={payouts}
                    transactions={transactions}
                    onOpenAuth={() => setAuthModalOpen(true)}
                    onRequestPayout={handleRequestPayout}
                    onSignOut={handleSignOut}
                    onOpenSupport={() => setSupportModalOpen(true)}
                    onOpenChangePassword={() => setChangePasswordOpen(true)}
                  />
                )}

                {activeTab === 'calls' && (
                  <CallsHubView
                    portal={isHostAccount ? 'host' : 'viewer'}
                    user={user}
                    callbacks={callbacks}
                    calls={calls}
                    onOpenAuth={() => setAuthModalOpen(true)}
                  />
                )}

                {activeTab === 'safety' && (
                  <SafetyView
                    user={user}
                    onOpenSupportModal={() => setSupportModalOpen(true)}
                  />
                )}
              </motion.div>
            )}
        </main>

        <footer className="border-t border-white/12 bg-[#08080F]/60 backdrop-blur-2xl pb-24">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-6 py-6 text-xs text-[#9A9AA4]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span>Milaap · 18+ Live Social Chat, Audio & Video</span>
              <div className="flex flex-wrap items-center gap-5">
                <a
                  href={TELEGRAM_SUPPORT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-sky-400 hover:text-sky-300 transition-colors"
                >
                  Telegram Support (@{TELEGRAM_SUPPORT_HANDLE})
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setOwnerMode(false);
                    setActiveTab('safety');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Community Standards
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOwnerMode(false);
                    setActiveTab(isHostAccount ? 'earnings' : 'wallet');
                  }}
                  className="hover:text-white transition-colors"
                >
                  {isHostAccount ? 'Earnings & Payouts' : 'Wallet'}
                </button>
                <button
                  type="button"
                  onClick={() => setOwnerMode(true)}
                  className="hover:text-white transition-colors"
                >
                  Owner Console
                </button>
              </div>
            </div>
            <div className="mt-4 border-t border-white/[0.06] pt-3 text-center">
              <p className="text-[11px] font-medium text-[#9A9AA4]/85 tracking-wide">
                Created &amp; Owned with Respect by Anjali Kushwah
              </p>
            </div>
          </div>
        </footer>

        <BottomTabBar
          isHostAccount={isHostAccount}
          activeTab={activeTab}
          ownerMode={ownerMode}
          unreadChatsCount={unreadChatsCount}
          onSelectTab={(tab) => {
            setOwnerMode(false);
            setActiveTab(tab);
          }}
        />

        <AnimatePresence>
          {authModalOpen && (
            <AuthModal
              ownerSetupOpen={ownerSetupOpen}
              onClose={() => setAuthModalOpen(false)}
              onAuthenticated={handleAuthenticated}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {selectedHost && (
            <HostDetailModal
              host={selectedHost}
              isOwnHost={Boolean(user && selectedHost.ownerUserId === user.id)}
              isFavorite={favoriteHostIds.includes(selectedHost.id)}
              onToggleFavorite={handleToggleFavorite}
              onClose={() => setSelectedHost(null)}
              onCall={handleStartCall}
              onChatHost={handleChatHost}
              onRequestCallback={handleRequestCallback}
              onReportHost={(host) => {
                setSelectedHost(null);
                if (!authToken) {
                  setAuthModalOpen(true);
                } else {
                  setReportTarget(host);
                }
              }}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {callbackTarget && (
            <CallbackModal
              host={callbackTarget}
              onClose={() => setCallbackTarget(null)}
              onSubmit={handleSubmitCallback}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {reportTarget && (
            <ReportModal
              host={reportTarget}
              onClose={() => setReportTarget(null)}
              onSubmit={handleSubmitReport}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {supportModalOpen && (
            <TelegramSupportModal
              user={user}
              onClose={() => setSupportModalOpen(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {changePasswordOpen && user && (
            <ChangePasswordModal
              userEmail={user.phone ? `+91 ${user.phone.slice(-10)}` : user.email}
              onClose={() => setChangePasswordOpen(false)}
              onSubmit={handleChangePassword}
            />
          )}
        </AnimatePresence>

        {liveCall && (
          <LiveCallRoom
            callState={liveCall}
            chatMessages={chatMessages}
            onSendSignal={(type, payload) => {
              wsRef.current?.send(JSON.stringify({ type, ...payload }));
            }}
            onRegisterSignalHandler={(handler) => {
              signalHandlerRef.current = handler;
            }}
            onAccept={() => {
              wsRef.current?.send(
                JSON.stringify({ type: 'call:accept', callId: liveCall.callId })
              );
            }}
            onDecline={() => {
              wsRef.current?.send(
                JSON.stringify({ type: 'call:decline', callId: liveCall.callId })
              );
              setLiveCall(null);
            }}
            onEndCall={() => {
              wsRef.current?.send(
                JSON.stringify({ type: 'call:end', callId: liveCall.callId })
              );
              setLiveCall(null);
            }}
            onSendChat={(text) => {
              wsRef.current?.send(
                JSON.stringify({
                  type: 'call:chat',
                  callId: liveCall.callId,
                  text,
                })
              );
            }}
          />
        )}
      </div>
    </MotionConfig>
  );
}

export type CallMode = 'audio' | 'video';
export type UserRole = 'viewer' | 'host';
export type UserGender = 'female' | 'male';
export type HostVerificationStatus = 'unverified' | 'verifying' | 'verified' | 'rejected';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  gender: UserGender;
  role: UserRole;
  coinBalance: number;
  isHost: boolean;
  createdAt: string;
}

export interface HostProfile {
  id: string;
  ownerUserId: string;
  displayName: string;
  city: string;
  headline: string;
  bio: string;
  languages: string[];
  topics: string[];
  audioRatePerMin: number;
  videoRatePerMin: number;
  avatarUrl: string | null;
  rating: number;
  totalCalls: number;
  isOnline: boolean;
  isBusy: boolean;
  supportsVideo: boolean;
  supportsAudio: boolean;
  isFeaturedDirectory: boolean;
  totalEarnedCoins?: number;
  verificationStatus?: HostVerificationStatus;
}

export interface OwnerHostRecord extends HostProfile {
  ownerEmail?: string;
  verificationNote?: string;
  verificationDocDataUrl?: string | null;
  verificationSubmittedAt?: string;
  verificationUpdatedAt?: string;
  ownerVerificationRemark?: string;
}

export interface CoinPack {
  id: string;
  coins: number;
  bonusCoins: number;
  priceInr: number;
  label: string;
  subtitle: string;
}

export interface PlatformSettings {
  upiPaymentsEnabled: boolean;
  upiId: string;
  payeeName: string;
  scannerImageDataUrl: string | null;
  paymentNote: string;
  hostSharePercent: number;
  coinToInrPayoutRate: number;
  minPayoutCoins: number;
  minAudioRate: number;
  maxAudioRate: number;
  minVideoRate: number;
  maxVideoRate: number;
  requireVerificationToGoOnline: boolean;
}

export interface CoinPaymentRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  packId: string;
  packLabel: string;
  coins: number;
  bonusCoins: number;
  amountInr: number;
  utr: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  ownerRemark?: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type:
    | 'recharge'
    | 'call_debit'
    | 'host_earning'
    | 'welcome_bonus'
    | 'callback_hold'
    | 'payout_request';
  amountCoins: number;
  description: string;
  createdAt: string;
  referenceId: string;
}

export interface PayoutRequest {
  id: string;
  userId: string;
  hostName: string;
  amountCoins: number;
  amountInr: number;
  method: 'upi' | 'bank';
  destination: string;
  status: 'pending' | 'processing' | 'paid' | 'rejected';
  createdAt: string;
}

export interface CallRecord {
  id: string;
  callerId: string;
  callerName: string;
  hostId: string;
  hostName: string;
  mode: CallMode;
  ratePerMin: number;
  durationSeconds: number;
  totalCoinsCharged: number;
  hostEarnedCoins: number;
  status: 'ringing' | 'active' | 'ended' | 'declined' | 'missed';
  endReason?: string;
  startedAt: string;
  endedAt?: string;
}

export interface CallbackRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  hostId: string;
  hostName: string;
  mode: CallMode;
  preferredTime: string;
  note: string;
  status: 'pending' | 'accepted' | 'completed';
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  sentAt: string;
}

export interface DirectMessage {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  receiverName: string;
  text: string;
  sentAt: string;
}

export interface SafetyReport {
  id: string;
  reporterId: string;
  targetHostId: string;
  reason: string;
  details: string;
  status?: 'open' | 'resolved';
  createdAt: string;
}

export interface OwnerOverview {
  metrics: {
    grossRevenueInr: number;
    totalRechargedCoins: number;
    totalCallCoinsBilled: number;
    platformCommissionCoins: number;
    hostShareCoins: number;
    hostSharePercent: number;
    platformSharePercent: number;
    totalUsers: number;
    totalViewers: number;
    totalHosts: number;
    onlineHosts: number;
    verifiedHosts: number;
    verifyingHosts: number;
    totalCalls: number;
    pendingPayoutsCount: number;
    pendingPayoutsInr: number;
    pendingPaymentRequestsCount: number;
  };
  settings: PlatformSettings;
  coinPacks: CoinPack[];
  paymentRequests: CoinPaymentRequest[];
  payouts: PayoutRequest[];
  hosts: OwnerHostRecord[];
  reports: SafetyReport[];
  calls: CallRecord[];
  transactions: WalletTransaction[];
}

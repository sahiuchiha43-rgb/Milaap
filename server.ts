import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { WebSocketServer, WebSocket } from 'ws';
import type {
  CallMode,
  CallRecord,
  CallbackRequest,
  CoinPack,
  CoinPaymentRequest,
  DirectMessage,
  HostProfile,
  HostVerificationStatus,
  MembershipPlan,
  MembershipTierId,
  OwnerHostRecord,
  OwnerUserSummary,
  PasswordResetRequest,
  PayoutRequest,
  PlatformSettings,
  PublicUser,
  SafetyReport,
  UserGender,
  UserRole,
  ViewerTask,
  ViewerTaskActionType,
  WalletTransaction,
} from './src/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const OWNER_EMAIL = (process.env.OWNER_EMAIL || 'annusezadi@gmail.com').trim().toLowerCase();
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.resolve(DATA_DIR, 'milaap-store.json');

if (!STORE_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid data store path');
}

interface StoredUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  gender: UserGender;
  role: UserRole;
  passwordHash: string;
  passwordSalt: string;
  coinBalance: number;
  isHost: boolean;
  membershipTier?: MembershipTierId;
  membershipExpiresAt?: string;
  membershipDiscountPercent?: number;
  createdAt: string;
}

interface StoreState {
  users: StoredUser[];
  hosts: OwnerHostRecord[];
  transactions: WalletTransaction[];
  calls: CallRecord[];
  callbacks: CallbackRequest[];
  reports: SafetyReport[];
  payouts: PayoutRequest[];
  coinPacks: CoinPack[];
  membershipPlans: MembershipPlan[];
  settings: PlatformSettings;
  paymentRequests: CoinPaymentRequest[];
  directMessages: DirectMessage[];
  viewerTasks: ViewerTask[];
  completedTaskClaims: Record<string, string[]>;
  passwordResetRequests: PasswordResetRequest[];
  appStats: {
    totalVisits: number;
    totalInstalls: number;
    lastUpdatedAt: string;
  };
  ownerUserId?: string;
  ownerPhone?: string;
  ownerEmail?: string;
  ownerAdminHash?: string;
  ownerAdminSalt?: string;
  sessionSecret?: string;
}

interface ActiveCallSession {
  id: string;
  callerId: string;
  callerName: string;
  hostId: string;
  hostOwnerUserId: string;
  hostName: string;
  mode: CallMode;
  ratePerMin: number;
  status: 'ringing' | 'active';
  elapsedSeconds: number;
  totalCoinsCharged: number;
  hostEarnedCoins: number;
  startedAt: string;
  ringTimeout?: NodeJS.Timeout;
  billingInterval?: NodeJS.Timeout;
}

const DEFAULT_SETTINGS: PlatformSettings = {
  upiPaymentsEnabled: false,
  upiId: '',
  payeeName: 'Milaap Official',
  scannerImageDataUrl: null,
  paymentNote:
    'Scan the QR or pay to the UPI ID below, then enter your 12-digit UTR / Transaction ID to receive coins after Owner verification.',
  hostSharePercent: 75,
  coinToInrPayoutRate: 0.6,
  minPayoutCoins: 100,
  minAudioRate: 5,
  maxAudioRate: 250,
  minVideoRate: 10,
  maxVideoRate: 500,
  requireVerificationToGoOnline: false,
};

const DEFAULT_COIN_PACKS: CoinPack[] = [
  {
    id: 'pack_starter',
    coins: 150,
    bonusCoins: 0,
    priceInr: 99,
    label: 'Starter Pack',
    subtitle: 'Up to 10 min audio or 4 min video',
  },
  {
    id: 'pack_popular',
    coins: 500,
    bonusCoins: 50,
    priceInr: 299,
    label: 'Conversation Pack',
    subtitle: 'Most chosen · includes 50 bonus coins',
  },
  {
    id: 'pack_evening',
    coins: 1200,
    bonusCoins: 180,
    priceInr: 649,
    label: 'Evening Pass',
    subtitle: 'Best per-coin value · 180 bonus coins',
  },
  {
    id: 'pack_patron',
    coins: 3000,
    bonusCoins: 600,
    priceInr: 1499,
    label: 'Patron Reserve',
    subtitle: 'Extended video & priority callback requests',
  },
];

const DEFAULT_VIEWER_TASKS: ViewerTask[] = [
  {
    id: 'task_daily_welcome',
    title: 'Daily Welcome Check-In',
    description: 'Tap once to collect your limited starter check-in coin bonus.',
    rewardCoins: 10,
    actionType: 'daily_checkin',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'task_first_chat',
    title: 'Say Hi to Any Creator',
    description: 'Send at least 1 message in the Chats tab, then claim your reward.',
    rewardCoins: 15,
    actionType: 'first_chat',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'task_save_favorite',
    title: 'Bookmark a Favorite Creator',
    description: 'Tap the heart icon on any creator profile card you like.',
    rewardCoins: 10,
    actionType: 'save_favorite',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'task_join_telegram',
    title: 'Connect on Official Telegram',
    description: 'Open @Milaapsupport on Telegram for updates & instant help.',
    rewardCoins: 15,
    actionType: 'join_telegram',
    actionUrl: 'https://t.me/Milaapsupport',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

const MEMBERSHIP_HERO_POSTER_URL =
  '/src/assets/images/membership_hero_poster_1796916414446.jpg';

const DEFAULT_MEMBERSHIP_PLANS: MembershipPlan[] = [
  {
    id: 'silver',
    name: 'Silver Lounge',
    tagline: 'Essential VIP privilege with monthly starter coins & 10% call savings',
    priceInr: 299,
    monthlyBonusCoins: 150,
    callDiscountPercent: 10,
    posterUrl: '/src/assets/images/membership_silver_poster_1796916414595.jpg',
    accentColor: '#94A3B8',
    badgeLabel: 'Silver VIP',
    perks: [
      '150 Bonus Coins every month',
      '10% off audio & video call rates',
      'Silver VIP profile crest in chats',
      'Priority callback request placement',
    ],
  },
  {
    id: 'gold',
    name: 'Gold Velvet',
    tagline: 'Most popular luxury tier with 450 monthly coins & 20% lower call rates',
    priceInr: 699,
    monthlyBonusCoins: 450,
    callDiscountPercent: 20,
    posterUrl: '/src/assets/images/membership_gold_poster_1796916414892.jpg',
    accentColor: '#F59E0B',
    badgeLabel: 'Gold VIP',
    isPopular: true,
    perks: [
      '450 Bonus Coins every month',
      '20% off audio & video call rates',
      'Instant priority matching with online creators',
      'Gold Velvet crest & VIP chat highlight',
    ],
  },
  {
    id: 'diamond',
    name: 'Diamond Imperial',
    tagline: 'Unrivaled flagship access with 1,200 coins & 30% discount on every call',
    priceInr: 1499,
    monthlyBonusCoins: 1200,
    callDiscountPercent: 30,
    posterUrl: '/src/assets/images/membership_diamond_poster_1796916414507.jpg',
    accentColor: '#38BDF8',
    badgeLabel: 'Diamond Elite',
    perks: [
      '1,200 Bonus Coins every month',
      '30% off audio & video call rates',
      'Dedicated @Milaapsupport VIP concierge',
      'Diamond Elite crest & priority live rooms',
    ],
  },
];

const SEED_HOSTS: OwnerHostRecord[] = [
  {
    id: 'host_ananya',
    ownerUserId: 'seed_ananya',
    displayName: 'Ananya Sharma',
    city: 'Mumbai',
    headline: 'Warm coffee-table banter, Hindi poetry & everyday stories',
    bio: 'Book lover and former radio producer based in Bandra. Always up for thoughtful conversations, cinema recommendations, or unwinding after a long workday.',
    languages: ['Hindi', 'English', 'Hinglish'],
    topics: ['Daily Chat', 'Books & Cinema', 'Storytelling'],
    audioRatePerMin: 15,
    videoRatePerMin: 35,
    avatarUrl: '/src/assets/images/host_ananya_portrait_1796816489538.jpg',
    rating: 4.9,
    totalCalls: 418,
    isOnline: false,
    isBusy: false,
    supportsVideo: true,
    supportsAudio: true,
    isFeaturedDirectory: true,
    verificationStatus: 'verified',
  },
  {
    id: 'host_meera',
    ownerUserId: 'seed_meera',
    displayName: 'Meera Nair',
    city: 'Bengaluru',
    headline: 'Acoustic sessions, indie music & relaxed late-evening talks',
    bio: 'Singer-songwriter and creative coach. Join for live unplugged acoustic snippets, songwriting chats, or calm company while you wind down.',
    languages: ['English', 'Hindi', 'Malayalam'],
    topics: ['Music & Poetry', 'Creative Life', 'Calm Company'],
    audioRatePerMin: 20,
    videoRatePerMin: 45,
    avatarUrl: '/src/assets/images/host_meera_portrait_1796816490791.jpg',
    rating: 4.9,
    totalCalls: 312,
    isOnline: false,
    isBusy: false,
    supportsVideo: true,
    supportsAudio: true,
    isFeaturedDirectory: true,
    verificationStatus: 'verified',
  },
  {
    id: 'host_kavya',
    ownerUserId: 'seed_kavya',
    displayName: 'Kavya Verma',
    city: 'Pune',
    headline: 'Solo travel tales, career crossroads & candid laughs',
    bio: 'Travel photographer who has backpacked across 14 Indian states. Great listener if you want travel ideas, honest perspective, or an upbeat conversation.',
    languages: ['Hindi', 'Marathi', 'English'],
    topics: ['Travel Stories', 'Career & Advice', 'Daily Chat'],
    audioRatePerMin: 12,
    videoRatePerMin: 30,
    avatarUrl: '/src/assets/images/host_kavya_portrait_1796816489906.jpg',
    rating: 4.8,
    totalCalls: 509,
    isOnline: false,
    isBusy: false,
    supportsVideo: true,
    supportsAudio: true,
    isFeaturedDirectory: true,
    verificationStatus: 'verified',
  },
  {
    id: 'host_riya',
    ownerUserId: 'seed_riya',
    displayName: 'Riya Kapoor',
    city: 'Delhi',
    headline: 'Lively podcast-style banter, pop culture & voice fluency',
    bio: 'Voice artist and podcast host from South Delhi. Whether you want witty banter, spoken English/Hindi fluency practice, or film debates, hop on a call.',
    languages: ['Hindi', 'Punjabi', 'English'],
    topics: ['Podcast Banter', 'Language Practice', 'Books & Cinema'],
    audioRatePerMin: 18,
    videoRatePerMin: 40,
    avatarUrl: '/src/assets/images/host_riya_portrait_1796816491128.jpg',
    rating: 4.9,
    totalCalls: 624,
    isOnline: false,
    isBusy: false,
    supportsVideo: true,
    supportsAudio: true,
    isFeaturedDirectory: true,
    verificationStatus: 'verified',
  },
  {
    id: 'host_tara',
    ownerUserId: 'seed_tara',
    displayName: 'Tara Menon',
    city: 'Kochi',
    headline: 'Chai-time check-ins, mindfulness & unhurried conversation',
    bio: 'Behavioral researcher and avid tea brewer. Happy to hold space for reflective conversations, daily check-ins, and calm bilingual chat.',
    languages: ['English', 'Hindi', 'Tamil'],
    topics: ['Calm Company', 'Mindful Mornings', 'Language Practice'],
    audioRatePerMin: 14,
    videoRatePerMin: 32,
    avatarUrl: '/src/assets/images/host_tara_portrait_1796816491754.jpg',
    rating: 5.0,
    totalCalls: 286,
    isOnline: false,
    isBusy: false,
    supportsVideo: true,
    supportsAudio: true,
    isFeaturedDirectory: true,
    verificationStatus: 'verified',
  },
  {
    id: 'host_neha',
    ownerUserId: 'seed_neha',
    displayName: 'Neha Deshmukh',
    city: 'Jaipur',
    headline: 'Late-night radio warmth, heritage stories & audio companionship',
    bio: 'Audio storyteller and classical arts enthusiast. Currently focused on crisp, distraction-free voice calls.',
    languages: ['Hindi', 'English'],
    topics: ['Storytelling', 'Music & Poetry', 'Daily Chat'],
    audioRatePerMin: 10,
    videoRatePerMin: 25,
    avatarUrl: null,
    rating: 4.8,
    totalCalls: 194,
    isOnline: false,
    isBusy: false,
    supportsVideo: false,
    supportsAudio: true,
    isFeaturedDirectory: true,
    verificationStatus: 'verified',
  },
];

function loadStore(): StoreState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreState>;
      const hosts = Array.isArray(parsed.hosts) && parsed.hosts.length > 0
        ? parsed.hosts.map((h) => ({
            ...h,
            isOnline: false,
            isBusy: false,
            verificationStatus:
              h.verificationStatus ||
              (h.isFeaturedDirectory ? 'verified' : 'unverified'),
          }))
        : [...SEED_HOSTS];
      return {
        users: Array.isArray(parsed.users)
          ? parsed.users.map((u) => ({
              ...u,
              gender: u.gender === 'female' ? 'female' : 'male',
              role: u.role === 'host' && u.gender === 'female' ? 'host' : 'viewer',
            }))
          : [],
        hosts,
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        calls: Array.isArray(parsed.calls) ? parsed.calls : [],
        callbacks: Array.isArray(parsed.callbacks) ? parsed.callbacks : [],
        reports: Array.isArray(parsed.reports) ? parsed.reports : [],
        payouts: Array.isArray(parsed.payouts) ? parsed.payouts : [],
        coinPacks:
          Array.isArray(parsed.coinPacks) && parsed.coinPacks.length > 0
            ? parsed.coinPacks
            : [...DEFAULT_COIN_PACKS],
        membershipPlans:
          Array.isArray(parsed.membershipPlans) && parsed.membershipPlans.length > 0
            ? parsed.membershipPlans
            : [...DEFAULT_MEMBERSHIP_PLANS],
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
        },
        paymentRequests: Array.isArray(parsed.paymentRequests) ? parsed.paymentRequests : [],
        directMessages: Array.isArray(parsed.directMessages) ? parsed.directMessages : [],
        viewerTasks:
          Array.isArray(parsed.viewerTasks) && parsed.viewerTasks.length > 0
            ? parsed.viewerTasks
            : [...DEFAULT_VIEWER_TASKS],
        completedTaskClaims:
          parsed.completedTaskClaims && typeof parsed.completedTaskClaims === 'object'
            ? parsed.completedTaskClaims
            : {},
        passwordResetRequests: Array.isArray(parsed.passwordResetRequests)
          ? parsed.passwordResetRequests
          : [],
        appStats: {
          totalVisits: Number(parsed.appStats?.totalVisits) || 0,
          totalInstalls: Number(parsed.appStats?.totalInstalls) || 0,
          lastUpdatedAt:
            typeof parsed.appStats?.lastUpdatedAt === 'string'
              ? parsed.appStats.lastUpdatedAt
              : new Date().toISOString(),
        },
        ownerUserId: typeof parsed.ownerUserId === 'string' ? parsed.ownerUserId : undefined,
        ownerPhone: typeof parsed.ownerPhone === 'string' ? parsed.ownerPhone : undefined,
        ownerEmail: typeof parsed.ownerEmail === 'string' ? parsed.ownerEmail : undefined,
        ownerAdminHash:
          typeof parsed.ownerAdminHash === 'string' ? parsed.ownerAdminHash : undefined,
        ownerAdminSalt:
          typeof parsed.ownerAdminSalt === 'string' ? parsed.ownerAdminSalt : undefined,
        sessionSecret:
          typeof parsed.sessionSecret === 'string' && parsed.sessionSecret.length >= 32
            ? parsed.sessionSecret
            : undefined,
      };
    }
  } catch (err) {
    console.error('Failed to read store file, initializing clean store:', err);
  }
  return {
    users: [],
    hosts: [...SEED_HOSTS],
    transactions: [],
    calls: [],
    callbacks: [],
    reports: [],
    payouts: [],
    coinPacks: [...DEFAULT_COIN_PACKS],
    membershipPlans: [...DEFAULT_MEMBERSHIP_PLANS],
    settings: { ...DEFAULT_SETTINGS },
    paymentRequests: [],
    directMessages: [],
    viewerTasks: [...DEFAULT_VIEWER_TASKS],
    completedTaskClaims: {},
    passwordResetRequests: [],
    appStats: {
      totalVisits: 0,
      totalInstalls: 0,
      lastUpdatedAt: new Date().toISOString(),
    },
  };
}

const store: StoreState = loadStore();

// Keep session secret stable across dev/prod server restarts
const SESSION_SECRET = (() => {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    return process.env.SESSION_SECRET.trim();
  }
  if (store.sessionSecret && store.sessionSecret.length >= 32) {
    return store.sessionSecret;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  store.sessionSecret = generated;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(store), 'utf-8');
  } catch {
    // ignore initial persist error
  }
  return generated;
})();

let saveTimer: NodeJS.Timeout | null = null;
function flushStoreToDisk(): void {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(store), 'utf-8');
    fs.renameSync(tmpFile, STORE_FILE);
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

function saveStore(immediate = false): void {
  if (immediate) {
    flushStoreToDisk();
    return;
  }
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    flushStoreToDisk();
  }, 250);
}

function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `+91${digits}`;
  }
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  if (trimmed.startsWith('+') && digits.length >= 8 && digits.length <= 15) {
    return `+${digits}`;
  }
  return null;
}

function maskPhone(phone?: string | null): string | null {
  if (!phone) return null;
  if (phone.length <= 6) return phone;
  return `${phone.slice(0, 4)}••••${phone.slice(-3)}`;
}

function getEffectiveOwnerEmail(): string {
  return (store.ownerEmail || OWNER_EMAIL).trim().toLowerCase();
}

function isUserOwner(u: StoredUser): boolean {
  if (store.ownerUserId) {
    return u.id === store.ownerUserId;
  }
  if (store.ownerPhone && u.phone && u.phone === store.ownerPhone) {
    return true;
  }
  return Boolean(u.email && u.email.toLowerCase() === getEffectiveOwnerEmail());
}

function getActiveMembershipInfo(u: StoredUser): {
  tier: MembershipTierId;
  discountPercent: number;
  expiresAt?: string;
} {
  if (
    u.membershipTier &&
    u.membershipTier !== 'none' &&
    u.membershipExpiresAt &&
    new Date(u.membershipExpiresAt).getTime() > Date.now()
  ) {
    const plan = store.membershipPlans.find((p) => p.id === u.membershipTier);
    const discount = plan?.callDiscountPercent ?? u.membershipDiscountPercent ?? 0;
    return {
      tier: u.membershipTier,
      discountPercent: discount,
      expiresAt: u.membershipExpiresAt,
    };
  }
  return { tier: 'none', discountPercent: 0 };
}

function toPublicUser(u: StoredUser): PublicUser {
  const mem = getActiveMembershipInfo(u);
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    gender: u.gender === 'female' ? 'female' : 'male',
    role: u.role === 'host' && u.gender === 'female' ? 'host' : 'viewer',
    coinBalance: u.coinBalance,
    isHost: u.isHost,
    isOwner: isUserOwner(u),
    membershipTier: mem.tier,
    membershipExpiresAt: mem.expiresAt,
    membershipDiscountPercent: mem.discountPercent,
    createdAt: u.createdAt,
  };
}

type OtpPurpose = 'register' | 'login' | 'forgot' | 'owner';

interface OtpChallenge {
  codeHash: string;
  salt: string;
  purpose: OtpPurpose;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

const otpChallenges = new Map<string, OtpChallenge>();

function verifyOtpChallenge(phone: string, purpose: OtpPurpose, code: string): { ok: boolean; error?: string } {
  const key = `${purpose}:${phone}`;
  const challenge = otpChallenges.get(key);
  if (!challenge) {
    return { ok: false, error: 'Please request a 6-digit OTP first.' };
  }
  if (Date.now() > challenge.expiresAt) {
    otpChallenges.delete(key);
    return { ok: false, error: 'This OTP has expired. Please request a new OTP.' };
  }
  if (challenge.attempts >= 5) {
    otpChallenges.delete(key);
    return { ok: false, error: 'Too many invalid OTP attempts. Please request a new OTP.' };
  }

  const cleanCode = code.replace(/\D/g, '').slice(0, 6);
  if (cleanCode.length !== 6) {
    challenge.attempts += 1;
    return { ok: false, error: 'Please enter the 6-digit OTP.' };
  }

  const computed = crypto.scryptSync(cleanCode, challenge.salt, 32);
  const stored = Buffer.from(challenge.codeHash, 'hex');
  if (computed.length !== stored.length || !crypto.timingSafeEqual(computed, stored)) {
    challenge.attempts += 1;
    return {
      ok: false,
      error: `Incorrect OTP (${Math.max(0, 5 - challenge.attempts)} attempts left).`,
    };
  }

  otpChallenges.delete(key);
  return { ok: true };
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, storedHex: string): boolean {
  const computed = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHex, 'hex');
  if (computed.length !== stored.length) return false;
  return crypto.timingSafeEqual(computed, stored);
}

function signToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid: userId,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid?: string;
      exp?: number;
    };
    if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed.uid;
  } catch {
    return null;
  }
}

function extractBearerUser(req: express.Request): StoredUser | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const uid = verifyToken(token);
  if (!uid || uid === 'owner_admin') return null;
  return store.users.find((u) => u.id === uid) || null;
}

function signOwnerToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid: 'owner_admin',
      isOwner: true,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyOwnerRequest(req: express.Request): boolean {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  if (!token.includes('.')) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid?: string;
      isOwner?: boolean;
      exp?: number;
    };
    return Boolean(
      parsed.uid === 'owner_admin' &&
        parsed.isOwner === true &&
        parsed.exp &&
        Date.now() <= parsed.exp
    );
  } catch {
    return false;
  }
}

function verifyEnvPasscode(submitted: string, configured: string): boolean {
  const a = crypto.createHash('sha256').update(submitted).digest();
  const b = crypto.createHash('sha256').update(configured).digest();
  return crypto.timingSafeEqual(a, b);
}

function getConfiguredEnvPasscode(): string {
  const raw = (process.env.OWNER_ADMIN_PASSCODE || '').trim();
  const unquoted = raw.replace(/^["']|["']$/g, '').trim();
  if (!unquoted || unquoted.startsWith('MY_')) return '';
  return unquoted;
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isSafeAvatarUrl(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (trimmed.startsWith('/src/assets/images/') && /^\/src\/assets\/images\/[a-zA-Z0-9_\-.]+$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function isSafeImageDataUrl(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (trimmed.length > 750_000) return null;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function toPublicHost(h: OwnerHostRecord): HostProfile {
  return {
    id: h.id,
    ownerUserId: h.ownerUserId,
    displayName: h.displayName,
    city: h.city,
    headline: h.headline,
    bio: h.bio,
    languages: h.languages,
    topics: h.topics,
    audioRatePerMin: h.audioRatePerMin,
    videoRatePerMin: h.videoRatePerMin,
    avatarUrl: h.avatarUrl,
    rating: h.rating,
    totalCalls: h.totalCalls,
    isOnline: h.isOnline,
    isBusy: h.isBusy,
    supportsVideo: h.supportsVideo,
    supportsAudio: h.supportsAudio,
    isFeaturedDirectory: h.isFeaturedDirectory,
    totalEarnedCoins: h.totalEarnedCoins,
    verificationStatus: h.verificationStatus || 'unverified',
  };
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// Real-time WebSocket tracking
const userSockets = new Map<string, Set<WebSocket>>();
const socketToUser = new Map<WebSocket, string>();
const activeCalls = new Map<string, ActiveCallSession>();

function sendToUser(userId: string, payload: unknown): void {
  const sockets = userSockets.get(userId);
  if (!sockets) return;
  const raw = JSON.stringify(payload);
  for (const sock of sockets) {
    if (sock.readyState === WebSocket.OPEN) {
      sock.send(raw);
    }
  }
}

function broadcastAll(payload: unknown): void {
  const raw = JSON.stringify(payload);
  for (const sockets of userSockets.values()) {
    for (const sock of sockets) {
      if (sock.readyState === WebSocket.OPEN) {
        sock.send(raw);
      }
    }
  }
}

function broadcastHosts(): void {
  broadcastAll({
    type: 'hosts:updated',
    hosts: store.hosts.map(toPublicHost),
  });
}

function finalizeCallSession(call: ActiveCallSession, finalStatus: 'ended' | 'declined' | 'missed', reason: string): void {
  if (call.ringTimeout) {
    clearTimeout(call.ringTimeout);
    call.ringTimeout = undefined;
  }
  if (call.billingInterval) {
    clearInterval(call.billingInterval);
    call.billingInterval = undefined;
  }
  activeCalls.delete(call.id);

  const host = store.hosts.find((h) => h.id === call.hostId);
  if (host) {
    host.isBusy = false;
    if (finalStatus === 'ended' && call.elapsedSeconds > 0) {
      host.totalCalls += 1;
      host.totalEarnedCoins = (host.totalEarnedCoins || 0) + call.hostEarnedCoins;
    }
  }

  const record: CallRecord = {
    id: call.id,
    callerId: call.callerId,
    callerName: call.callerName,
    hostId: call.hostId,
    hostName: call.hostName,
    mode: call.mode,
    ratePerMin: call.ratePerMin,
    durationSeconds: call.elapsedSeconds,
    totalCoinsCharged: call.totalCoinsCharged,
    hostEarnedCoins: call.hostEarnedCoins,
    status: finalStatus,
    endReason: reason,
    startedAt: call.startedAt,
    endedAt: new Date().toISOString(),
  };

  store.calls.unshift(record);
  if (store.calls.length > 200) {
    store.calls.length = 200;
  }

  if (call.totalCoinsCharged > 0) {
    store.transactions.unshift({
      id: `tx_${crypto.randomUUID()}`,
      userId: call.callerId,
      type: 'call_debit',
      amountCoins: -call.totalCoinsCharged,
      description: `${call.mode === 'video' ? 'Video' : 'Audio'} call with ${call.hostName} (${Math.max(1, Math.ceil(call.elapsedSeconds / 60))} min)`,
      createdAt: new Date().toISOString(),
      referenceId: call.id,
    });
  }
  if (call.hostEarnedCoins > 0) {
    store.transactions.unshift({
      id: `tx_${crypto.randomUUID()}`,
      userId: call.hostOwnerUserId,
      type: 'host_earning',
      amountCoins: call.hostEarnedCoins,
      description: `Host earnings from ${call.mode} call with ${call.callerName}`,
      createdAt: new Date().toISOString(),
      referenceId: call.id,
    });
  }

  saveStore();

  const caller = store.users.find((u) => u.id === call.callerId);
  const hostUser = store.users.find((u) => u.id === call.hostOwnerUserId);

  sendToUser(call.callerId, {
    type: 'call:ended',
    call: record,
    reason,
    coinBalance: caller?.coinBalance ?? 0,
  });
  sendToUser(call.hostOwnerUserId, {
    type: 'call:ended',
    call: record,
    reason,
    coinBalance: hostUser?.coinBalance ?? 0,
  });

  broadcastHosts();
}

// REST API Routes
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/bootstrap', (_req, res) => {
  res.json({
    hosts: store.hosts.map(toPublicHost),
    coinPacks: store.coinPacks,
    membershipPlans: store.membershipPlans,
    membershipHeroPosterUrl: MEMBERSHIP_HERO_POSTER_URL,
    settings: store.settings,
    viewerTasks: store.viewerTasks.filter((t) => t.isActive),
    ownerSetupOpen: !store.ownerUserId && store.users.length === 0,
  });
});

app.post('/api/analytics/visit', (_req, res) => {
  store.appStats.totalVisits += 1;
  store.appStats.lastUpdatedAt = new Date().toISOString();
  saveStore();
  res.json({ ok: true, totalVisits: store.appStats.totalVisits });
});

app.post('/api/analytics/install', (_req, res) => {
  store.appStats.totalInstalls += 1;
  store.appStats.lastUpdatedAt = new Date().toISOString();
  saveStore();
  res.json({ ok: true, totalInstalls: store.appStats.totalInstalls });
});

app.post('/api/auth/otp/send', async (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  const rawPurpose = req.body?.purpose;
  const purpose: OtpPurpose =
    rawPurpose === 'login' || rawPurpose === 'forgot' || rawPurpose === 'owner'
      ? rawPurpose
      : 'register';

  if (!phone) {
    res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    return;
  }

  const existingUser = store.users.find((u) => u.phone === phone);
  if (purpose === 'register' && existingUser) {
    res.status(409).json({ error: 'This mobile number is already registered. Please Sign In with OTP.' });
    return;
  }
  if ((purpose === 'login' || purpose === 'forgot') && !existingUser) {
    res.status(404).json({ error: 'No account found with this mobile number. Please Create Account first.' });
    return;
  }
  if (purpose === 'owner') {
    if (!existingUser || !isUserOwner(existingUser)) {
      res.status(403).json({ error: 'This mobile number is not bound to the Platform Owner account.' });
      return;
    }
  }

  const key = `${purpose}:${phone}`;
  const prev = otpChallenges.get(key);
  if (prev && Date.now() - prev.lastSentAt < 15_000) {
    const waitSec = Math.ceil((15_000 - (Date.now() - prev.lastSentAt)) / 1000);
    res.status(429).json({ error: `Please wait ${waitSec}s before requesting another OTP.` });
    return;
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const salt = crypto.randomBytes(16).toString('hex');
  const codeHash = crypto.scryptSync(code, salt, 32).toString('hex');

  otpChallenges.set(key, {
    codeHash,
    salt,
    purpose,
    expiresAt: Date.now() + 5 * 60 * 1000,
    attempts: 0,
    lastSentAt: Date.now(),
  });

  // Optional live SMS delivery if FAST2SMS_API_KEY is configured in environment
  const smsKey = (process.env.FAST2SMS_API_KEY || '').trim();
  if (smsKey) {
    try {
      const localNumber = phone.replace(/^\+91/, '');
      await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: smsKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          variables_values: code,
          route: 'otp',
          numbers: localNumber,
        }),
      });
      res.json({
        ok: true,
        phone,
        deliveryMode: 'sms',
        expiresInSeconds: 300,
      });
      return;
    } catch (err) {
      console.error('Fast2SMS delivery error, falling back:', err);
    }
  }

  res.json({
    ok: true,
    phone,
    deliveryMode: 'instant_relay',
    relayOtp: code,
    expiresInSeconds: 300,
  });
});

app.post('/api/auth/register', (req, res) => {
  const name = sanitizeText(req.body?.name, 60);
  const phone = normalizePhone(req.body?.phone);
  const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
  const rawEmail = sanitizeText(req.body?.email, 120).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const gender: UserGender = req.body?.gender === 'female' ? 'female' : 'male';
  const requestedRole: UserRole = req.body?.role === 'host' ? 'host' : 'viewer';
  const role: UserRole = gender === 'female' && requestedRole === 'host' ? 'host' : 'viewer';

  if (name.length < 2) {
    res.status(400).json({ error: 'Please enter a valid display name (at least 2 characters).' });
    return;
  }
  if (!phone) {
    res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    return;
  }
  const otpCheck = verifyOtpChallenge(phone, 'register', otp);
  if (!otpCheck.ok) {
    res.status(400).json({ error: otpCheck.error });
    return;
  }
  if (password.length < 6 || password.length > 100) {
    res.status(400).json({ error: 'Password must be between 6 and 100 characters.' });
    return;
  }
  if (store.users.some((u) => u.phone === phone)) {
    res.status(409).json({ error: 'This mobile number is already registered. Please sign in.' });
    return;
  }

  const email =
    rawEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)
      ? rawEmail
      : `${phone.replace(/\D/g, '')}@milaap.mobile`;

  if (rawEmail && store.users.some((u) => u.email === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  const welcomeCoins = role === 'viewer' ? 50 : 0;
  const user: StoredUser = {
    id: `usr_${crypto.randomUUID()}`,
    name,
    email,
    phone,
    gender,
    role,
    passwordHash,
    passwordSalt: salt,
    coinBalance: welcomeCoins,
    isHost: role === 'host',
    membershipTier: 'none',
    createdAt: new Date().toISOString(),
  };

  store.users.push(user);

  // Bind the very first newly created account as Platform Owner when no owner user is bound yet
  let becameOwner = false;
  if (!store.ownerUserId && store.users.length === 1) {
    store.ownerUserId = user.id;
    store.ownerPhone = user.phone;
    store.ownerEmail = user.email;
    becameOwner = true;
  }

  if (welcomeCoins > 0) {
    store.transactions.unshift({
      id: `tx_${crypto.randomUUID()}`,
      userId: user.id,
      type: 'welcome_bonus',
      amountCoins: welcomeCoins,
      description: 'Welcome starter coins upon registration',
      createdAt: new Date().toISOString(),
      referenceId: `welcome_${user.id.slice(0, 8)}`,
    });
  }

  if (role === 'host') {
    const starterHost: OwnerHostRecord = {
      id: `host_${crypto.randomBytes(6).toString('hex')}`,
      ownerUserId: user.id,
      displayName: name,
      city: 'Mumbai',
      headline: 'Warm everyday conversations & live audio/video chats',
      bio: 'Available for thoughtful 1-on-1 conversations, stories, and friendly voice or video calls.',
      languages: ['Hindi', 'English'],
      topics: ['Daily Chat', 'Storytelling'],
      audioRatePerMin: Math.max(store.settings.minAudioRate, 15),
      videoRatePerMin: Math.max(store.settings.minVideoRate, 35),
      avatarUrl: null,
      rating: 5.0,
      totalCalls: 0,
      isOnline: false,
      isBusy: false,
      supportsVideo: true,
      supportsAudio: true,
      isFeaturedDirectory: false,
      totalEarnedCoins: 0,
      verificationStatus: 'unverified',
    };
    store.hosts.unshift(starterHost);
    broadcastHosts();
  }

  saveStore(true);

  const token = signToken(user.id);
  res.status(201).json({
    token,
    user: toPublicUser(user),
    becameOwner,
  });
});

app.post('/api/auth/login-otp', (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
  if (!phone) {
    res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    return;
  }

  const user = store.users.find((u) => u.phone === phone);
  if (!user) {
    res.status(404).json({ error: 'No account found for this mobile number. Please Create Account first.' });
    return;
  }

  const otpCheck = verifyOtpChallenge(phone, 'login', otp);
  if (!otpCheck.ok) {
    res.status(401).json({ error: otpCheck.error });
    return;
  }

  const token = signToken(user.id);
  res.json({
    token,
    user: toPublicUser(user),
  });
});

app.post('/api/auth/login', (req, res) => {
  const identifierRaw = sanitizeText(req.body?.identifier || req.body?.phone || req.body?.email, 120);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const asPhone = normalizePhone(identifierRaw);
  const asEmail = identifierRaw.toLowerCase();

  const user = store.users.find(
    (u) => (asPhone && u.phone === asPhone) || (asEmail && u.email === asEmail)
  );
  if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid mobile number/email or password.' });
    return;
  }

  const token = signToken(user.id);
  res.json({
    token,
    user: toPublicUser(user),
  });
});

app.post('/api/auth/reset-password-otp', (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (!phone) {
    res.status(400).json({ error: 'Please enter your registered 10-digit mobile number.' });
    return;
  }
  const user = store.users.find((u) => u.phone === phone);
  if (!user) {
    res.status(404).json({ error: 'No account found with this mobile number.' });
    return;
  }

  const otpCheck = verifyOtpChallenge(phone, 'forgot', otp);
  if (!otpCheck.ok) {
    res.status(400).json({ error: otpCheck.error });
    return;
  }

  if (newPassword.length < 6 || newPassword.length > 100) {
    res.status(400).json({ error: 'New password must be between 6 and 100 characters.' });
    return;
  }

  const nextSalt = crypto.randomBytes(16).toString('hex');
  user.passwordSalt = nextSalt;
  user.passwordHash = hashPassword(newPassword, nextSalt);

  const now = new Date().toISOString();
  for (const r of store.passwordResetRequests) {
    if (r.userId === user.id && r.status === 'pending') {
      r.status = 'completed';
      r.resolvedAt = now;
    }
  }
  saveStore(true);

  const token = signToken(user.id);
  res.json({
    ok: true,
    token,
    user: toPublicUser(user),
  });
});

app.post('/api/auth/change-password', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to update your password.' });
    return;
  }

  const currentPassword =
    typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword =
    typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (!verifyPassword(currentPassword, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  if (newPassword.length < 6 || newPassword.length > 100) {
    res.status(400).json({ error: 'New password must be between 6 and 100 characters.' });
    return;
  }

  const nextSalt = crypto.randomBytes(16).toString('hex');
  user.passwordSalt = nextSalt;
  user.passwordHash = hashPassword(newPassword, nextSalt);
  saveStore(true);

  res.json({ ok: true });
});

app.post('/api/auth/forgot-password-request', (req, res) => {
  const identifier = sanitizeText(req.body?.phone || req.body?.email, 120);
  const asPhone = normalizePhone(identifier);
  const asEmail = identifier.toLowerCase();
  const note = sanitizeText(req.body?.note, 160);

  if (!asPhone && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(asEmail)) {
    res.status(400).json({ error: 'Please enter a valid mobile number or email.' });
    return;
  }

  const matchedUser = store.users.find(
    (u) => (asPhone && u.phone === asPhone) || (asEmail && u.email === asEmail)
  );
  if (matchedUser) {
    const fiveMinAgo = Date.now() - 5 * 60 * 1000;
    const recentPending = store.passwordResetRequests.some(
      (r) =>
        r.userId === matchedUser.id &&
        r.status === 'pending' &&
        new Date(r.createdAt).getTime() > fiveMinAgo
    );
    if (!recentPending) {
      store.passwordResetRequests.unshift({
        id: `pwr_${crypto.randomUUID()}`,
        userId: matchedUser.id,
        userName: matchedUser.name,
        userEmail: matchedUser.phone || matchedUser.email,
        note: note || undefined,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      if (store.passwordResetRequests.length > 100) {
        store.passwordResetRequests.length = 100;
      }
      saveStore(true);
    }
  }

  res.json({
    ok: true,
    message:
      'Password reset request sent to Owner Console. You can also reset instantly using Mobile OTP.',
  });
});

app.get('/api/me', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const myHostProfile = store.hosts.find((h) => h.ownerUserId === user.id) || null;
  const transactions = store.transactions.filter((t) => t.userId === user.id).slice(0, 50);
  const calls = store.calls
    .filter((c) => c.callerId === user.id || (myHostProfile && c.hostId === myHostProfile.id))
    .slice(0, 50);
  const callbacks = store.callbacks
    .filter((cb) => cb.requesterId === user.id || (myHostProfile && cb.hostId === myHostProfile.id))
    .slice(0, 30);
  const payouts = store.payouts.filter((p) => p.userId === user.id).slice(0, 30);
  const paymentRequests = store.paymentRequests.filter((p) => p.userId === user.id).slice(0, 20);
  const directMessages = store.directMessages
    .filter((m) => m.senderId === user.id || m.receiverId === user.id)
    .slice(-300);
  const claimedTaskIds = store.completedTaskClaims[user.id] || [];

  res.json({
    user: toPublicUser(user),
    myHostProfile,
    transactions,
    calls,
    callbacks,
    payouts,
    paymentRequests,
    directMessages,
    claimedTaskIds,
  });
});

app.post('/api/tasks/:id/claim', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to claim task coins.' });
    return;
  }
  if (user.role === 'host') {
    res.status(403).json({ error: 'Starter coin tasks are reserved for Viewer accounts.' });
    return;
  }

  const taskId = sanitizeText(req.params.id, 60);
  const task = store.viewerTasks.find((t) => t.id === taskId && t.isActive);
  if (!task) {
    res.status(404).json({ error: 'This task is no longer active.' });
    return;
  }

  const claimed = store.completedTaskClaims[user.id] || [];
  if (claimed.includes(task.id)) {
    res.status(409).json({ error: 'You have already claimed this limited task reward.' });
    return;
  }

  if (task.actionType === 'first_chat') {
    const hasSentChat = store.directMessages.some((m) => m.senderId === user.id);
    if (!hasSentChat) {
      res.status(400).json({
        error: 'Send at least 1 message in the Chats tab first, then tap Claim!',
      });
      return;
    }
  }

  user.coinBalance += task.rewardCoins;
  claimed.push(task.id);
  store.completedTaskClaims[user.id] = claimed;

  const tx: WalletTransaction = {
    id: `tx_${crypto.randomUUID()}`,
    userId: user.id,
    type: 'task_reward',
    amountCoins: task.rewardCoins,
    description: `Task Reward: ${task.title}`,
    createdAt: new Date().toISOString(),
    referenceId: `TASK_${task.id.slice(-6).toUpperCase()}`,
  };
  store.transactions.unshift(tx);
  saveStore();

  sendToUser(user.id, {
    type: 'wallet:updated',
    coinBalance: user.coinBalance,
  });

  res.json({
    user: toPublicUser(user),
    transaction: tx,
    claimedTaskIds: claimed,
  });
});

app.post('/api/wallet/topup', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to top up your wallet.' });
    return;
  }
  if (
    store.settings.upiPaymentsEnabled &&
    (store.settings.upiId.trim().length > 0 || store.settings.scannerImageDataUrl)
  ) {
    res.status(400).json({
      error: 'UPI payment verification is enabled. Please pay via UPI/Scanner and submit your UTR reference.',
    });
    return;
  }

  const packId = sanitizeText(req.body?.packId, 40);
  const pack = store.coinPacks.find((p) => p.id === packId);
  if (!pack) {
    res.status(400).json({ error: 'Invalid coin package selected.' });
    return;
  }

  const totalCoins = pack.coins + pack.bonusCoins;
  user.coinBalance += totalCoins;

  const tx: WalletTransaction = {
    id: `tx_${crypto.randomUUID()}`,
    userId: user.id,
    type: 'recharge',
    amountCoins: totalCoins,
    description: `${pack.label} (${pack.coins} + ${pack.bonusCoins} bonus coins · ₹${pack.priceInr} preview recharge)`,
    createdAt: new Date().toISOString(),
    referenceId: `pay_${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
  };

  store.transactions.unshift(tx);
  saveStore();

  sendToUser(user.id, {
    type: 'wallet:updated',
    coinBalance: user.coinBalance,
  });

  res.json({
    user: toPublicUser(user),
    transaction: tx,
  });
});

app.post('/api/wallet/payment-requests', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to submit a UPI payment.' });
    return;
  }

  const packId = sanitizeText(req.body?.packId, 40);
  const utr = sanitizeText(req.body?.utr, 60);
  const note = sanitizeText(req.body?.note, 160);

  const pack = store.coinPacks.find((p) => p.id === packId);
  if (!pack) {
    res.status(400).json({ error: 'Invalid coin package selected.' });
    return;
  }
  if (utr.length < 6 || !/^[a-zA-Z0-9._-]+$/.test(utr)) {
    res.status(400).json({ error: 'Please enter a valid UTR / UPI Transaction ID (at least 6 characters).' });
    return;
  }
  const duplicatePending = store.paymentRequests.some(
    (p) => p.utr.toLowerCase() === utr.toLowerCase() && p.status !== 'rejected'
  );
  if (duplicatePending) {
    res.status(409).json({ error: 'This UTR / Transaction ID has already been submitted.' });
    return;
  }

  const pr: CoinPaymentRequest = {
    id: `pr_${crypto.randomUUID()}`,
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    packId: pack.id,
    packLabel: pack.label,
    coins: pack.coins,
    bonusCoins: pack.bonusCoins,
    amountInr: pack.priceInr,
    utr,
    note,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  store.paymentRequests.unshift(pr);
  saveStore(true);

  res.status(201).json({ paymentRequest: pr });
});

app.post('/api/membership/subscribe', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to activate a Membership pass.' });
    return;
  }

  const tierId = sanitizeText(req.body?.tierId, 20) as Exclude<MembershipTierId, 'none'>;
  const plan = store.membershipPlans.find((p) => p.id === tierId);
  if (!plan) {
    res.status(400).json({ error: 'Invalid membership plan selected.' });
    return;
  }

  const upiActive = Boolean(
    store.settings.upiPaymentsEnabled &&
      (store.settings.upiId.trim().length > 0 || store.settings.scannerImageDataUrl)
  );

  if (upiActive) {
    const utr = sanitizeText(req.body?.utr, 60);
    const note = sanitizeText(req.body?.note, 160);
    if (utr.length < 6 || !/^[a-zA-Z0-9._-]+$/.test(utr)) {
      res.status(400).json({
        error: 'Please enter a valid 6+ character UPI UTR / Transaction ID after payment.',
      });
      return;
    }
    const duplicatePending = store.paymentRequests.some(
      (p) => p.utr.toLowerCase() === utr.toLowerCase() && p.status !== 'rejected'
    );
    if (duplicatePending) {
      res.status(409).json({ error: 'This UTR / Transaction ID has already been submitted.' });
      return;
    }

    const pr: CoinPaymentRequest = {
      id: `pr_${crypto.randomUUID()}`,
      userId: user.id,
      userName: user.name,
      userEmail: user.phone || user.email,
      packId: `membership_${plan.id}`,
      packLabel: `${plan.name} Membership (30 Days)`,
      coins: plan.monthlyBonusCoins,
      bonusCoins: 0,
      amountInr: plan.priceInr,
      utr,
      note: note || `VIP Pass: ${plan.callDiscountPercent}% call discount + ${plan.monthlyBonusCoins} coins`,
      membershipTierId: plan.id,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    store.paymentRequests.unshift(pr);
    saveStore(true);
    res.status(201).json({ pending: true, paymentRequest: pr });
    return;
  }

  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  user.membershipTier = plan.id;
  user.membershipExpiresAt = expiresAt;
  user.membershipDiscountPercent = plan.callDiscountPercent;
  user.coinBalance += plan.monthlyBonusCoins;

  const tx: WalletTransaction = {
    id: `tx_${crypto.randomUUID()}`,
    userId: user.id,
    type: 'membership_bonus',
    amountCoins: plan.monthlyBonusCoins,
    description: `${plan.name} Membership Activated (+${plan.monthlyBonusCoins} coins · ₹${plan.priceInr})`,
    createdAt: new Date().toISOString(),
    referenceId: `VIP_${plan.id.toUpperCase()}_${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
  };
  store.transactions.unshift(tx);
  saveStore(true);

  sendToUser(user.id, {
    type: 'wallet:updated',
    coinBalance: user.coinBalance,
  });

  res.json({
    pending: false,
    user: toPublicUser(user),
    transaction: tx,
  });
});

app.post('/api/hosts/profile', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (user.gender !== 'female') {
    res.status(403).json({ error: 'Host profiles are available exclusively for female creators.' });
    return;
  }

  const displayName = sanitizeText(req.body?.displayName, 50);
  const city = sanitizeText(req.body?.city, 40);
  const headline = sanitizeText(req.body?.headline, 120);
  const bio = sanitizeText(req.body?.bio, 400);
  const supportsVideo = Boolean(req.body?.supportsVideo);
  const supportsAudio = req.body?.supportsAudio !== false;

  const audioRate = Number(req.body?.audioRatePerMin);
  const videoRate = Number(req.body?.videoRatePerMin);

  if (displayName.length < 2 || city.length < 2 || headline.length < 6 || bio.length < 10) {
    res.status(400).json({ error: 'Please fill out your name, city, headline, and bio.' });
    return;
  }
  if (
    !Number.isFinite(audioRate) ||
    audioRate < store.settings.minAudioRate ||
    audioRate > store.settings.maxAudioRate
  ) {
    res.status(400).json({
      error: `Audio rate must be between ${store.settings.minAudioRate} and ${store.settings.maxAudioRate} coins/min.`,
    });
    return;
  }
  if (
    !Number.isFinite(videoRate) ||
    videoRate < store.settings.minVideoRate ||
    videoRate > store.settings.maxVideoRate
  ) {
    res.status(400).json({
      error: `Video rate must be between ${store.settings.minVideoRate} and ${store.settings.maxVideoRate} coins/min.`,
    });
    return;
  }

  const rawLanguages = Array.isArray(req.body?.languages) ? req.body.languages : [];
  const languages = rawLanguages
    .map((l: unknown) => sanitizeText(l, 24))
    .filter((l: string) => l.length > 0)
    .slice(0, 5);
  if (languages.length === 0) languages.push('Hindi', 'English');

  const rawTopics = Array.isArray(req.body?.topics) ? req.body.topics : [];
  const topics = rawTopics
    .map((t: unknown) => sanitizeText(t, 30))
    .filter((t: string) => t.length > 0)
    .slice(0, 4);
  if (topics.length === 0) topics.push('Daily Chat');

  let host = store.hosts.find((h) => h.ownerUserId === user.id);
  if (host) {
    host.displayName = displayName;
    host.city = city;
    host.headline = headline;
    host.bio = bio;
    host.languages = languages;
    host.topics = topics;
    host.audioRatePerMin = Math.round(audioRate);
    host.videoRatePerMin = Math.round(videoRate);
    host.supportsVideo = supportsVideo;
    host.supportsAudio = supportsAudio;
  } else {
    host = {
      id: `host_${crypto.randomBytes(6).toString('hex')}`,
      ownerUserId: user.id,
      displayName,
      city,
      headline,
      bio,
      languages,
      topics,
      audioRatePerMin: Math.round(audioRate),
      videoRatePerMin: Math.round(videoRate),
      avatarUrl: isSafeAvatarUrl(req.body?.avatarUrl),
      rating: 5.0,
      totalCalls: 0,
      isOnline: false,
      isBusy: false,
      supportsVideo,
      supportsAudio,
      isFeaturedDirectory: false,
      totalEarnedCoins: 0,
      verificationStatus: 'unverified',
    };
    store.hosts.unshift(host);
  }

  user.isHost = true;
  saveStore();
  broadcastHosts();

  res.json({
    user: toPublicUser(user),
    hostProfile: host,
    hosts: store.hosts.map(toPublicHost),
  });
});

app.post('/api/hosts/verification', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (user.gender !== 'female') {
    res.status(403).json({ error: 'Host verification is available exclusively for female creators.' });
    return;
  }
  const host = store.hosts.find((h) => h.ownerUserId === user.id);
  if (!host) {
    res.status(404).json({ error: 'Please publish your Host profile first before submitting verification.' });
    return;
  }

  const verificationNote = sanitizeText(req.body?.verificationNote, 300);
  const docUrl =
    req.body?.verificationDocDataUrl === null
      ? null
      : isSafeImageDataUrl(req.body?.verificationDocDataUrl);

  if (req.body?.verificationDocDataUrl && !docUrl) {
    res.status(400).json({ error: 'Invalid verification photo format (PNG, JPG, or WebP under 750KB required).' });
    return;
  }
  if (verificationNote.length < 4 && !docUrl) {
    res.status(400).json({ error: 'Please upload a selfie/ID photo or enter verification details for the Owner.' });
    return;
  }

  host.verificationNote = verificationNote;
  if (docUrl !== undefined && req.body?.verificationDocDataUrl !== undefined) {
    host.verificationDocDataUrl = docUrl;
  }
  host.verificationStatus = 'verifying';
  host.verificationSubmittedAt = new Date().toISOString();
  host.verificationUpdatedAt = host.verificationSubmittedAt;

  saveStore();
  broadcastHosts();

  res.json({
    hostProfile: host,
    hosts: store.hosts.map(toPublicHost),
  });
});

app.post('/api/hosts/status', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (user.gender !== 'female') {
    res.status(403).json({ error: 'Only female creators can go online as Host.' });
    return;
  }

  const host = store.hosts.find((h) => h.ownerUserId === user.id);
  if (!host) {
    res.status(404).json({ error: 'Create your host profile first before going online.' });
    return;
  }

  const nextOnline = Boolean(req.body?.isOnline);
  if (
    nextOnline &&
    store.settings.requireVerificationToGoOnline &&
    host.verificationStatus !== 'verified'
  ) {
    res.status(403).json({
      error: 'Owner verification is required before going online. Please submit verification in Host Desk.',
    });
    return;
  }
  if (nextOnline && (!userSockets.has(user.id) || userSockets.get(user.id)!.size === 0)) {
    res.status(409).json({ error: 'Live connection is still syncing. Please retry in a second.' });
    return;
  }

  host.isOnline = nextOnline;
  if (!nextOnline) {
    host.isBusy = false;
  }

  saveStore();
  broadcastHosts();

  res.json({ hostProfile: host, hosts: store.hosts.map(toPublicHost) });
});

app.post('/api/callbacks', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to request a callback.' });
    return;
  }

  const hostId = sanitizeText(req.body?.hostId, 60);
  const mode: CallMode = req.body?.mode === 'video' ? 'video' : 'audio';
  const preferredTime = sanitizeText(req.body?.preferredTime, 50) || 'This Evening';
  const note = sanitizeText(req.body?.note, 220);

  const host = store.hosts.find((h) => h.id === hostId);
  if (!host) {
    res.status(404).json({ error: 'Host not found.' });
    return;
  }
  if (host.ownerUserId === user.id) {
    res.status(400).json({ error: 'You cannot schedule a callback with yourself.' });
    return;
  }

  const cb: CallbackRequest = {
    id: `cb_${crypto.randomUUID()}`,
    requesterId: user.id,
    requesterName: user.name,
    hostId: host.id,
    hostName: host.displayName,
    mode,
    preferredTime,
    note,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  store.callbacks.unshift(cb);
  saveStore();

  sendToUser(host.ownerUserId, {
    type: 'callback:new',
    callback: cb,
  });

  res.status(201).json({ callback: cb });
});

app.post('/api/payouts', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const host = store.hosts.find((h) => h.ownerUserId === user.id);
  if (!host) {
    res.status(403).json({ error: 'Only registered Hosts can request payouts.' });
    return;
  }

  const amountCoins = Math.floor(Number(req.body?.amountCoins));
  const method = req.body?.method === 'bank' ? 'bank' : 'upi';
  const destination = sanitizeText(req.body?.destination, 100);

  const minCoins = store.settings.minPayoutCoins;
  if (!Number.isFinite(amountCoins) || amountCoins < minCoins) {
    res.status(400).json({ error: `Minimum withdrawal is ${minCoins} coins.` });
    return;
  }
  if (amountCoins > user.coinBalance) {
    res.status(400).json({ error: 'Requested coins exceed your available balance.' });
    return;
  }
  if (destination.length < 4) {
    res.status(400).json({ error: 'Please enter a valid UPI ID or Bank Account details.' });
    return;
  }

  user.coinBalance -= amountCoins;
  const amountInr = Math.round(amountCoins * store.settings.coinToInrPayoutRate);

  const payout: PayoutRequest = {
    id: `pay_${crypto.randomUUID()}`,
    userId: user.id,
    hostName: host.displayName,
    amountCoins,
    amountInr,
    method,
    destination,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  const tx: WalletTransaction = {
    id: `tx_${crypto.randomUUID()}`,
    userId: user.id,
    type: 'payout_request',
    amountCoins: -amountCoins,
    description: `Payout request via ${method.toUpperCase()} (${destination}) · ₹${amountInr}`,
    createdAt: new Date().toISOString(),
    referenceId: `WD_${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
  };

  store.payouts.unshift(payout);
  store.transactions.unshift(tx);
  saveStore();

  res.status(201).json({
    user: toPublicUser(user),
    payout,
    transaction: tx,
  });
});

app.post('/api/reports', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to submit a safety report.' });
    return;
  }

  const targetHostId = sanitizeText(req.body?.targetHostId, 60);
  const reason = sanitizeText(req.body?.reason, 80);
  const details = sanitizeText(req.body?.details, 400);

  if (!targetHostId || !reason) {
    res.status(400).json({ error: 'Please select a reason for the safety report.' });
    return;
  }

  const report: SafetyReport = {
    id: `rep_${crypto.randomUUID()}`,
    reporterId: user.id,
    targetHostId,
    reason,
    details,
    status: 'open',
    createdAt: new Date().toISOString(),
  };

  store.reports.unshift(report);
  saveStore();

  res.status(201).json({ report });
});

app.get('/api/chats', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const directMessages = store.directMessages
    .filter((m) => m.senderId === user.id || m.receiverId === user.id)
    .slice(-300);
  res.json({ directMessages });
});

app.post('/api/chats/:peerUserId', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to send messages.' });
    return;
  }

  const peerUserId = sanitizeText(req.params.peerUserId, 80);
  const text = sanitizeText(req.body?.text, 500);
  if (!peerUserId || !text) {
    res.status(400).json({ error: 'Please enter a message before sending.' });
    return;
  }
  if (peerUserId === user.id) {
    res.status(400).json({ error: 'You cannot message yourself.' });
    return;
  }

  const peerHost = store.hosts.find((h) => h.ownerUserId === peerUserId);
  const peerAccount = store.users.find((u) => u.id === peerUserId);
  const receiverName = peerHost?.displayName || peerAccount?.name;

  if (!receiverName) {
    res.status(404).json({ error: 'Recipient not found.' });
    return;
  }

  const message: DirectMessage = {
    id: `dm_${crypto.randomUUID()}`,
    senderId: user.id,
    senderName: user.name,
    receiverId: peerUserId,
    receiverName,
    text,
    sentAt: new Date().toISOString(),
  };

  store.directMessages.push(message);
  if (store.directMessages.length > 2000) {
    store.directMessages = store.directMessages.slice(-2000);
  }
  saveStore();

  sendToUser(peerUserId, { type: 'dm:new', message });
  sendToUser(user.id, { type: 'dm:new', message });

  res.status(201).json({ message });
});

// Owner / Admin Routes
app.get('/api/owner/status', (_req, res) => {
  const envPass = getConfiguredEnvPasscode();
  const viaEnv = envPass.length > 0;
  const hasPin = Boolean(store.ownerAdminHash && store.ownerAdminSalt);
  const configured = viaEnv || hasPin;
  const ownerUser = store.ownerUserId
    ? store.users.find((u) => u.id === store.ownerUserId)
    : store.users.find((u) => u.phone === store.ownerPhone || u.email === getEffectiveOwnerEmail());
  res.json({
    configured,
    viaEnv,
    hasPin,
    ownerAccountExists: Boolean(ownerUser),
    ownerBound: Boolean(store.ownerUserId),
    ownerPhoneMasked: maskPhone(ownerUser?.phone || store.ownerPhone),
    ownerEmail: getEffectiveOwnerEmail(),
  });
});

app.post('/api/owner/session-from-user', (req, res) => {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in first.' });
    return;
  }
  if (!isUserOwner(user)) {
    res.status(403).json({ error: 'This account does not have Owner permissions.' });
    return;
  }
  res.json({ token: signOwnerToken() });
});

app.post('/api/owner/login-phone', (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!phone) {
    res.status(400).json({ error: 'Please enter your Owner 10-digit mobile number.' });
    return;
  }

  const user = store.users.find((u) => u.phone === phone);
  if (!user || !isUserOwner(user)) {
    res.status(403).json({
      error:
        'This mobile number is not registered as the Platform Owner yet. Create your Owner account first or use Owner PIN.',
    });
    return;
  }

  if (otp) {
    const check = verifyOtpChallenge(phone, 'owner', otp);
    if (!check.ok) {
      res.status(401).json({ error: check.error });
      return;
    }
    res.json({ token: signOwnerToken() });
    return;
  }

  if (!verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({ error: 'Incorrect account password. Try signing in with Owner OTP.' });
    return;
  }
  res.json({ token: signOwnerToken() });
});

app.post('/api/owner/login-email', (req, res) => {
  const email = sanitizeText(req.body?.email, 120).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const ownerEmail = getEffectiveOwnerEmail();
  if (email !== ownerEmail && !store.users.some((u) => u.email === email && isUserOwner(u))) {
    res.status(403).json({ error: 'This email is not registered as the Platform Owner.' });
    return;
  }
  const user = store.users.find((u) => u.email === email && isUserOwner(u));
  if (!user) {
    res.status(404).json({
      error:
        'Owner account is not created yet on this server. Create your account with Mobile + OTP first or use Owner PIN.',
    });
    return;
  }
  if (!verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({
      error:
        'Incorrect account password. Use Mobile + OTP or update your password from Security.',
    });
    return;
  }
  res.json({ token: signOwnerToken() });
});

app.post('/api/owner/claim', (req, res) => {
  const envPass = getConfiguredEnvPasscode();
  if (envPass.length > 0 || store.ownerAdminHash) {
    res.status(409).json({ error: 'Owner passcode is already configured. Please sign in.' });
    return;
  }

  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (passcode.length < 6 || passcode.length > 100) {
    res.status(400).json({ error: 'Owner passcode must be between 6 and 100 characters.' });
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  store.ownerAdminSalt = salt;
  store.ownerAdminHash = hashPassword(passcode, salt);
  saveStore(true);

  res.status(201).json({ token: signOwnerToken() });
});

app.post('/api/owner/login', (req, res) => {
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (!passcode) {
    res.status(400).json({ error: 'Please enter the Owner passcode.' });
    return;
  }

  if (store.ownerAdminHash && store.ownerAdminSalt) {
    if (verifyPassword(passcode, store.ownerAdminSalt, store.ownerAdminHash)) {
      res.json({ token: signOwnerToken() });
      return;
    }
  }

  const envPass = getConfiguredEnvPasscode();
  if (envPass.length > 0 && verifyEnvPasscode(passcode, envPass)) {
    res.json({ token: signOwnerToken() });
    return;
  }

  if (!store.ownerAdminHash && envPass.length === 0) {
    res.status(400).json({ error: 'Owner PIN has not been set up yet.' });
    return;
  }

  res.status(401).json({ error: 'Incorrect Owner PIN/passcode.' });
});

app.post('/api/owner/change-passcode', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }

  const newPasscode =
    typeof req.body?.newPasscode === 'string' ? req.body.newPasscode.trim() : '';
  if (newPasscode.length < 6 || newPasscode.length > 100) {
    res.status(400).json({ error: 'New PIN/passcode must be between 6 and 100 characters.' });
    return;
  }

  const newSalt = crypto.randomBytes(16).toString('hex');
  store.ownerAdminSalt = newSalt;
  store.ownerAdminHash = hashPassword(newPasscode, newSalt);
  saveStore(true);

  res.json({ ok: true, token: signOwnerToken() });
});

app.post('/api/owner/setup-owner-account', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const name = sanitizeText(req.body?.name, 60);
  const phone = normalizePhone(req.body?.phone);
  if (password.length < 6 || password.length > 100) {
    res.status(400).json({ error: 'Password must be between 6 and 100 characters.' });
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  const existing = store.ownerUserId
    ? store.users.find((u) => u.id === store.ownerUserId)
    : store.users.find((u) => u.email === getEffectiveOwnerEmail());

  if (existing) {
    existing.passwordSalt = salt;
    existing.passwordHash = passwordHash;
    if (phone) {
      existing.phone = phone;
      store.ownerPhone = phone;
    }
    if (name.length >= 2) {
      existing.name = name;
    }
    store.ownerUserId = existing.id;
  } else {
    const newUser: StoredUser = {
      id: `usr_${crypto.randomUUID()}`,
      name: name.length >= 2 ? name : 'Anjali Kushwah',
      email: getEffectiveOwnerEmail(),
      phone: phone || undefined,
      gender: 'female',
      role: 'viewer',
      passwordHash,
      passwordSalt: salt,
      coinBalance: 50,
      isHost: false,
      membershipTier: 'none',
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    store.ownerUserId = newUser.id;
    store.ownerPhone = newUser.phone;
    store.transactions.unshift({
      id: `tx_${crypto.randomUUID()}`,
      userId: newUser.id,
      type: 'welcome_bonus',
      amountCoins: 50,
      description: 'Owner account starter coins',
      createdAt: new Date().toISOString(),
      referenceId: `welcome_${newUser.id.slice(0, 8)}`,
    });
  }

  saveStore(true);
  res.json({ ok: true, ownerAccountExists: true });
});

app.post('/api/owner/users/:id/make-owner', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const userId = sanitizeText(req.params.id, 80);
  const targetUser = store.users.find((u) => u.id === userId);
  if (!targetUser) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }
  store.ownerUserId = targetUser.id;
  store.ownerPhone = targetUser.phone;
  store.ownerEmail = targetUser.email;
  saveStore(true);
  res.json(buildOwnerOverview());
});

app.post('/api/owner/users/:id/membership', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const userId = sanitizeText(req.params.id, 80);
  const tierId = sanitizeText(req.body?.tierId, 20) as MembershipTierId;
  const targetUser = store.users.find((u) => u.id === userId);
  if (!targetUser) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }

  if (tierId === 'none') {
    targetUser.membershipTier = 'none';
    targetUser.membershipExpiresAt = undefined;
    targetUser.membershipDiscountPercent = 0;
  } else {
    const plan = store.membershipPlans.find((p) => p.id === tierId);
    if (!plan) {
      res.status(400).json({ error: 'Invalid membership tier.' });
      return;
    }
    targetUser.membershipTier = plan.id;
    targetUser.membershipExpiresAt = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000
    ).toISOString();
    targetUser.membershipDiscountPercent = plan.callDiscountPercent;
    targetUser.coinBalance += plan.monthlyBonusCoins;
    store.transactions.unshift({
      id: `tx_${crypto.randomUUID()}`,
      userId: targetUser.id,
      type: 'membership_bonus',
      amountCoins: plan.monthlyBonusCoins,
      description: `Owner granted ${plan.name} VIP Membership (+${plan.monthlyBonusCoins} coins)`,
      createdAt: new Date().toISOString(),
      referenceId: `VIP_OWN_${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    });
  }

  saveStore(true);
  sendToUser(targetUser.id, {
    type: 'wallet:updated',
    coinBalance: targetUser.coinBalance,
  });
  res.json(buildOwnerOverview());
});

function buildOwnerOverview() {
  let grossRevenueInr = 0;
  let totalRechargedCoins = 0;
  for (const tx of store.transactions) {
    if ((tx.type === 'recharge' || tx.type === 'membership_bonus') && tx.amountCoins > 0) {
      totalRechargedCoins += tx.amountCoins;
      const inrMatch = tx.description.match(/₹(\d+)/);
      if (inrMatch) {
        grossRevenueInr += Number(inrMatch[1]);
      }
    }
  }

  let totalCallCoinsBilled = 0;
  let hostShareCoins = 0;
  for (const c of store.calls) {
    totalCallCoinsBilled += c.totalCoinsCharged || 0;
    hostShareCoins += c.hostEarnedCoins || 0;
  }
  const platformCommissionCoins = Math.max(0, totalCallCoinsBilled - hostShareCoins);

  const pendingPayouts = store.payouts.filter((p) => p.status === 'pending' || p.status === 'processing');
  const pendingPayoutsInr = pendingPayouts.reduce((sum, p) => sum + p.amountInr, 0);
  const pendingPaymentRequestsCount = store.paymentRequests.filter((p) => p.status === 'pending').length;

  const hostsForOwner: OwnerHostRecord[] = store.hosts.map((h) => {
    const ownerUser = store.users.find((u) => u.id === h.ownerUserId);
    return {
      ...h,
      verificationStatus: h.verificationStatus || 'unverified',
      ownerEmail: ownerUser?.phone || ownerUser?.email,
    };
  });

  const onlineUserIds = new Set<string>();
  for (const [uid, sockets] of userSockets.entries()) {
    if (sockets.size > 0) onlineUserIds.add(uid);
  }

  const usersForOwner: OwnerUserSummary[] = store.users
    .map((u) => {
      const mem = getActiveMembershipInfo(u);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        gender: u.gender,
        role: u.role,
        coinBalance: u.coinBalance,
        isOnline: onlineUserIds.has(u.id),
        isOwner: isUserOwner(u),
        membershipTier: mem.tier,
        tasksClaimedCount: (store.completedTaskClaims[u.id] || []).length,
        createdAt: u.createdAt,
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const onlineViewersCount = usersForOwner.filter((u) => u.role === 'viewer' && u.isOnline).length;
  const activeMembersCount = usersForOwner.filter(
    (u) => u.membershipTier && u.membershipTier !== 'none'
  ).length;
  const totalTasksClaimed = Object.values(store.completedTaskClaims).reduce(
    (sum, list) => sum + list.length,
    0
  );

  return {
    metrics: {
      grossRevenueInr,
      totalRechargedCoins,
      totalCallCoinsBilled,
      platformCommissionCoins,
      hostShareCoins,
      hostSharePercent: store.settings.hostSharePercent,
      platformSharePercent: 100 - store.settings.hostSharePercent,
      totalUsers: store.users.length,
      totalViewers: store.users.filter((u) => u.role === 'viewer').length,
      totalHosts: store.hosts.length,
      onlineHosts: store.hosts.filter((h) => h.isOnline).length,
      onlineViewersCount,
      onlineUsersCount: onlineUserIds.size,
      activeLiveConnections: wss.clients.size,
      appDownloadsCount: store.appStats.totalInstalls,
      totalAppVisits: store.appStats.totalVisits,
      totalDirectMessages: store.directMessages.length,
      totalTasksClaimed,
      verifiedHosts: hostsForOwner.filter((h) => h.verificationStatus === 'verified').length,
      verifyingHosts: hostsForOwner.filter(
        (h) => h.verificationStatus === 'verifying' || h.verificationStatus === 'unverified'
      ).length,
      totalCalls: store.calls.length,
      pendingPayoutsCount: pendingPayouts.length,
      pendingPayoutsInr,
      pendingPaymentRequestsCount,
      pendingPasswordResetsCount: store.passwordResetRequests.filter(
        (r) => r.status === 'pending'
      ).length,
      activeMembersCount,
      ownerBound: Boolean(store.ownerUserId),
      ownerPhone: maskPhone(store.ownerPhone),
    },
    settings: store.settings,
    coinPacks: store.coinPacks,
    membershipPlans: store.membershipPlans,
    viewerTasks: store.viewerTasks,
    users: usersForOwner,
    passwordResetRequests: store.passwordResetRequests.slice(0, 60),
    paymentRequests: store.paymentRequests.slice(0, 80),
    payouts: store.payouts.slice(0, 60),
    hosts: hostsForOwner,
    reports: store.reports.slice(0, 50),
    calls: store.calls.slice(0, 50),
    transactions: store.transactions.slice(0, 80),
  };
}

app.get('/api/owner/overview', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  res.json(buildOwnerOverview());
});

app.post('/api/owner/settings', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }

  const body = req.body || {};
  const nextSettings: PlatformSettings = { ...store.settings };

  if (typeof body.upiPaymentsEnabled === 'boolean') {
    nextSettings.upiPaymentsEnabled = body.upiPaymentsEnabled;
  }
  if (typeof body.upiId === 'string') {
    const upi = sanitizeText(body.upiId, 80);
    if (upi && !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+$/.test(upi)) {
      res.status(400).json({ error: 'Please enter a valid UPI ID (e.g. name@okicici).' });
      return;
    }
    nextSettings.upiId = upi;
  }
  if (typeof body.payeeName === 'string') {
    nextSettings.payeeName = sanitizeText(body.payeeName, 80) || 'Milaap Official';
  }
  if (typeof body.paymentNote === 'string') {
    nextSettings.paymentNote = sanitizeText(body.paymentNote, 300);
  }
  if (body.scannerImageDataUrl !== undefined) {
    if (body.scannerImageDataUrl === null || body.scannerImageDataUrl === '') {
      nextSettings.scannerImageDataUrl = null;
    } else {
      const safeImg = isSafeImageDataUrl(body.scannerImageDataUrl);
      if (!safeImg) {
        res.status(400).json({ error: 'Invalid scanner QR image (PNG, JPG, or WebP under 750KB required).' });
        return;
      }
      nextSettings.scannerImageDataUrl = safeImg;
    }
  }
  if (body.hostSharePercent !== undefined) {
    const val = Math.round(Number(body.hostSharePercent));
    if (!Number.isFinite(val) || val < 10 || val > 95) {
      res.status(400).json({ error: 'Host revenue share must be between 10% and 95%.' });
      return;
    }
    nextSettings.hostSharePercent = val;
  }
  if (body.coinToInrPayoutRate !== undefined) {
    const val = Number(body.coinToInrPayoutRate);
    if (!Number.isFinite(val) || val < 0.1 || val > 10) {
      res.status(400).json({ error: 'Coin payout value must be between ₹0.10 and ₹10.00 per coin.' });
      return;
    }
    nextSettings.coinToInrPayoutRate = Math.round(val * 100) / 100;
  }
  if (body.minPayoutCoins !== undefined) {
    const val = Math.round(Number(body.minPayoutCoins));
    if (!Number.isFinite(val) || val < 10 || val > 10000) {
      res.status(400).json({ error: 'Minimum payout coins must be between 10 and 10,000.' });
      return;
    }
    nextSettings.minPayoutCoins = val;
  }
  if (body.minAudioRate !== undefined) {
    const val = Math.round(Number(body.minAudioRate));
    if (!Number.isFinite(val) || val < 1 || val > 500) {
      res.status(400).json({ error: 'Min audio rate must be between 1 and 500.' });
      return;
    }
    nextSettings.minAudioRate = val;
  }
  if (body.maxAudioRate !== undefined) {
    const val = Math.round(Number(body.maxAudioRate));
    if (!Number.isFinite(val) || val < nextSettings.minAudioRate || val > 2000) {
      res.status(400).json({ error: 'Max audio rate must be >= min audio rate and <= 2000.' });
      return;
    }
    nextSettings.maxAudioRate = val;
  }
  if (body.minVideoRate !== undefined) {
    const val = Math.round(Number(body.minVideoRate));
    if (!Number.isFinite(val) || val < 1 || val > 1000) {
      res.status(400).json({ error: 'Min video rate must be between 1 and 1000.' });
      return;
    }
    nextSettings.minVideoRate = val;
  }
  if (body.maxVideoRate !== undefined) {
    const val = Math.round(Number(body.maxVideoRate));
    if (!Number.isFinite(val) || val < nextSettings.minVideoRate || val > 5000) {
      res.status(400).json({ error: 'Max video rate must be >= min video rate and <= 5000.' });
      return;
    }
    nextSettings.maxVideoRate = val;
  }
  if (typeof body.requireVerificationToGoOnline === 'boolean') {
    nextSettings.requireVerificationToGoOnline = body.requireVerificationToGoOnline;
    if (nextSettings.requireVerificationToGoOnline) {
      for (const h of store.hosts) {
        if (h.isOnline && h.verificationStatus !== 'verified') {
          h.isOnline = false;
          h.isBusy = false;
        }
      }
      broadcastHosts();
    }
  }

  store.settings = nextSettings;
  saveStore();
  broadcastAll({
    type: 'settings:updated',
    settings: store.settings,
    coinPacks: store.coinPacks,
    viewerTasks: store.viewerTasks.filter((t) => t.isActive),
  });

  res.json(buildOwnerOverview());
});

app.post('/api/owner/coin-packs', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }

  const id = sanitizeText(req.body?.id, 40) || `pack_${crypto.randomBytes(4).toString('hex')}`;
  const label = sanitizeText(req.body?.label, 50);
  const subtitle = sanitizeText(req.body?.subtitle, 100);
  const coins = Math.round(Number(req.body?.coins));
  const bonusCoins = Math.round(Number(req.body?.bonusCoins || 0));
  const priceInr = Math.round(Number(req.body?.priceInr));

  if (label.length < 2) {
    res.status(400).json({ error: 'Pack label must be at least 2 characters.' });
    return;
  }
  if (!Number.isFinite(coins) || coins < 10 || coins > 100000) {
    res.status(400).json({ error: 'Coins must be between 10 and 100,000.' });
    return;
  }
  if (!Number.isFinite(bonusCoins) || bonusCoins < 0 || bonusCoins > 50000) {
    res.status(400).json({ error: 'Bonus coins must be 0 or greater.' });
    return;
  }
  if (!Number.isFinite(priceInr) || priceInr < 1 || priceInr > 100000) {
    res.status(400).json({ error: 'Price in ₹ must be between 1 and 100,000.' });
    return;
  }

  const existing = store.coinPacks.find((p) => p.id === id);
  if (existing) {
    existing.label = label;
    existing.subtitle = subtitle;
    existing.coins = coins;
    existing.bonusCoins = bonusCoins;
    existing.priceInr = priceInr;
  } else {
    store.coinPacks.push({
      id,
      label,
      subtitle: subtitle || `${coins + bonusCoins} total coins`,
      coins,
      bonusCoins,
      priceInr,
    });
  }

  saveStore();
  broadcastAll({
    type: 'settings:updated',
    settings: store.settings,
    coinPacks: store.coinPacks,
    viewerTasks: store.viewerTasks.filter((t) => t.isActive),
  });

  res.json(buildOwnerOverview());
});

app.delete('/api/owner/coin-packs/:id', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  if (store.coinPacks.length <= 1) {
    res.status(400).json({ error: 'At least one coin pack must remain active.' });
    return;
  }
  const packId = sanitizeText(req.params.id, 40);
  const idx = store.coinPacks.findIndex((p) => p.id === packId);
  if (idx === -1) {
    res.status(404).json({ error: 'Coin pack not found.' });
    return;
  }
  store.coinPacks.splice(idx, 1);
  saveStore();
  broadcastAll({
    type: 'settings:updated',
    settings: store.settings,
    coinPacks: store.coinPacks,
    viewerTasks: store.viewerTasks.filter((t) => t.isActive),
  });
  res.json(buildOwnerOverview());
});

app.post('/api/owner/tasks', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }

  const id = sanitizeText(req.body?.id, 60) || `task_${crypto.randomBytes(4).toString('hex')}`;
  const title = sanitizeText(req.body?.title, 80);
  const description = sanitizeText(req.body?.description, 200);
  const rewardCoins = Math.round(Number(req.body?.rewardCoins));
  const rawAction = req.body?.actionType as ViewerTaskActionType;
  const actionType: ViewerTaskActionType =
    rawAction === 'daily_checkin' ||
    rawAction === 'first_chat' ||
    rawAction === 'save_favorite' ||
    rawAction === 'join_telegram' ||
    rawAction === 'custom'
      ? rawAction
      : 'custom';
  const rawUrl = sanitizeText(req.body?.actionUrl, 200);
  const actionUrl =
    rawUrl && /^https?:\/\//i.test(rawUrl) ? rawUrl : undefined;
  const isActive = req.body?.isActive !== false;

  if (title.length < 2) {
    res.status(400).json({ error: 'Task title must be at least 2 characters.' });
    return;
  }
  if (!Number.isFinite(rewardCoins) || rewardCoins < 1 || rewardCoins > 1000) {
    res.status(400).json({ error: 'Task reward coins must be between 1 and 1,000.' });
    return;
  }

  const existing = store.viewerTasks.find((t) => t.id === id);
  if (existing) {
    existing.title = title;
    existing.description = description || existing.description;
    existing.rewardCoins = rewardCoins;
    existing.actionType = actionType;
    existing.actionUrl = actionUrl;
    existing.isActive = isActive;
  } else {
    store.viewerTasks.unshift({
      id,
      title,
      description: description || `Complete "${title}" to earn ${rewardCoins} limited coins.`,
      rewardCoins,
      actionType,
      actionUrl,
      isActive,
      createdAt: new Date().toISOString(),
    });
  }

  saveStore();
  broadcastAll({
    type: 'settings:updated',
    settings: store.settings,
    coinPacks: store.coinPacks,
    viewerTasks: store.viewerTasks.filter((t) => t.isActive),
  });
  res.json(buildOwnerOverview());
});

app.delete('/api/owner/tasks/:id', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const taskId = sanitizeText(req.params.id, 60);
  const idx = store.viewerTasks.findIndex((t) => t.id === taskId);
  if (idx === -1) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }
  store.viewerTasks.splice(idx, 1);
  saveStore();
  broadcastAll({
    type: 'settings:updated',
    settings: store.settings,
    coinPacks: store.coinPacks,
    viewerTasks: store.viewerTasks.filter((t) => t.isActive),
  });
  res.json(buildOwnerOverview());
});

app.post('/api/owner/users/:id/coins', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const userId = sanitizeText(req.params.id, 80);
  const deltaCoins = Math.round(Number(req.body?.deltaCoins));
  const reason = sanitizeText(req.body?.reason, 140);

  if (!Number.isFinite(deltaCoins) || deltaCoins === 0 || Math.abs(deltaCoins) > 100000) {
    res.status(400).json({ error: 'Coin adjustment must be a non-zero number (max 100,000).' });
    return;
  }

  const targetUser = store.users.find((u) => u.id === userId);
  if (!targetUser) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }

  const prevBalance = targetUser.coinBalance;
  const nextBalance = Math.max(0, prevBalance + deltaCoins);
  const actualDelta = nextBalance - prevBalance;
  targetUser.coinBalance = nextBalance;

  if (actualDelta !== 0) {
    store.transactions.unshift({
      id: `tx_${crypto.randomUUID()}`,
      userId: targetUser.id,
      type: 'owner_adjustment',
      amountCoins: actualDelta,
      description:
        reason ||
        (actualDelta > 0
          ? `Owner bonus: +${actualDelta} coins credited`
          : `Owner adjustment: ${actualDelta} coins deducted`),
      createdAt: new Date().toISOString(),
      referenceId: `OWN_${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    });
  }

  saveStore();
  sendToUser(targetUser.id, {
    type: 'wallet:updated',
    coinBalance: targetUser.coinBalance,
  });

  res.json(buildOwnerOverview());
});

app.post('/api/owner/users/:id/reset-password', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const userId = sanitizeText(req.params.id, 80);
  const newPassword =
    typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';

  if (newPassword.length < 6 || newPassword.length > 100) {
    res.status(400).json({ error: 'New password must be between 6 and 100 characters.' });
    return;
  }

  const targetUser = store.users.find((u) => u.id === userId);
  if (!targetUser) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }

  const nextSalt = crypto.randomBytes(16).toString('hex');
  targetUser.passwordSalt = nextSalt;
  targetUser.passwordHash = hashPassword(newPassword, nextSalt);

  const now = new Date().toISOString();
  for (const r of store.passwordResetRequests) {
    if (r.userId === targetUser.id && r.status === 'pending') {
      r.status = 'completed';
      r.resolvedAt = now;
    }
  }

  saveStore();
  res.json(buildOwnerOverview());
});

app.post('/api/owner/password-reset-requests/:id/dismiss', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const reqId = sanitizeText(req.params.id, 80);
  const resetReq = store.passwordResetRequests.find((r) => r.id === reqId);
  if (!resetReq) {
    res.status(404).json({ error: 'Password reset request not found.' });
    return;
  }
  resetReq.status = 'dismissed';
  resetReq.resolvedAt = new Date().toISOString();
  saveStore();
  res.json(buildOwnerOverview());
});

app.post('/api/owner/payment-requests/:id', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const reqId = sanitizeText(req.params.id, 80);
  const action = req.body?.status;
  const ownerRemark = sanitizeText(req.body?.ownerRemark, 160);
  if (action !== 'approved' && action !== 'rejected') {
    res.status(400).json({ error: 'Status must be approved or rejected.' });
    return;
  }

  const pr = store.paymentRequests.find((p) => p.id === reqId);
  if (!pr) {
    res.status(404).json({ error: 'Payment request not found.' });
    return;
  }
  if (pr.status !== 'pending') {
    res.status(409).json({ error: `Payment request is already ${pr.status}.` });
    return;
  }

  pr.status = action;
  pr.ownerRemark = ownerRemark || undefined;
  pr.reviewedAt = new Date().toISOString();

  if (action === 'approved') {
    const user = store.users.find((u) => u.id === pr.userId);
    if (user) {
      const totalCoins = pr.coins + pr.bonusCoins;
      user.coinBalance += totalCoins;

      if (pr.membershipTierId) {
        const plan = store.membershipPlans.find((p) => p.id === pr.membershipTierId);
        if (plan) {
          user.membershipTier = plan.id;
          user.membershipExpiresAt = new Date(
            Date.now() + 30 * 24 * 60 * 60 * 1000
          ).toISOString();
          user.membershipDiscountPercent = plan.callDiscountPercent;
        }
      }

      const tx: WalletTransaction = {
        id: `tx_${crypto.randomUUID()}`,
        userId: user.id,
        type: pr.membershipTierId ? 'membership_bonus' : 'recharge',
        amountCoins: totalCoins,
        description: `${pr.packLabel} (${pr.coins} + ${pr.bonusCoins} bonus coins · ₹${pr.amountInr} UPI UTR: ${pr.utr})`,
        createdAt: new Date().toISOString(),
        referenceId: pr.utr,
      };
      store.transactions.unshift(tx);
      sendToUser(user.id, {
        type: 'wallet:updated',
        coinBalance: user.coinBalance,
      });
    }
  }

  saveStore(true);
  res.json(buildOwnerOverview());
});

app.post('/api/owner/hosts/:id/verify', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const hostId = sanitizeText(req.params.id, 80);
  const status = req.body?.verificationStatus as HostVerificationStatus;
  const remark = sanitizeText(req.body?.ownerVerificationRemark, 240);

  if (
    status !== 'unverified' &&
    status !== 'verifying' &&
    status !== 'verified' &&
    status !== 'rejected'
  ) {
    res.status(400).json({ error: 'Invalid verification status.' });
    return;
  }

  const host = store.hosts.find((h) => h.id === hostId);
  if (!host) {
    res.status(404).json({ error: 'Host not found.' });
    return;
  }

  host.verificationStatus = status;
  host.ownerVerificationRemark = remark || undefined;
  host.verificationUpdatedAt = new Date().toISOString();

  if (
    status !== 'verified' &&
    store.settings.requireVerificationToGoOnline &&
    host.isOnline
  ) {
    host.isOnline = false;
    host.isBusy = false;
  }

  saveStore();
  broadcastHosts();
  res.json(buildOwnerOverview());
});

app.post('/api/owner/hosts/:id/rates', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const hostId = sanitizeText(req.params.id, 80);
  const host = store.hosts.find((h) => h.id === hostId);
  if (!host) {
    res.status(404).json({ error: 'Host not found.' });
    return;
  }

  const audioRate = Math.round(Number(req.body?.audioRatePerMin));
  const videoRate = Math.round(Number(req.body?.videoRatePerMin));
  if (!Number.isFinite(audioRate) || audioRate < 1 || audioRate > 2000) {
    res.status(400).json({ error: 'Audio rate must be between 1 and 2000 coins/min.' });
    return;
  }
  if (!Number.isFinite(videoRate) || videoRate < 1 || videoRate > 5000) {
    res.status(400).json({ error: 'Video rate must be between 1 and 5000 coins/min.' });
    return;
  }

  host.audioRatePerMin = audioRate;
  host.videoRatePerMin = videoRate;
  if (typeof req.body?.supportsVideo === 'boolean') {
    host.supportsVideo = req.body.supportsVideo;
  }

  saveStore();
  broadcastHosts();
  res.json(buildOwnerOverview());
});

app.post('/api/owner/payouts/:id', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const payoutId = sanitizeText(req.params.id, 80);
  const nextStatus = req.body?.status;
  if (nextStatus !== 'paid' && nextStatus !== 'processing' && nextStatus !== 'rejected') {
    res.status(400).json({ error: 'Invalid payout status.' });
    return;
  }

  const payout = store.payouts.find((p) => p.id === payoutId);
  if (!payout) {
    res.status(404).json({ error: 'Payout request not found.' });
    return;
  }
  if (payout.status === 'paid' || payout.status === 'rejected') {
    res.status(409).json({ error: `Payout is already marked ${payout.status}.` });
    return;
  }

  payout.status = nextStatus;
  if (nextStatus === 'rejected') {
    const hostUser = store.users.find((u) => u.id === payout.userId);
    if (hostUser) {
      hostUser.coinBalance += payout.amountCoins;
      store.transactions.unshift({
        id: `tx_${crypto.randomUUID()}`,
        userId: hostUser.id,
        type: 'host_earning',
        amountCoins: payout.amountCoins,
        description: `Refunded rejected payout (${payout.amountCoins} coins)`,
        createdAt: new Date().toISOString(),
        referenceId: `REF_${payout.id.slice(0, 8).toUpperCase()}`,
      });
      sendToUser(hostUser.id, {
        type: 'wallet:updated',
        coinBalance: hostUser.coinBalance,
      });
    }
  }

  saveStore();
  res.json(buildOwnerOverview());
});

app.post('/api/owner/hosts/:id/offline', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const hostId = sanitizeText(req.params.id, 80);
  const host = store.hosts.find((h) => h.id === hostId);
  if (!host) {
    res.status(404).json({ error: 'Host not found.' });
    return;
  }
  host.isOnline = false;
  host.isBusy = false;
  saveStore();
  broadcastHosts();
  res.json(buildOwnerOverview());
});

app.delete('/api/owner/hosts/:id', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const hostId = sanitizeText(req.params.id, 80);
  const idx = store.hosts.findIndex((h) => h.id === hostId);
  if (idx === -1) {
    res.status(404).json({ error: 'Host not found.' });
    return;
  }
  store.hosts.splice(idx, 1);
  saveStore();
  broadcastHosts();
  res.json(buildOwnerOverview());
});

app.post('/api/owner/reports/:id/resolve', (req, res) => {
  if (!verifyOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const reportId = sanitizeText(req.params.id, 80);
  const report = store.reports.find((r) => r.id === reportId);
  if (!report) {
    res.status(404).json({ error: 'Report not found.' });
    return;
  }
  report.status = 'resolved';
  saveStore();
  res.json(buildOwnerOverview());
});

// HTTP + WebSocket Server
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const wsAlive = new WeakMap<WebSocket, boolean>();

wss.on('error', (err) => {
  console.error('WebSocketServer error:', err);
});

const heartbeatInterval = setInterval(() => {
  for (const client of wss.clients) {
    if (wsAlive.get(client) === false) {
      client.terminate();
      continue;
    }
    wsAlive.set(client, false);
    if (client.readyState === WebSocket.OPEN) {
      client.ping();
    }
  }
}, 25000);

wss.on('close', () => {
  clearInterval(heartbeatInterval);
});

wss.on('connection', (ws: WebSocket) => {
  wsAlive.set(ws, true);
  ws.on('pong', () => {
    wsAlive.set(ws, true);
  });
  ws.on('error', (err) => {
    console.error('WebSocket client error:', err);
  });

  ws.on('message', (rawData) => {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(rawData.toString()) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = typeof msg.type === 'string' ? msg.type : '';
    if (type === 'ping') {
      wsAlive.set(ws, true);
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'pong' }));
      }
      return;
    }

    if (type === 'auth') {
      const token = typeof msg.token === 'string' ? msg.token : '';
      const uid = verifyToken(token);
      if (!uid) {
        ws.send(JSON.stringify({ type: 'auth:error', error: 'Invalid session' }));
        return;
      }
      const user = store.users.find((u) => u.id === uid);
      if (!user) return;

      socketToUser.set(ws, uid);
      if (!userSockets.has(uid)) {
        userSockets.set(uid, new Set());
      }
      userSockets.get(uid)!.add(ws);

      ws.send(
        JSON.stringify({
          type: 'auth:ok',
          user: toPublicUser(user),
          hosts: store.hosts.map(toPublicHost),
        })
      );
      return;
    }

    const uid = socketToUser.get(ws);
    if (!uid) {
      ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
      return;
    }

    const senderUser = store.users.find((u) => u.id === uid);
    if (!senderUser) return;

    if (type === 'call:initiate') {
      const hostId = sanitizeText(msg.hostId, 60);
      const mode: CallMode = msg.mode === 'video' ? 'video' : 'audio';
      const host = store.hosts.find((h) => h.id === hostId);

      if (!host) {
        ws.send(JSON.stringify({ type: 'call:error', error: 'Host not found.' }));
        return;
      }
      if (host.ownerUserId === uid) {
        ws.send(JSON.stringify({ type: 'call:error', error: 'You cannot call your own host profile.' }));
        return;
      }
      if (!host.isOnline) {
        ws.send(JSON.stringify({ type: 'call:error', error: `${host.displayName} is currently offline.` }));
        return;
      }
      if (host.isBusy) {
        ws.send(JSON.stringify({ type: 'call:error', error: `${host.displayName} is currently on another call.` }));
        return;
      }
      if (mode === 'video' && !host.supportsVideo) {
        ws.send(JSON.stringify({ type: 'call:error', error: `${host.displayName} is accepting audio calls only.` }));
        return;
      }
      const baseRatePerMin = mode === 'video' ? host.videoRatePerMin : host.audioRatePerMin;
      const mem = getActiveMembershipInfo(senderUser);
      const ratePerMin =
        mem.discountPercent > 0
          ? Math.max(1, Math.round(baseRatePerMin * (1 - mem.discountPercent / 100)))
          : baseRatePerMin;
      if (senderUser.coinBalance < ratePerMin) {
        ws.send(
          JSON.stringify({
            type: 'call:error',
            error: `You need at least ${ratePerMin} coins for 1 minute. Please top up your wallet.`,
          })
        );
        return;
      }
      if (!userSockets.has(host.ownerUserId) || userSockets.get(host.ownerUserId)!.size === 0) {
        host.isOnline = false;
        saveStore();
        broadcastHosts();
        ws.send(JSON.stringify({ type: 'call:error', error: `${host.displayName} just went offline.` }));
        return;
      }

      host.isBusy = true;
      const callId = `call_${crypto.randomUUID()}`;
      const session: ActiveCallSession = {
        id: callId,
        callerId: uid,
        callerName: senderUser.name,
        hostId: host.id,
        hostOwnerUserId: host.ownerUserId,
        hostName: host.displayName,
        mode,
        ratePerMin,
        status: 'ringing',
        elapsedSeconds: 0,
        totalCoinsCharged: 0,
        hostEarnedCoins: 0,
        startedAt: new Date().toISOString(),
      };

      session.ringTimeout = setTimeout(() => {
        if (session.status === 'ringing') {
          finalizeCallSession(session, 'missed', 'Host did not answer in time');
        }
      }, 35000);

      activeCalls.set(callId, session);
      broadcastHosts();

      sendToUser(uid, {
        type: 'call:ringing',
        callId,
        hostId: host.id,
        hostName: host.displayName,
        hostAvatarUrl: host.avatarUrl,
        mode,
        ratePerMin,
      });

      sendToUser(host.ownerUserId, {
        type: 'call:incoming',
        callId,
        callerId: uid,
        callerName: senderUser.name,
        hostId: host.id,
        hostName: host.displayName,
        mode,
        ratePerMin,
      });
      return;
    }

    if (type === 'call:accept') {
      const callId = sanitizeText(msg.callId, 80);
      const session = activeCalls.get(callId);
      if (!session || session.hostOwnerUserId !== uid || session.status !== 'ringing') return;

      if (session.ringTimeout) {
        clearTimeout(session.ringTimeout);
        session.ringTimeout = undefined;
      }

      const caller = store.users.find((u) => u.id === session.callerId);
      const hostUser = store.users.find((u) => u.id === session.hostOwnerUserId);
      if (!caller || caller.coinBalance < session.ratePerMin) {
        finalizeCallSession(session, 'ended', 'insufficient_balance');
        return;
      }

      // Bill first minute immediately on connect
      caller.coinBalance -= session.ratePerMin;
      const firstHostShare = Math.round(
        session.ratePerMin * (store.settings.hostSharePercent / 100)
      );
      if (hostUser) {
        hostUser.coinBalance += firstHostShare;
      }
      session.totalCoinsCharged += session.ratePerMin;
      session.hostEarnedCoins += firstHostShare;
      session.status = 'active';
      session.startedAt = new Date().toISOString();
      saveStore();

      const acceptedPayload = {
        type: 'call:accepted',
        callId: session.id,
        callerId: session.callerId,
        callerName: session.callerName,
        hostId: session.hostId,
        hostName: session.hostName,
        mode: session.mode,
        ratePerMin: session.ratePerMin,
        callerBalance: caller.coinBalance,
        hostBalance: hostUser?.coinBalance ?? 0,
        totalCoinsCharged: session.totalCoinsCharged,
        hostEarnedCoins: session.hostEarnedCoins,
      };

      sendToUser(session.callerId, { ...acceptedPayload, role: 'caller' });
      sendToUser(session.hostOwnerUserId, { ...acceptedPayload, role: 'host' });

      session.billingInterval = setInterval(() => {
        if (session.status !== 'active') return;
        session.elapsedSeconds += 1;

        if (session.elapsedSeconds > 0 && session.elapsedSeconds % 60 === 0) {
          const liveCaller = store.users.find((u) => u.id === session.callerId);
          const liveHost = store.users.find((u) => u.id === session.hostOwnerUserId);
          if (!liveCaller || liveCaller.coinBalance < session.ratePerMin) {
            finalizeCallSession(session, 'ended', 'insufficient_balance');
            return;
          }
          liveCaller.coinBalance -= session.ratePerMin;
          const share = Math.round(
            session.ratePerMin * (store.settings.hostSharePercent / 100)
          );
          if (liveHost) {
            liveHost.coinBalance += share;
          }
          session.totalCoinsCharged += session.ratePerMin;
          session.hostEarnedCoins += share;
          saveStore();
        }

        const cBal = store.users.find((u) => u.id === session.callerId)?.coinBalance ?? 0;
        const hBal = store.users.find((u) => u.id === session.hostOwnerUserId)?.coinBalance ?? 0;

        sendToUser(session.callerId, {
          type: 'call:tick',
          callId: session.id,
          elapsedSeconds: session.elapsedSeconds,
          coinBalance: cBal,
          totalCoinsCharged: session.totalCoinsCharged,
        });
        sendToUser(session.hostOwnerUserId, {
          type: 'call:tick',
          callId: session.id,
          elapsedSeconds: session.elapsedSeconds,
          coinBalance: hBal,
          hostEarnedCoins: session.hostEarnedCoins,
        });
      }, 1000);
      return;
    }

    if (type === 'call:decline') {
      const callId = sanitizeText(msg.callId, 80);
      const session = activeCalls.get(callId);
      if (!session || session.hostOwnerUserId !== uid || session.status !== 'ringing') return;
      finalizeCallSession(session, 'declined', 'declined');
      return;
    }

    if (type === 'call:end') {
      const callId = sanitizeText(msg.callId, 80);
      const session = activeCalls.get(callId);
      if (!session) return;
      if (session.callerId !== uid && session.hostOwnerUserId !== uid) return;
      const reason = session.status === 'ringing' ? 'cancelled' : 'completed';
      finalizeCallSession(session, 'ended', reason);
      return;
    }

    if (type === 'webrtc:offer' || type === 'webrtc:answer' || type === 'webrtc:ice') {
      const callId = sanitizeText(msg.callId, 80);
      const session = activeCalls.get(callId);
      if (!session) return;
      if (session.callerId !== uid && session.hostOwnerUserId !== uid) return;
      const peerId = uid === session.callerId ? session.hostOwnerUserId : session.callerId;
      sendToUser(peerId, {
        type,
        callId,
        payload: msg.payload,
      });
      return;
    }

    if (type === 'call:chat') {
      const callId = sanitizeText(msg.callId, 80);
      const text = sanitizeText(msg.text, 400);
      if (!text) return;
      const session = activeCalls.get(callId);
      if (!session || session.status !== 'active') return;
      if (session.callerId !== uid && session.hostOwnerUserId !== uid) return;

      const chatMsg = {
        id: `msg_${crypto.randomUUID()}`,
        senderId: uid,
        senderName: senderUser.name,
        text,
        sentAt: new Date().toISOString(),
      };
      sendToUser(session.callerId, { type: 'call:chat', callId, message: chatMsg });
      sendToUser(session.hostOwnerUserId, { type: 'call:chat', callId, message: chatMsg });
    }
  });

  ws.on('close', () => {
    const uid = socketToUser.get(ws);
    socketToUser.delete(ws);
    if (!uid) return;
    const set = userSockets.get(uid);
    if (set) {
      set.delete(ws);
      if (set.size === 0) {
        userSockets.delete(uid);
        // Mark user's host profile offline if they disconnected completely
        const host = store.hosts.find((h) => h.ownerUserId === uid);
        if (host && host.isOnline) {
          host.isOnline = false;
          host.isBusy = false;
          saveStore();
          broadcastHosts();
        }
        // End any active/ringing calls involving this user
        for (const session of activeCalls.values()) {
          if (session.callerId === uid || session.hostOwnerUserId === uid) {
            finalizeCallSession(session, 'ended', 'peer_disconnected');
          }
        }
      }
    }
  });
});

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error('Unhandled Express route error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Temporary server hiccup. Please try again.' });
    }
  }
);

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  server.on('error', (err) => {
    console.error('HTTP server error:', err);
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Milaap server listening on http://localhost:${PORT}`);
  });
}

process.on('SIGINT', () => {
  flushStoreToDisk();
  process.exit(0);
});

process.on('SIGTERM', () => {
  flushStoreToDisk();
  process.exit(0);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

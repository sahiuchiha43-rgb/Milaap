import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Camera, Clock, Mic, Radio, Upload, VideoOff } from 'lucide-react';
import {
  CallbackRequest,
  OwnerHostRecord,
  PlatformSettings,
  PublicUser,
} from '../types';
import { compressImageFileToDataUrl } from '../utils/imageUpload';
import { VerifiedBadge } from './VerifiedBadge';

interface HostStudioViewProps {
  user: PublicUser | null;
  myHostProfile: OwnerHostRecord | null;
  settings: PlatformSettings | null;
  callbacks: CallbackRequest[];
  wsConnected: boolean;
  onOpenHostAuth: () => void;
  onSaveHostProfile: (payload: {
    displayName: string;
    city: string;
    headline: string;
    bio: string;
    languages: string[];
    topics: string[];
    audioRatePerMin: number;
    videoRatePerMin: number;
    supportsVideo: boolean;
  }) => Promise<void>;
  onSubmitVerification: (payload: {
    verificationNote: string;
    verificationDocDataUrl?: string | null;
  }) => Promise<void>;
  onToggleOnline: (nextOnline: boolean) => Promise<void>;
}

export const HostStudioView: React.FC<HostStudioViewProps> = ({
  user,
  myHostProfile,
  settings,
  callbacks,
  wsConnected,
  onOpenHostAuth,
  onSaveHostProfile,
  onSubmitVerification,
  onToggleOnline,
}) => {
  const hostSharePercent = settings?.hostSharePercent ?? 75;
  const minAudioRate = settings?.minAudioRate ?? 5;
  const maxAudioRate = settings?.maxAudioRate ?? 250;
  const minVideoRate = settings?.minVideoRate ?? 10;
  const maxVideoRate = settings?.maxVideoRate ?? 500;

  const [displayName, setDisplayName] = useState(myHostProfile?.displayName || user?.name || '');
  const [city, setCity] = useState(myHostProfile?.city || 'Mumbai');
  const [headline, setHeadline] = useState(
    myHostProfile?.headline || 'Friendly evening conversations, music & everyday stories'
  );
  const [bio, setBio] = useState(
    myHostProfile?.bio ||
      'Always happy to connect over thoughtful 1-on-1 voice and video chats.'
  );
  const [languagesInput, setLanguagesInput] = useState(
    myHostProfile?.languages.join(', ') || 'Hindi, English'
  );
  const [topicsInput, setTopicsInput] = useState(
    myHostProfile?.topics.join(', ') || 'Daily Chat, Storytelling'
  );
  const [audioRate, setAudioRate] = useState(myHostProfile?.audioRatePerMin || 15);
  const [videoRate, setVideoRate] = useState(myHostProfile?.videoRatePerMin || 35);
  const [supportsVideo, setSupportsVideo] = useState(myHostProfile?.supportsVideo ?? true);

  // Verification form
  const [verificationNote, setVerificationNote] = useState(
    myHostProfile?.verificationNote || ''
  );
  const [verificationDocDataUrl, setVerificationDocDataUrl] = useState<string | null>(
    myHostProfile?.verificationDocDataUrl ?? null
  );
  const [submittingVerify, setSubmittingVerify] = useState(false);

  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Camera & Mic Hardware Preview
  const [previewActive, setPreviewActive] = useState(false);
  const [hardwareError, setHardwareError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (myHostProfile) {
      setDisplayName(myHostProfile.displayName);
      setCity(myHostProfile.city);
      setHeadline(myHostProfile.headline);
      setBio(myHostProfile.bio);
      setLanguagesInput(myHostProfile.languages.join(', '));
      setTopicsInput(myHostProfile.topics.join(', '));
      setAudioRate(myHostProfile.audioRatePerMin);
      setVideoRate(myHostProfile.videoRatePerMin);
      setSupportsVideo(myHostProfile.supportsVideo);
      if (myHostProfile.verificationNote !== undefined) {
        setVerificationNote(myHostProfile.verificationNote);
      }
      if (myHostProfile.verificationDocDataUrl !== undefined) {
        setVerificationDocDataUrl(myHostProfile.verificationDocDataUrl);
      }
    } else if (user && !displayName) {
      setDisplayName(user.name);
    }
  }, [myHostProfile, user]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const stopHardwareTest = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setPreviewActive(false);
  };

  const startHardwareTest = async () => {
    setHardwareError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      streamRef.current = stream;
      setPreviewActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      try {
        const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = audioOnly;
        setPreviewActive(true);
        setHardwareError('Camera not detected, but your microphone is connected and ready.');
      } catch {
        setHardwareError(
          'Camera or microphone permission was denied or unavailable on this device.'
        );
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenHostAuth();
      return;
    }
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      await onSaveHostProfile({
        displayName,
        city,
        headline,
        bio,
        languages: languagesInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        topics: topicsInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        audioRatePerMin: Number(audioRate),
        videoRatePerMin: Number(videoRate),
        supportsVideo,
      });
      setMessage('Host profile updated and live on the Viewer Discover directory.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save host profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerificationPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 900, 0.8);
      setVerificationDocDataUrl(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process verification photo.');
    }
  };

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myHostProfile) return;
    setSubmittingVerify(true);
    setMessage(null);
    setError(null);
    try {
      await onSubmitVerification({
        verificationNote,
        verificationDocDataUrl,
      });
      setMessage('Verification submitted! Status is now "Verifying" for Owner review.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit verification.');
    } finally {
      setSubmittingVerify(false);
    }
  };

  const handleOnlineSwitch = async () => {
    if (!myHostProfile) return;
    setToggling(true);
    setError(null);
    try {
      await onToggleOnline(!myHostProfile.isOnline);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update availability.');
    } finally {
      setToggling(false);
    }
  };

  if (!user) {
    return (
      <section className="mx-auto max-w-[1280px] px-5 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-4">
            <p className="text-xs font-medium text-[#9A9AA4] tracking-wide mb-4">
              Host Portal · Creator Dashboard
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#F5F5F7] leading-[1.12] text-balance mb-5">
              Set your per-minute rates, go live on your schedule, and keep {hostSharePercent}%.
            </h1>
            <p className="text-base text-[#E5E5EA] leading-relaxed max-w-xl mb-8">
              Host private 1-on-1 audio or video conversations with verified callers. Toggle yourself Online whenever you are free, and request UPI or Bank payouts directly from your Earnings desk.
            </p>
            <div>
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={onOpenHostAuth}
                className="rounded-2xl bg-[#FF2D55] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#E11D48] transition-colors shadow-lg shadow-[#FF2D55]/25"
              >
                Create Host Account & Start Earning
              </motion.button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div
              data-keep-dark="true"
              className="relative h-72 sm:h-96 lg:h-full min-h-[340px] overflow-hidden rounded-[28px] ios-glass"
            >
              <img
                src="/src/assets/images/host_riya_portrait_1796816491128.jpg"
                alt="Creator hosting an audio and video session from her desk"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5">
                <p className="text-sm font-semibold text-white">Creator Studio Desk</p>
                <p className="text-xs text-white/80">
                  {hostSharePercent}% per-minute revenue share · Instant online toggle · UPI payouts
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const vStatus = myHostProfile?.verificationStatus || 'unverified';

  return (
    <section className="mx-auto max-w-[1280px] px-5 sm:px-6 py-8">
      <div className="relative overflow-hidden rounded-[28px] ios-glass p-6 sm:p-7">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px]">
          <div className="ios-liquid-sheen absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
        </div>

        <div className="relative z-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-[#FF2D55] mb-2">
              Host Portal · Creator Console
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5F5F7]">
              Host Desk
            </h1>
            <p className="mt-2 text-sm text-[#9A9AA4] max-w-2xl">
              Manage your public creator card, verify your real Host identity with the Owner, update rates, and go live.
            </p>
          </div>

          {myHostProfile && (
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              disabled={toggling || !wsConnected}
              onClick={handleOnlineSwitch}
              className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-xs font-semibold transition-colors whitespace-nowrap shadow-lg ${
                myHostProfile.isOnline
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-600/25'
                  : 'bg-[#FF2D55] text-white hover:bg-[#E11D48] shadow-[#FF2D55]/25'
              } disabled:opacity-60`}
            >
              <Radio className="h-4 w-4" />
              <span>
                {toggling
                  ? 'Updating...'
                  : myHostProfile.isOnline
                    ? 'Live Online (Click to Go Offline)'
                    : 'Go Online & Accept Calls'}
              </span>
            </motion.button>
          )}
        </div>
      </div>

      {myHostProfile && (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="ios-glass ios-glass-interactive rounded-[22px] p-4">
            <p className="text-xs text-[#9A9AA4]">Live Availability</p>
            <p
              className={`mt-1.5 font-mono text-lg font-semibold ${
                myHostProfile.isOnline ? 'text-emerald-400' : 'text-[#F5F5F7]'
              }`}
            >
              {myHostProfile.isOnline ? 'Online · Receiving Calls' : 'Offline'}
            </p>
          </div>
          <div className="ios-glass ios-glass-interactive rounded-[22px] p-4">
            <p className="text-xs text-[#9A9AA4]">Verification Status</p>
            <p
              className={`mt-1.5 font-mono text-lg font-semibold ${
                vStatus === 'verified'
                  ? 'text-emerald-400'
                  : vStatus === 'verifying'
                    ? 'text-amber-300'
                    : vStatus === 'rejected'
                      ? 'text-rose-400'
                      : 'text-[#9A9AA4]'
              }`}
            >
              {vStatus === 'verified'
                ? 'Verified Real Host'
                : vStatus === 'verifying'
                  ? 'Verifying (In Review)'
                  : vStatus === 'rejected'
                    ? 'Action Needed'
                    : 'Not Verified'}
            </p>
          </div>
          <div className="ios-glass ios-glass-interactive rounded-[22px] p-4">
            <p className="text-xs text-[#9A9AA4]">Completed Calls</p>
            <p className="mt-1.5 font-mono text-lg font-semibold text-[#F5F5F7] tabular-nums">
              {myHostProfile.totalCalls}
            </p>
          </div>
          <div className="ios-glass ios-glass-interactive rounded-[22px] p-4">
            <p className="text-xs text-[#9A9AA4]">Withdrawable Coins</p>
            <p className="mt-1.5 font-mono text-lg font-semibold text-emerald-400 tabular-nums">
              {user.coinBalance.toLocaleString()} Coins
            </p>
          </div>
        </div>
      )}

      {message && (
        <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
          {message}
        </div>
      )}
      {error && (
        <div className="mt-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handleSubmit} className="rounded-[26px] ios-glass p-6 space-y-5">
            <h2 className="font-display text-xl font-semibold text-[#F5F5F7]">
              {myHostProfile ? 'Edit Host Profile & Rates' : 'Publish Your Host Profile'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="host-name" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                  Host Display Name
                </label>
                <input
                  id="host-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="host-city" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                  City
                </label>
                <input
                  id="host-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="host-headline" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                Short Tagline
              </label>
              <input
                id="host-headline"
                type="text"
                required
                maxLength={120}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="host-bio" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                About You & Call Style
              </label>
              <textarea
                id="host-bio"
                rows={3}
                required
                maxLength={400}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="host-langs" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                  Languages (comma separated)
                </label>
                <input
                  id="host-langs"
                  type="text"
                  value={languagesInput}
                  onChange={(e) => setLanguagesInput(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="host-topics" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                  Topics (comma separated)
                </label>
                <input
                  id="host-topics"
                  type="text"
                  value={topicsInput}
                  onChange={(e) => setTopicsInput(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="host-audio-rate" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                  Audio Rate ({minAudioRate}–{maxAudioRate} Coins / min)
                </label>
                <input
                  id="host-audio-rate"
                  type="number"
                  min={minAudioRate}
                  max={maxAudioRate}
                  value={audioRate}
                  onChange={(e) => setAudioRate(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 font-mono text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="host-video-rate" className="block text-xs font-medium text-[#E5E5EA] mb-1.5">
                  Video Rate ({minVideoRate}–{maxVideoRate} Coins / min)
                </label>
                <input
                  id="host-video-rate"
                  type="number"
                  min={minVideoRate}
                  max={maxVideoRate}
                  value={videoRate}
                  onChange={(e) => setVideoRate(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 font-mono text-sm text-[#F5F5F7] focus:border-[#FF2D55] focus:outline-none tabular-nums"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 text-sm text-[#E5E5EA] cursor-pointer">
              <input
                type="checkbox"
                checked={supportsVideo}
                onChange={(e) => setSupportsVideo(e.target.checked)}
                className="h-4 w-4 accent-[#FF2D55]"
              />
              <span>Enable 1-on-1 HD Video Calls (in addition to Audio Calls)</span>
            </label>

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={saving}
              className="rounded-2xl bg-[#FF2D55] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60 transition-colors shadow-lg shadow-[#FF2D55]/25"
            >
              {saving ? 'Saving Profile...' : myHostProfile ? 'Update Host Profile' : 'Publish Host Profile'}
            </motion.button>
          </form>

          {/* Real Host Identity Verification Card */}
          {myHostProfile && (
            <form
              onSubmit={handleVerificationSubmit}
              className="rounded-[26px] ios-glass p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF2D55]">
                  {vStatus === 'verified' ? (
                    <VerifiedBadge size="sm" />
                  ) : (
                    <Clock className="h-4 w-4 text-amber-300" />
                  )}
                  <span>Real Host Verification</span>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    vStatus === 'verified'
                      ? 'text-emerald-400'
                      : vStatus === 'verifying'
                        ? 'text-amber-300'
                        : vStatus === 'rejected'
                          ? 'text-rose-400'
                          : 'text-[#9A9AA4]'
                  }`}
                >
                  {vStatus === 'verified'
                    ? 'Verified by Owner'
                    : vStatus === 'verifying'
                      ? 'Verifying (In Review)'
                      : vStatus === 'rejected'
                        ? 'Rejected — Resubmit'
                        : 'Unverified'}
                </span>
              </div>

              <p className="text-xs text-[#9A9AA4] leading-relaxed">
                Upload a clear selfie or verification photo along with a short note so the Platform Owner can mark your profile as a verified real Host.
                {settings?.requireVerificationToGoOnline && vStatus !== 'verified'
                  ? ' Note: Owner approval is currently required before you can Go Online.'
                  : ''}
              </p>

              {myHostProfile.ownerVerificationRemark && (
                <p className="rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-xs text-[#E5E5EA]">
                  Owner Note: {myHostProfile.ownerVerificationRemark}
                </p>
              )}

              <div>
                <label
                  htmlFor="verify-note"
                  className="block text-xs font-medium text-[#E5E5EA] mb-1.5"
                >
                  Verification Note (Real Name / Social Handle / Call-Check Time)
                </label>
                <input
                  id="verify-note"
                  type="text"
                  maxLength={300}
                  value={verificationNote}
                  onChange={(e) => setVerificationNote(e.target.value)}
                  placeholder="e.g. Ananya · 18+ confirmed · Free for quick Owner verification check"
                  className="w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#6B6B76] focus:border-[#FF2D55] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{verificationDocDataUrl ? 'Change Selfie / Photo' : 'Upload Selfie / Photo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleVerificationPhotoChange}
                    className="sr-only"
                  />
                </label>
                {verificationDocDataUrl && (
                  <span className="text-xs text-emerald-400">Photo attached for Owner review</span>
                )}
              </div>

              {verificationDocDataUrl && (
                <img
                  src={verificationDocDataUrl}
                  alt="Your uploaded verification photo"
                  className="max-h-44 rounded-xl border border-white/10 object-contain bg-black"
                />
              )}

              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={submittingVerify}
                className="rounded-2xl bg-[#FF2D55] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#E11D48] disabled:opacity-60 transition-colors shadow-lg shadow-[#FF2D55]/25"
              >
                {submittingVerify
                  ? 'Submitting...'
                  : vStatus === 'verifying'
                    ? 'Update Verification Submission'
                    : 'Submit for Owner Verification'}
              </motion.button>
            </form>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-[26px] ios-glass p-5">
            <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">
              Camera & Mic Hardware Check
            </h3>
            <p className="mt-1 text-xs text-[#9A9AA4]">
              Verify your video framing and microphone input before going online.
            </p>

            <div className="mt-4 aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black/25 flex items-center justify-center">
              {previewActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-xs text-[#9A9AA4]">
                  <VideoOff className="h-6 w-6" />
                  <span>Camera preview inactive</span>
                </div>
              )}
            </div>

            {hardwareError && (
              <p className="mt-3 text-xs text-amber-300">{hardwareError}</p>
            )}

            <div className="mt-4 flex items-center gap-3">
              {!previewActive ? (
                <button
                  type="button"
                  onClick={startHardwareTest}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Test Camera & Mic</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopHardwareTest}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#F5F5F7] hover:bg-white/10 transition-colors"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>Stop Hardware Test</span>
                </button>
              )}
            </div>
          </div>

          <div className="rounded-[26px] ios-glass p-5">
            <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">
              Recent Callback Requests ({callbacks.length})
            </h3>
            {callbacks.length === 0 ? (
              <p className="mt-2 text-xs text-[#9A9AA4]">
                Callback requests from callers will appear here.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-white/10 text-xs">
                {callbacks.slice(0, 5).map((cb) => (
                  <li key={cb.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#F5F5F7]">
                        {cb.requesterName}
                      </span>
                      <span className="text-[#9A9AA4] uppercase">{cb.mode}</span>
                    </div>
                    <p className="mt-1 text-[#9A9AA4]">
                      Preferred: {cb.preferredTime}
                      {cb.note ? ` · "${cb.note}"` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Send,
  Video,
  VideoOff,
} from 'lucide-react';
import { CallMode, ChatMessage } from '../types';

export interface LiveCallState {
  phase: 'ringing' | 'incoming' | 'active';
  callId: string;
  role: 'caller' | 'host';
  peerName: string;
  mode: CallMode;
  ratePerMin: number;
  elapsedSeconds: number;
  coinsChargedOrEarned: number;
  coinBalance: number;
}

export interface WebRtcSignalEvent {
  type: 'webrtc:offer' | 'webrtc:answer' | 'webrtc:ice';
  callId: string;
  payload: unknown;
}

interface LiveCallRoomProps {
  callState: LiveCallState;
  chatMessages: ChatMessage[];
  onSendSignal: (type: string, payload: Record<string, unknown>) => void;
  onRegisterSignalHandler: (handler: ((ev: WebRtcSignalEvent) => void) | null) => void;
  onAccept: () => void;
  onDecline: () => void;
  onEndCall: () => void;
  onSendChat: (text: string) => void;
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const LiveCallRoom: React.FC<LiveCallRoomProps> = ({
  callState,
  chatMessages,
  onSendSignal,
  onRegisterSignalHandler,
  onAccept,
  onDecline,
  onEndCall,
  onSendChat,
}) => {
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [peerConnected, setPeerConnected] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);

  useEffect(() => {
    if (callState.phase !== 'active') return;

    let cancelled = false;
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    pcRef.current = pc;

    const remoteStream = new MediaStream();

    pc.ontrack = (event) => {
      event.streams[0]?.getTracks().forEach((t) => {
        if (!remoteStream.getTracks().some((existing) => existing.id === t.id)) {
          remoteStream.addTrack(t);
        }
      });
      if (event.track && !remoteStream.getTracks().some((t) => t.id === event.track.id)) {
        remoteStream.addTrack(event.track);
      }
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = remoteStream;
      }
    };

    pc.oniceconnectionstatechange = () => {
      const state = pc.iceConnectionState;
      setPeerConnected(state === 'connected' || state === 'completed');
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        onSendSignal('webrtc:ice', {
          callId: callState.callId,
          payload: event.candidate.toJSON(),
        });
      }
    };

    const flushIce = async () => {
      while (pendingIceRef.current.length > 0) {
        const cand = pendingIceRef.current.shift();
        if (cand) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          } catch {
            // Ignore late/invalid candidate
          }
        }
      }
    };

    onRegisterSignalHandler(async (ev) => {
      if (ev.callId !== callState.callId || cancelled) return;
      try {
        if (ev.type === 'webrtc:offer') {
          const offer = ev.payload as RTCSessionDescriptionInit;
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
          await flushIce();
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          onSendSignal('webrtc:answer', {
            callId: callState.callId,
            payload: answer,
          });
        } else if (ev.type === 'webrtc:answer') {
          const answer = ev.payload as RTCSessionDescriptionInit;
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
          await flushIce();
        } else if (ev.type === 'webrtc:ice') {
          const cand = ev.payload as RTCIceCandidateInit;
          if (pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          } else {
            pendingIceRef.current.push(cand);
          }
        }
      } catch (err) {
        console.error('WebRTC signaling error:', err);
      }
    });

    const startMediaAndNegotiate = async () => {
      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: callState.mode === 'video',
        });
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (callState.mode === 'video') {
            setMediaNotice('Camera unavailable — connected with microphone audio.');
          }
        } catch {
          setMediaNotice(
            'No microphone or camera permission granted — listening mode active.'
          );
        }
      }

      if (cancelled) {
        stream?.getTracks().forEach((t) => t.stop());
        return;
      }

      if (stream) {
        localStreamRef.current = stream;
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream!);
        });
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      }

      if (callState.role === 'caller') {
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: callState.mode === 'video',
        });
        await pc.setLocalDescription(offer);
        onSendSignal('webrtc:offer', {
          callId: callState.callId,
          payload: offer,
        });
      }
    };

    startMediaAndNegotiate();

    return () => {
      cancelled = true;
      onRegisterSignalHandler(null);
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      pc.close();
      pcRef.current = null;
      pendingIceRef.current = [];
    };
  }, [callState.phase, callState.callId, callState.role, callState.mode]);

  const toggleMic = () => {
    const nextMuted = !micMuted;
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    setMicMuted(nextMuted);
  };

  const toggleCamera = () => {
    const nextOff = !camOff;
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !nextOff;
    });
    setCamOff(nextOff);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatInput('');
  };

  if (callState.phase === 'incoming') {
    return (
      <div
        data-keep-dark="true"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        role="dialog"
        aria-modal="true"
      >
        <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#16141B] p-6 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#E11D48]/15 text-[#E11D48]">
            {callState.mode === 'video' ? (
              <Video className="h-6 w-6" />
            ) : (
              <Phone className="h-6 w-6" />
            )}
          </div>
          <p className="text-xs text-[#A8A29E] uppercase tracking-wider">
            Incoming {callState.mode} Call
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#F4F1EC]">
            {callState.peerName}
          </h2>
          <p className="mt-2 font-mono text-xs text-emerald-400 tabular-nums">
            Rate: {callState.ratePerMin} coins/min (75% host payout)
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onDecline}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#F4F1EC] hover:bg-white/10"
            >
              <PhoneOff className="h-4 w-4" />
              <span>Decline</span>
            </button>
            <button
              type="button"
              onClick={onAccept}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Phone className="h-4 w-4" />
              <span>Accept Call</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (callState.phase === 'ringing') {
    return (
      <div
        data-keep-dark="true"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        role="dialog"
        aria-modal="true"
      >
        <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#16141B] p-6 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#E11D48]/15 text-[#E11D48]">
            {callState.mode === 'video' ? (
              <Video className="h-6 w-6" />
            ) : (
              <Phone className="h-6 w-6" />
            )}
          </div>
          <p className="text-xs text-[#A8A29E]">
            Ringing {callState.mode} line...
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#F4F1EC]">
            {callState.peerName}
          </h2>
          <p className="mt-2 font-mono text-xs text-[#A8A29E] tabular-nums">
            {callState.ratePerMin} coins/min · Billing starts only when answered
          </p>

          <button
            type="button"
            onClick={onEndCall}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#E11D48] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#BE123C]"
          >
            <PhoneOff className="h-4 w-4" />
            <span>Cancel Call</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      data-keep-dark="true"
      className="fixed inset-0 z-50 flex flex-col bg-[#0D0C10]"
      role="dialog"
      aria-modal="true"
      aria-label="Live call room"
    >
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* Top Call Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#16141B] px-6 py-3.5">
        <div>
          <p className="text-xs text-[#A8A29E]">
            {callState.mode === 'video' ? 'Live Video Call' : 'Live Audio Call'} ·{' '}
            {peerConnected ? 'WebRTC Connected' : 'Connecting media...'}
          </p>
          <h2 className="font-display text-lg font-semibold text-[#F4F1EC]">
            {callState.peerName}
          </h2>
        </div>

        <div className="flex items-center gap-6 font-mono text-xs tabular-nums">
          <div>
            <span className="text-[#A8A29E]">Duration </span>
            <span className="font-semibold text-[#F4F1EC]">
              {formatTimer(callState.elapsedSeconds)}
            </span>
          </div>
          <div>
            <span className="text-[#A8A29E]">
              {callState.role === 'caller' ? 'Charged ' : 'Earned '}
            </span>
            <span
              className={`font-semibold ${
                callState.role === 'caller' ? 'text-rose-300' : 'text-emerald-400'
              }`}
            >
              {callState.coinsChargedOrEarned} coins
            </span>
          </div>
          <div className="hidden sm:block">
            <span className="text-[#A8A29E]">Wallet </span>
            <span className="font-semibold text-[#F4F1EC]">
              {callState.coinBalance.toLocaleString()} coins
            </span>
          </div>
        </div>
      </div>

      {/* Main Media Stage */}
      <div className="relative flex-1 flex overflow-hidden">
        <div className="relative flex-1 flex items-center justify-center bg-[#0D0C10] p-4">
          {callState.mode === 'video' ? (
            <div className="relative h-full w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-[#16141B]">
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="h-full w-full object-cover"
              />
              <div className="absolute bottom-4 right-4 h-36 w-52 overflow-hidden rounded-xl border border-white/15 bg-[#0D0C10] shadow-xl">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center">
              <div className="flex h-28 w-28 items-center justify-center rounded-full border border-white/15 bg-[#16141B] font-display text-4xl font-semibold text-[#F4F1EC]">
                {callState.peerName.slice(0, 2).toUpperCase()}
              </div>
              <p className="mt-4 font-display text-2xl font-semibold text-[#F4F1EC]">
                {callState.peerName}
              </p>
              <p className="mt-1 text-xs text-[#A8A29E]">
                Private Voice Call · {callState.ratePerMin} coins/min
              </p>
            </div>
          )}

          {mediaNotice && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 rounded-lg border border-amber-500/30 bg-amber-500/15 px-4 py-2 text-xs text-amber-200">
              {mediaNotice}
            </div>
          )}
        </div>

        {/* In-Call Chat Drawer */}
        {chatOpen && (
          <aside className="w-80 border-l border-white/10 bg-[#16141B] flex flex-col">
            <div className="border-b border-white/10 px-4 py-3 text-xs font-semibold text-[#F4F1EC]">
              In-Call Text Chat
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
              {chatMessages.length === 0 ? (
                <p className="text-[#A8A29E]">
                  Messages sent here stay within this live call session.
                </p>
              ) : (
                chatMessages.map((m) => (
                  <div key={m.id} className="rounded-lg bg-[#0D0C10] p-2.5">
                    <p className="font-semibold text-[#F4F1EC]">{m.senderName}</p>
                    <p className="mt-0.5 text-[#D6D3D1] break-words">{m.text}</p>
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={handleChatSubmit}
              className="border-t border-white/10 p-3 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type a message..."
                maxLength={400}
                className="flex-1 rounded-lg border border-white/10 bg-[#0D0C10] px-3 py-2 text-xs text-[#F4F1EC] focus:border-[#E11D48] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="rounded-lg bg-[#E11D48] p-2 text-white hover:bg-[#BE123C]"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </aside>
        )}
      </div>

      {/* Bottom Call Controls */}
      <div className="border-t border-white/10 bg-[#16141B] px-6 py-4 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={toggleMic}
          className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold transition-colors ${
            micMuted
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
              : 'border-white/15 bg-white/5 text-[#F4F1EC] hover:bg-white/10'
          }`}
        >
          {micMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          <span>{micMuted ? 'Unmute' : 'Mute'}</span>
        </button>

        {callState.mode === 'video' && (
          <button
            type="button"
            onClick={toggleCamera}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold transition-colors ${
              camOff
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                : 'border-white/15 bg-white/5 text-[#F4F1EC] hover:bg-white/10'
            }`}
          >
            {camOff ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
            <span>{camOff ? 'Camera On' : 'Camera Off'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setChatOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#F4F1EC] hover:bg-white/10 transition-colors"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Chat ({chatMessages.length})</span>
        </button>

        <button
          type="button"
          onClick={onEndCall}
          className="inline-flex items-center gap-2 rounded-lg bg-[#E11D48] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#BE123C] transition-colors"
        >
          <PhoneOff className="h-4 w-4" />
          <span>End Call</span>
        </button>
      </div>
    </div>
  );
};

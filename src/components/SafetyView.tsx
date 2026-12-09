import React from 'react';
import { Lock, ShieldCheck, UserCheck } from 'lucide-react';

export const SafetyView: React.FC = () => {
  return (
    <section className="mx-auto max-w-[1280px] px-6 py-10">
      <div className="border-b border-white/10 pb-8">
        <p className="text-xs text-[#A8A29E] mb-2">Community Standards & Privacy</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EC]">
          Safety & Respectful Conduct
        </h1>
        <p className="mt-2 text-sm text-[#A8A29E] max-w-2xl">
          Milaap is built around consent, mutual respect, and transparent per-minute billing. Every audio and video call includes instant one-tap disconnect and reporting controls.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-xl border border-white/10 bg-[#16141B] p-6">
          <ShieldCheck className="h-6 w-6 text-[#E11D48] mb-4" />
          <h2 className="font-display text-lg font-semibold text-[#F4F1EC]">
            18+ Respectful Conversation Only
          </h2>
          <p className="mt-2 text-sm text-[#A8A29E] leading-relaxed">
            Harassment, non-consensual behavior, abusive language, or off-platform solicitation is strictly prohibited. Hosts may end any call immediately without penalty.
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#16141B] p-6">
          <Lock className="h-6 w-6 text-[#E11D48] mb-4" />
          <h2 className="font-display text-lg font-semibold text-[#F4F1EC]">
            Encrypted Peer-to-Peer Streams
          </h2>
          <p className="mt-2 text-sm text-[#A8A29E] leading-relaxed">
            Live audio and video media flows directly between participants over encrypted WebRTC channels. Milaap does not store or record your private call streams.
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#16141B] p-6">
          <UserCheck className="h-6 w-6 text-[#E11D48] mb-4" />
          <h2 className="font-display text-lg font-semibold text-[#F4F1EC]">
            Transparent Coin Metering
          </h2>
          <p className="mt-2 text-sm text-[#A8A29E] leading-relaxed">
            Callers see exact per-minute coin rates before dialing and a live elapsed timer during the call. Calls automatically conclude if wallet coins reach zero.
          </p>
        </div>
      </div>
    </section>
  );
};

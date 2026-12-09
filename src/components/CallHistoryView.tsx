import React from 'react';
import { CallRecord, PublicUser } from '../types';

interface CallHistoryViewProps {
  user: PublicUser | null;
  calls: CallRecord[];
  onOpenAuth: () => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const CallHistoryView: React.FC<CallHistoryViewProps> = ({
  user,
  calls,
  onOpenAuth,
}) => {
  return (
    <section className="mx-auto max-w-[1280px] px-6 py-10">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs text-[#A8A29E] mb-2">Call Logs & Receipts</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EC]">
          Call History
        </h1>
        <p className="mt-2 text-sm text-[#A8A29E]">
          Verified call durations, per-minute rates, and settled coin charges across your audio and video sessions.
        </p>
      </div>

      {!user ? (
        <div className="mt-8 rounded-xl border border-white/10 bg-[#16141B] p-8 text-center">
          <p className="text-sm text-[#A8A29E] mb-4">
            Sign in to view your completed audio and video call receipts.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="rounded-lg bg-[#E11D48] px-5 py-2 text-xs font-semibold text-white hover:bg-[#BE123C]"
          >
            Sign In
          </button>
        </div>
      ) : calls.length === 0 ? (
        <div className="mt-8 rounded-xl border border-white/10 bg-[#16141B] p-10 text-center text-sm text-[#A8A29E]">
          You haven't placed or hosted any calls yet. Browse online creators on the Discover tab or go online in Host Studio.
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-xl border border-white/10 bg-[#16141B]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-[#A8A29E]">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Participants</th>
                <th className="px-4 py-3 font-medium">Mode</th>
                <th className="px-4 py-3 font-medium text-right">Duration</th>
                <th className="px-4 py-3 font-medium text-right">Rate</th>
                <th className="px-4 py-3 font-medium text-right">Coins</th>
                <th className="px-4 py-3 font-medium">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {calls.map((c) => {
                const isCaller = c.callerId === user.id;
                return (
                  <tr key={c.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 text-[#A8A29E] whitespace-nowrap tabular-nums">
                      {new Date(c.startedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-[#F4F1EC]">
                      {isCaller ? `Called ${c.hostName}` : `Hosted ${c.callerName}`}
                    </td>
                    <td className="px-4 py-3 text-[#E5E0D8] capitalize">{c.mode}</td>
                    <td className="px-4 py-3 font-mono text-right text-[#F4F1EC] tabular-nums">
                      {formatDuration(c.durationSeconds)}
                    </td>
                    <td className="px-4 py-3 font-mono text-right text-[#A8A29E] tabular-nums">
                      {c.ratePerMin}/min
                    </td>
                    <td
                      className={`px-4 py-3 font-mono font-semibold text-right tabular-nums ${
                        isCaller ? 'text-rose-300' : 'text-emerald-400'
                      }`}
                    >
                      {isCaller
                        ? `-${c.totalCoinsCharged}`
                        : `+${c.hostEarnedCoins}`}
                    </td>
                    <td className="px-4 py-3 text-[#A8A29E] capitalize">
                      {c.endReason || c.status}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

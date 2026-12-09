import React from 'react';
import { Calendar } from 'lucide-react';
import { CallbackRequest, PublicUser, UserRole } from '../types';

interface CallbacksViewProps {
  portal: UserRole;
  user: PublicUser | null;
  callbacks: CallbackRequest[];
  onOpenAuth: () => void;
}

export const CallbacksView: React.FC<CallbacksViewProps> = ({
  portal,
  user,
  callbacks,
  onOpenAuth,
}) => {
  return (
    <section className="mx-auto max-w-[1280px] px-6 py-10">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs text-[#A8A29E] mb-2">
          {portal === 'host' ? 'Incoming Caller Queue' : 'Scheduled Requests'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EC]">
          Callback Requests
        </h1>
        <p className="mt-2 text-sm text-[#A8A29E]">
          {portal === 'host'
            ? 'Viewers who requested a voice or video callback when you were offline.'
            : 'Creators you asked to connect with when they come online.'}
        </p>
      </div>

      {!user ? (
        <div className="mt-8 rounded-xl border border-white/10 bg-[#16141B] p-8 text-center">
          <p className="text-sm text-[#A8A29E] mb-4">
            Sign in to view and manage callback requests.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="rounded-lg bg-[#E11D48] px-5 py-2 text-xs font-semibold text-white hover:bg-[#BE123C]"
          >
            Sign In
          </button>
        </div>
      ) : callbacks.length === 0 ? (
        <div className="mt-8 rounded-xl border border-white/10 bg-[#16141B] p-10 text-center">
          <Calendar className="mx-auto h-7 w-7 text-[#A8A29E] mb-3" />
          <p className="text-sm text-[#A8A29E]">
            {portal === 'host'
              ? 'No callback requests from viewers yet.'
              : 'No callback requests sent yet. Click "Request Callback" on any creator card to schedule one.'}
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
          {callbacks.map((cb) => (
            <div
              key={cb.id}
              className="rounded-xl border border-white/10 bg-[#16141B] p-5"
            >
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-[#F4F1EC]">
                  {portal === 'host'
                    ? `From ${cb.requesterName}`
                    : `To ${cb.hostName}`}
                </span>
                <span className="uppercase text-[#A8A29E]">{cb.mode} Call</span>
              </div>
              <p className="text-xs text-[#E5E0D8]">Preferred: {cb.preferredTime}</p>
              {cb.note && (
                <p className="mt-2 text-xs text-[#A8A29E]">"{cb.note}"</p>
              )}
              <p className="mt-3 text-[11px] text-[#A8A29E] tabular-nums">
                Requested {new Date(cb.createdAt).toLocaleString()} · Status: {cb.status}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

import { AlertCircle, CalendarX2, CheckCircle2, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { skillSwapApi } from '../services/api.ts';
import type { BookingRecord, BookingStatus, DemoMember } from '../types/skillswap.ts';
import { MemberAvatar } from './MemberAvatar.tsx';

interface MySessionsViewProps {
  activeMember: DemoMember;
  bookings: BookingRecord[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const STATUS_TABS: Array<'Upcoming' | 'Completed' | 'Cancelled' | 'All'> = [
  'Upcoming',
  'Completed',
  'Cancelled',
  'All',
];

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function StatusBadge({ status }: { status: BookingStatus }) {
  if (status === 'Completed') {
    return <span className="font-mono text-xs font-semibold text-emerald-700">Completed</span>;
  }
  if (status === 'Cancelled') {
    return <span className="font-mono text-xs font-semibold text-red-700">Cancelled</span>;
  }
  return <span className="font-mono text-xs font-semibold text-indigo-700">Booked</span>;
}

export function MySessionsView({
  activeMember,
  bookings,
  loading,
  onRefresh,
  onNotify,
}: MySessionsViewProps) {
  const [tab, setTab] = useState<'Upcoming' | 'Completed' | 'Cancelled' | 'All'>('Upcoming');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [ratingTargetId, setRatingTargetId] = useState<string | null>(null);
  const [ratingScore, setRatingScore] = useState<number>(5);
  const [ratingComment, setRatingComment] = useState<string>('');

  // Show sessions where the active member is the learner
  const learnerSessions = useMemo(
    () => bookings.filter((b) => b.learnerId === activeMember.id),
    [bookings, activeMember.id],
  );

  const filteredSessions = useMemo(() => {
    switch (tab) {
      case 'Upcoming':
        return learnerSessions.filter((b) => b.status === 'Booked');
      case 'Completed':
        return learnerSessions.filter((b) => b.status === 'Completed');
      case 'Cancelled':
        return learnerSessions.filter((b) => b.status === 'Cancelled');
      default:
        return learnerSessions;
    }
  }, [learnerSessions, tab]);

  async function handleCancel(booking: BookingRecord) {
    setBusyId(booking.id);
    try {
      const res = await skillSwapApi.cancelBooking(booking.id, activeMember.id);
      onNotify('success', res.message);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to cancel booking');
    } finally {
      setBusyId(null);
    }
  }

  async function handleSubmitRating(bookingId: string) {
    setBusyId(bookingId);
    try {
      const res = await skillSwapApi.submitRating({
        actorMemberId: activeMember.id,
        bookingId,
        rating: ratingScore,
        comment: ratingComment.trim(),
      });
      onNotify('success', res.message);
      setRatingTargetId(null);
      setRatingComment('');
      setRatingScore(5);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to submit rating');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            My Learning Sessions
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your booked, completed, and cancelled sessions, request eligible refunds, and rate mentors.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {STATUS_TABS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === item
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading your sessions...
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <CalendarX2 className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-3 font-display text-base font-semibold text-slate-900">
            No {tab === 'All' ? '' : tab.toLowerCase()} sessions found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Sessions you book from the Marketplace will appear here with cancellation and rating controls.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSessions.map((session) => {
            const startMs = new Date(session.slotStartTime).getTime();
            const nowMs = Date.now();
            const hasStarted = startMs <= nowMs;
            const canCancel = session.status === 'Booked' && !hasStarted;
            const hoursUntil = (startMs - nowMs) / (60 * 60 * 1000);
            const expectedRefund =
              hoursUntil >= 2 ? session.creditAmount : Math.floor(session.creditAmount * 0.5);
            const canRate = session.status === 'Completed' && !session.isRated;
            const isRatingOpen = ratingTargetId === session.id;

            return (
              <div
                key={session.id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-800">
                        {session.bookingCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{session.offerCategory}</span>
                      <span aria-hidden="true">·</span>
                      <StatusBadge status={session.status} />
                    </div>
                    <h2 className="font-display text-lg font-bold text-slate-950">
                      {session.offerTitle}
                    </h2>
                    <div className="flex items-center gap-2 pt-1">
                      <MemberAvatar
                        name={session.mentorName}
                        avatarUrl={session.mentorAvatar}
                        size="sm"
                      />
                      <span className="text-sm text-slate-700">
                        Mentor: <span className="font-semibold">{session.mentorName}</span>
                      </span>
                    </div>
                  </div>

                  <div className="text-left sm:text-right space-y-1 tabular-nums">
                    <p className="text-sm font-semibold text-slate-900">
                      {formatDateTime(session.slotStartTime)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Duration: {session.durationMinutes} min <span aria-hidden="true">·</span>{' '}
                      <span className="font-mono font-semibold text-indigo-700">
                        {session.creditAmount} cr
                      </span>
                    </p>
                    {session.status === 'Cancelled' && (
                      <p className="text-xs text-slate-600">
                        Refunded: <span className="font-semibold">{session.refundAmount} cr</span> ·
                        Retained: <span className="font-semibold">{session.retainedAmount} cr</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <div className="text-xs text-slate-500">
                    {session.status === 'Booked' && hasStarted && (
                      <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Session start time has passed — waiting for mentor to mark Completed.
                      </span>
                    )}
                    {canCancel && (
                      <span>
                        Cancellation refund if cancelled now:{' '}
                        <strong className="text-slate-800">
                          {expectedRefund} / {session.creditAmount} cr (
                          {hoursUntil >= 2 ? '100%, >= 2h notice' : '50% floor, < 2h notice'})
                        </strong>
                      </span>
                    )}
                    {session.status === 'Completed' && session.isRated && (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Rated {session.ratingValue} / 5 stars
                        {session.ratingComment ? ` — "${session.ratingComment}"` : ''}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {canCancel && (
                      <button
                        type="button"
                        disabled={busyId === session.id}
                        onClick={() => handleCancel(session)}
                        className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50 whitespace-nowrap"
                      >
                        {busyId === session.id ? 'Cancelling...' : 'Cancel Session'}
                      </button>
                    )}

                    {canRate && !isRatingOpen && (
                      <button
                        type="button"
                        onClick={() => {
                          setRatingTargetId(session.id);
                          setRatingScore(5);
                          setRatingComment('');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
                      >
                        <Star className="h-3.5 w-3.5" />
                        Rate Session
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Rating Form */}
                {isRatingOpen && (
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900">
                        Rate {session.mentorName} for {session.offerTitle}
                      </p>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRatingScore(star)}
                            aria-label={`Rate ${star} stars`}
                            className="p-1 rounded hover:bg-indigo-100"
                          >
                            <Star
                              className={`h-5 w-5 ${
                                star <= ratingScore
                                  ? 'text-amber-500 fill-amber-500'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      maxLength={300}
                      value={ratingComment}
                      onChange={(e) => setRatingComment(e.target.value)}
                      placeholder="Share helpful feedback about the session (optional)..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRatingTargetId(null)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busyId === session.id}
                        onClick={() => handleSubmitRating(session.id)}
                        className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {busyId === session.id ? 'Submitting...' : 'Submit Rating'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

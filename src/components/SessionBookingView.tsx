import { AlertCircle, Calendar, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { skillSwapApi } from '../services/api.ts';
import type {
  AppModule,
  BookingRecord,
  DemoMember,
  SkillOffer,
  WalletDetails,
} from '../types/skillswap.ts';
import { MemberAvatar } from './MemberAvatar.tsx';

interface SessionBookingViewProps {
  offers: SkillOffer[];
  activeMember: DemoMember;
  wallet: WalletDetails | null;
  bookings: BookingRecord[];
  selectedOfferId: string | null;
  onSelectOfferId: (offerId: string) => void;
  onBookingComplete: () => Promise<void>;
  onNavigate: (module: AppModule) => void;
}

function formatSlotWindow(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const datePart = start.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const startPart = start.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  const endPart = end.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} · ${startPart} – ${endPart}`;
}

export function SessionBookingView({
  offers,
  activeMember,
  wallet,
  bookings,
  selectedOfferId,
  onSelectOfferId,
  onBookingComplete,
  onNavigate,
}: SessionBookingViewProps) {
  const bookableOffers = useMemo(
    () => offers.filter((o) => o.mentorId !== activeMember.id),
    [offers, activeMember.id],
  );

  const activeOffer = useMemo(() => {
    if (selectedOfferId) {
      const found = offers.find((o) => o.id === selectedOfferId);
      if (found) return found;
    }
    return bookableOffers.find((o) => !o.isFullyBooked) ?? bookableOffers[0] ?? null;
  }, [offers, bookableOffers, selectedOfferId]);

  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    bookingCode: string;
    offerTitle: string;
    mentorName: string;
    slotLabel: string;
    creditAmount: number;
  } | null>(null);

  useEffect(() => {
    setSelectedSlotId('');
    setErrorMsg(null);
  }, [activeOffer?.id, activeMember.id]);

  const availableBalance = wallet?.availableCredits ?? activeMember.availableCredits;
  const activeLearnerBookings = useMemo(
    () => bookings.filter((b) => b.learnerId === activeMember.id && b.status === 'Booked'),
    [bookings, activeMember.id],
  );

  const selectedSlot = activeOffer?.availableSlots.find((s) => s.id === selectedSlotId) ?? null;

  // Client-side pre-flight hints (server still enforces all rules authoritatively)
  const validationIssue = useMemo(() => {
    if (!activeOffer) return 'Select an offer to continue.';
    if (activeOffer.mentorId === activeMember.id) {
      return 'You cannot book your own skill offer.';
    }
    if (activeOffer.availableSlots.length === 0) {
      return 'This offer is currently Fully Booked.';
    }
    if (availableBalance < activeOffer.creditCost) {
      return `Insufficient credits: need ${activeOffer.creditCost} cr, available ${availableBalance} cr.`;
    }
    if (activeLearnerBookings.length >= 3) {
      return 'Maximum 3 active bookings reached. Complete or cancel an existing session first.';
    }
    if (selectedSlot) {
      const sStart = new Date(selectedSlot.startTime).getTime();
      const sEnd = new Date(selectedSlot.endTime).getTime();
      const overlap = activeLearnerBookings.some((b) => {
        const bStart = new Date(b.slotStartTime).getTime();
        const bEnd = new Date(b.slotEndTime).getTime();
        return bStart < sEnd && sStart < bEnd;
      });
      if (overlap) {
        return 'Time conflict: this slot overlaps with one of your existing active bookings.';
      }
    }
    return null;
  }, [activeOffer, activeMember.id, availableBalance, activeLearnerBookings, selectedSlot]);

  async function handleConfirmBooking() {
    if (!activeOffer || !selectedSlot) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await skillSwapApi.createBooking({
        learnerId: activeMember.id,
        offerId: activeOffer.id,
        slotId: selectedSlot.id,
      });

      setConfirmedBooking({
        bookingCode: res.data.bookingCode,
        offerTitle: activeOffer.title,
        mentorName: activeOffer.mentorName,
        slotLabel: formatSlotWindow(selectedSlot.startTime, selectedSlot.endTime),
        creditAmount: activeOffer.creditCost,
      });
      setSelectedSlotId('');
      await onBookingComplete();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete booking');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
          Session Booking
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Select an offer, pick an open future time slot, and confirm escrow credit reservation.
        </p>
      </div>

      {confirmedBooking && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-lg font-bold text-emerald-950">
                  Booking Confirmed — {confirmedBooking.bookingCode}
                </h2>
                <p className="mt-1 text-sm text-emerald-900">
                  <span className="font-semibold">{confirmedBooking.offerTitle}</span> with{' '}
                  {confirmedBooking.mentorName} ({confirmedBooking.slotLabel}).
                </p>
                <p className="mt-1 text-xs text-emerald-800 tabular-nums">
                  {confirmedBooking.creditAmount} credit
                  {confirmedBooking.creditAmount === 1 ? '' : 's'} moved to escrow until session
                  completion.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('sessions')}
                className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
              >
                View My Sessions
              </button>
              <button
                type="button"
                onClick={() => setConfirmedBooking(null)}
                className="rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 whitespace-nowrap"
              >
                Book Another
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Step 1 & 2: Offer Selection & Future Slot Picker */}
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <label
              htmlFor="offer-select"
              className="block font-display text-sm font-bold text-slate-950"
            >
              1. Choose a Skill Offer
            </label>
            <select
              id="offer-select"
              value={activeOffer?.id ?? ''}
              onChange={(e) => onSelectOfferId(e.target.value)}
              className="mt-2.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            >
              {offers.map((offer) => (
                <option key={offer.id} value={offer.id}>
                  {offer.title} — {offer.mentorName} ({offer.creditCost} cr ·{' '}
                  {offer.mentorId === activeMember.id
                    ? 'Your Offer'
                    : offer.isFullyBooked
                      ? 'Fully Booked'
                      : `${offer.availableSlotsCount} slots`}
                  )
                </option>
              ))}
            </select>

            {activeOffer && (
              <div className="mt-4 pt-4 border-t border-slate-100 flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <MemberAvatar
                    name={activeOffer.mentorName}
                    avatarUrl={activeOffer.mentorAvatar}
                    size="md"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      {activeOffer.mentorName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {activeOffer.mentorMajor} <span aria-hidden="true">·</span>{' '}
                      <span className="font-mono">{activeOffer.mentorRollNumber}</span>
                    </p>
                  </div>
                </div>
                <div className="text-right text-xs text-slate-600 tabular-nums">
                  <p className="font-semibold text-indigo-700 text-sm">
                    {activeOffer.creditCost} {activeOffer.creditCost === 1 ? 'credit' : 'credits'}
                  </p>
                  <p>{activeOffer.durationMinutes} min session</p>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-slate-950">
                2. Select an Available Future Slot
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {activeOffer?.availableSlots.length ?? 0} open
              </span>
            </div>

            {!activeOffer || activeOffer.availableSlots.length === 0 ? (
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-6 text-center">
                <Calendar className="mx-auto h-5 w-5 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-slate-800">
                  No open future slots available
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Choose another offer from the dropdown above or browse the Marketplace.
                </p>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {activeOffer.availableSlots.map((slot) => {
                  const isSelected = selectedSlotId === slot.id;
                  const hoursAway =
                    (new Date(slot.startTime).getTime() - Date.now()) / (60 * 60 * 1000);
                  const isShortNotice = hoursAway < 2;

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/70'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Clock
                          className={`h-4 w-4 shrink-0 ${
                            isSelected ? 'text-indigo-600' : 'text-slate-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 tabular-nums">
                            {formatSlotWindow(slot.startTime, slot.endTime)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {isShortNotice
                              ? 'Starts within 2 hours (50% cancellation refund window)'
                              : '100% refundable if cancelled >= 2h before start'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold whitespace-nowrap ${
                          isSelected ? 'text-indigo-700' : 'text-slate-500'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Choose'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Step 3: Review & Confirm Summary */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 space-y-5">
          <div>
            <h2 className="font-display text-base font-bold text-slate-950">
              3. Review & Confirm Booking
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Booking as <span className="font-semibold text-slate-800">{activeMember.displayName}</span>
            </p>
          </div>

          {activeOffer ? (
            <div className="space-y-3 border-y border-slate-100 py-4 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Skill Session</span>
                <span className="font-semibold text-slate-900 text-right">{activeOffer.title}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Mentor</span>
                <span className="font-medium text-slate-900">{activeOffer.mentorName}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Duration</span>
                <span className="font-mono text-slate-900 tabular-nums">
                  {activeOffer.durationMinutes} min
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Selected Slot</span>
                <span className="font-medium text-slate-900 text-right tabular-nums">
                  {selectedSlot
                    ? formatSlotWindow(selectedSlot.startTime, selectedSlot.endTime)
                    : 'Not selected yet'}
                </span>
              </div>
              <div className="flex justify-between gap-3 pt-2 border-t border-slate-100">
                <span className="text-slate-500">Available Credits</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {availableBalance} cr
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Escrow Cost</span>
                <span className="font-mono font-semibold text-indigo-700 tabular-nums">
                  -{activeOffer.creditCost} cr
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Balance After Booking</span>
                <span className="font-mono font-bold text-slate-950 tabular-nums">
                  {Math.max(0, availableBalance - activeOffer.creditCost)} cr
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Active Booking Quota</span>
                <span className="font-mono text-slate-700 tabular-nums">
                  {activeLearnerBookings.length} / 3 active
                </span>
              </div>
            </div>
          ) : null}

          {validationIssue && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{validationIssue}</span>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="button"
            disabled={!selectedSlot || Boolean(validationIssue) || submitting}
            onClick={handleConfirmBooking}
            className="w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {submitting ? 'Reserving Slot & Escrow...' : 'Confirm Booking'}
          </button>

          <div className="flex items-start gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
            <span>
              All validations and row locks are enforced atomically in PostgreSQL to prevent double
              bookings.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

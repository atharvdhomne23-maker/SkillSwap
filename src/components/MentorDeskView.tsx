import { CalendarPlus, CheckCircle2, Edit3, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { skillSwapApi } from '../services/api.ts';
import type {
  BookingRecord,
  DemoMember,
  SkillCategory,
  SkillLevel,
  SkillOffer,
} from '../types/skillswap.ts';
import { MemberAvatar } from './MemberAvatar.tsx';

interface MentorDeskViewProps {
  activeMember: DemoMember;
  offers: SkillOffer[];
  bookings: BookingRecord[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const CATEGORIES: SkillCategory[] = [
  'Programming',
  'Design',
  'Data & AI',
  'Academics',
  'Languages',
  'Career & Prep',
];
const LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function MentorDeskView({
  activeMember,
  offers,
  bookings,
  onRefresh,
  onNotify,
}: MentorDeskViewProps) {
  const myOffers = useMemo(
    () => offers.filter((o) => o.mentorId === activeMember.id),
    [offers, activeMember.id],
  );

  const mentorBookings = useMemo(
    () => bookings.filter((b) => b.mentorId === activeMember.id),
    [bookings, activeMember.id],
  );

  // Create Offer Form State
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [level, setLevel] = useState<SkillLevel>('Intermediate');
  const [durationMinutes, setDurationMinutes] = useState<30 | 60>(60);
  const [creditCost, setCreditCost] = useState<number>(2);
  const [initialSlotLocal, setInitialSlotLocal] = useState<string>(() =>
    toLocalInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000)),
  );
  const [submitting, setSubmitting] = useState(false);

  // Edit Offer State
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState<SkillCategory>('Programming');
  const [editLevel, setEditLevel] = useState<SkillLevel>('Intermediate');
  const [editDuration, setEditDuration] = useState<30 | 60>(60);
  const [editCost, setEditCost] = useState<number>(2);

  // Add Slot State
  const [addSlotOfferId, setAddSlotOfferId] = useState<string | null>(null);
  const [newSlotLocal, setNewSlotLocal] = useState<string>(() =>
    toLocalInputValue(new Date(Date.now() + 48 * 60 * 60 * 1000)),
  );

  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  async function handleCreateOffer(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const slotDate = new Date(initialSlotLocal);
      if (Number.isNaN(slotDate.getTime())) {
        throw new Error('Please choose a valid future date and time for your first slot.');
      }
      const res = await skillSwapApi.createOffer({
        mentorId: activeMember.id,
        title,
        description,
        category,
        level,
        durationMinutes,
        creditCost,
        slotStartTimes: [slotDate.toISOString()],
      });
      onNotify('success', res.message);
      setTitle('');
      setDescription('');
      setShowCreateForm(false);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to create offer');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(offer: SkillOffer) {
    setEditingOfferId(offer.id);
    setEditTitle(offer.title);
    setEditDescription(offer.description);
    setEditCategory(offer.category);
    setEditLevel(offer.level);
    setEditDuration(offer.durationMinutes);
    setEditCost(offer.creditCost);
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingOfferId) return;
    setSubmitting(true);
    try {
      const res = await skillSwapApi.updateOffer(editingOfferId, {
        actorMemberId: activeMember.id,
        title: editTitle,
        description: editDescription,
        category: editCategory,
        level: editLevel,
        durationMinutes: editDuration,
        creditCost: editCost,
      });
      onNotify('success', res.message);
      setEditingOfferId(null);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update offer');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteOffer(offerId: string) {
    setSubmitting(true);
    try {
      const res = await skillSwapApi.deleteOffer(offerId, activeMember.id);
      onNotify('success', res.message);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to delete offer');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddSlot(e: FormEvent) {
    e.preventDefault();
    if (!addSlotOfferId) return;
    setSubmitting(true);
    try {
      const slotDate = new Date(newSlotLocal);
      if (Number.isNaN(slotDate.getTime())) {
        throw new Error('Please choose a valid future slot date and time.');
      }
      const res = await skillSwapApi.addSlots(addSlotOfferId, activeMember.id, [
        slotDate.toISOString(),
      ]);
      onNotify('success', res.message);
      setAddSlotOfferId(null);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to add slot');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCompleteBooking(bookingId: string) {
    setBusyBookingId(bookingId);
    try {
      const res = await skillSwapApi.completeBooking(bookingId, activeMember.id);
      onNotify('success', res.message);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to complete session');
    } finally {
      setBusyBookingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            Mentor Desk
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Publish skill offers, manage open time slots, and mark finished sessions Completed to earn credits.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          {showCreateForm ? 'Close Offer Form' : 'Create Skill Offer'}
        </button>
      </div>

      {/* Create New Offer Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateOffer}
          className="rounded-xl border border-indigo-200 bg-white p-6 space-y-4"
        >
          <h2 className="font-display text-base font-bold text-slate-950">
            Publish New Skill Offer
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Skill Title</label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={90}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Next.js App Router & Server Actions Workshop"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Session Description
              </label>
              <textarea
                required
                minLength={15}
                maxLength={500}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what the student will learn, prerequisites, and hands-on exercises..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SkillCategory)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Skill Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as SkillLevel)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Duration (30 or 60 min)
              </label>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) as 30 | 60)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Credit Cost (1 to 5 credits)
              </label>
              <select
                value={creditCost}
                onChange={(e) => setCreditCost(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                {[1, 2, 3, 4, 5].map((c) => (
                  <option key={c} value={c}>
                    {c} {c === 1 ? 'credit' : 'credits'}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Initial Future Slot Start Time
              </label>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <input
                  type="datetime-local"
                  required
                  value={initialSlotLocal}
                  onChange={(e) => setInitialSlotLocal(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setInitialSlotLocal(toLocalInputValue(new Date(Date.now() + 90 * 60 * 1000)))
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  +90 min
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setInitialSlotLocal(
                      toLocalInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000)),
                    )
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  +24 hours
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish Skill Offer'}
            </button>
          </div>
        </form>
      )}

      {/* Two-column Mentor Desk: My Offers & Incoming Bookings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: My Offers */}
        <div className="space-y-4 lg:col-span-6">
          <h2 className="font-display text-base font-bold text-slate-950">
            My Published Offers ({myOffers.length})
          </h2>

          {myOffers.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              You have not created any offers yet. Click "Create Skill Offer" to start mentoring.
            </div>
          ) : (
            myOffers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
              >
                {editingOfferId === offer.id ? (
                  <form onSubmit={handleSaveEdit} className="space-y-3">
                    <input
                      type="text"
                      required
                      minLength={4}
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold"
                    />
                    <textarea
                      required
                      minLength={15}
                      rows={2}
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as SkillCategory)}
                        className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <select
                        value={editLevel}
                        onChange={(e) => setEditLevel(e.target.value as SkillLevel)}
                        className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
                      >
                        {LEVELS.map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                      <select
                        value={editDuration}
                        onChange={(e) => setEditDuration(Number(e.target.value) as 30 | 60)}
                        className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
                      >
                        <option value={30}>30 min</option>
                        <option value={60}>60 min</option>
                      </select>
                      <select
                        value={editCost}
                        onChange={(e) => setEditCost(Number(e.target.value))}
                        className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
                      >
                        {[1, 2, 3, 4, 5].map((c) => (
                          <option key={c} value={c}>
                            {c} cr
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingOfferId(null)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Save Changes
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500">
                          {offer.category} <span aria-hidden="true">·</span> {offer.level}{' '}
                          <span aria-hidden="true">·</span> {offer.durationMinutes} min
                        </p>
                        <h3 className="mt-1 font-display text-base font-bold text-slate-950">
                          {offer.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {offer.description}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold text-indigo-700 tabular-nums shrink-0">
                        {offer.creditCost} cr
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 tabular-nums">
                      Open future slots:{' '}
                      <strong className="text-slate-900">{offer.availableSlotsCount}</strong>
                      {offer.availableSlots.length > 0 && (
                        <span className="text-slate-500">
                          {' '}
                          (next: {formatDateTime(offer.availableSlots[0].startTime)})
                        </span>
                      )}
                    </div>

                    {addSlotOfferId === offer.id && (
                      <form
                        onSubmit={handleAddSlot}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2"
                      >
                        <label className="block text-xs font-semibold text-slate-700">
                          Add Available Future Slot
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="datetime-local"
                            required
                            value={newSlotLocal}
                            onChange={(e) => setNewSlotLocal(e.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <button
                            type="submit"
                            disabled={submitting}
                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600"
                          >
                            Add Slot
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddSlotOfferId(null)}
                            className="text-xs font-medium text-slate-500 hover:text-slate-800"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setAddSlotOfferId(offer.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        Add Slot
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(offer)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleDeleteOffer(offer.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>

        {/* Right: Bookings for Mentor's Offers */}
        <div className="space-y-4 lg:col-span-6">
          <h2 className="font-display text-base font-bold text-slate-950">
            Incoming Mentoring Sessions ({mentorBookings.length})
          </h2>

          {mentorBookings.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No students have booked your offers yet.
            </div>
          ) : (
            mentorBookings.map((booking) => {
              const hasStarted = new Date(booking.slotStartTime).getTime() <= Date.now();
              const canComplete = booking.status === 'Booked' && hasStarted;

              return (
                <div
                  key={booking.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-800">
                          {booking.bookingCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-mono font-semibold ${
                            booking.status === 'Completed'
                              ? 'text-emerald-700'
                              : booking.status === 'Cancelled'
                                ? 'text-red-700'
                                : 'text-indigo-700'
                          }`}
                        >
                          {booking.status}
                        </span>
                      </div>
                      <h3 className="mt-1 font-display text-base font-bold text-slate-950">
                        {booking.offerTitle}
                      </h3>
                    </div>
                    <span className="font-mono text-sm font-bold text-emerald-700 tabular-nums shrink-0">
                      +{booking.creditAmount} cr
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <MemberAvatar
                        name={booking.learnerName}
                        avatarUrl={booking.learnerAvatar}
                        size="sm"
                      />
                      <span>
                        Learner: <strong className="text-slate-900">{booking.learnerName}</strong> (
                        <span className="font-mono">{booking.learnerRollNumber}</span>)
                      </span>
                    </div>
                    <span className="tabular-nums font-medium">
                      {formatDateTime(booking.slotStartTime)}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      {booking.status === 'Completed'
                        ? 'Credits released to your wallet.'
                        : booking.status === 'Cancelled'
                          ? `Cancelled (${booking.retainedAmount} cr retained).`
                          : hasStarted
                            ? 'Session start time passed — eligible to complete.'
                            : 'Completion unlocks once session start time passes.'}
                    </span>

                    {booking.status === 'Booked' && (
                      <button
                        type="button"
                        disabled={!canComplete || busyBookingId === booking.id}
                        onClick={() => handleCompleteBooking(booking.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {busyBookingId === booking.id ? 'Completing...' : 'Mark Completed'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

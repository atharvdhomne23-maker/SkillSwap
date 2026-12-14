import { randomInt } from 'node:crypto';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { bookings, offers, profiles, ratings, slots, transactions, wallets } from '../../db/schema.ts';
import { AppError } from '../errors.ts';
import { assertValidDemoMember } from '../validation.ts';

function generateBookingCode(): string {
  return `SW-${randomInt(100000, 999999)}`;
}

export async function createBooking(input: {
  learnerId: string;
  offerId: string;
  slotId: string;
}) {
  const learnerId = assertValidDemoMember(input.learnerId);

  return await db.transaction(async (tx) => {
    const now = new Date();

    // 1. Lock the target slot FOR UPDATE to prevent concurrent double-booking
    const lockedSlotResult = await tx.execute(
      sql`SELECT id, offer_id, start_time, end_time, is_booked FROM slots WHERE id = ${input.slotId}::uuid FOR UPDATE`,
    );
    const slotRow = lockedSlotResult.rows[0] as
      | { id: string; offer_id: string; start_time: Date; end_time: Date; is_booked: boolean }
      | undefined;

    if (!slotRow) {
      throw new AppError('Selected time slot does not exist', 404, 'SLOT_NOT_FOUND');
    }
    if (slotRow.offer_id !== input.offerId) {
      throw new AppError('Selected slot does not belong to this skill offer', 400, 'SLOT_OFFER_MISMATCH');
    }
    if (slotRow.is_booked) {
      throw new AppError('This slot has already been booked by another student', 409, 'SLOT_ALREADY_BOOKED');
    }
    const slotStart = new Date(slotRow.start_time);
    const slotEnd = new Date(slotRow.end_time);
    if (slotStart.getTime() <= now.getTime()) {
      throw new AppError('Cannot book a slot in the past', 400, 'PAST_SLOT');
    }

    // 2. Fetch and verify offer
    const offerRows = await tx
      .select()
      .from(offers)
      .where(and(eq(offers.id, input.offerId), eq(offers.isActive, true)))
      .limit(1);

    if (offerRows.length === 0) {
      throw new AppError('Skill offer not found or inactive', 404, 'OFFER_NOT_FOUND');
    }
    const offer = offerRows[0];

    // 3. Prevent self-booking
    if (offer.mentorId === learnerId) {
      throw new AppError('You cannot book your own skill offer', 400, 'SELF_BOOKING_FORBIDDEN');
    }

    // 4. Lock learner wallet FOR UPDATE to prevent race-condition negative balances
    const lockedWalletResult = await tx.execute(
      sql`SELECT id, member_id, available_credits, escrow_credits FROM wallets WHERE member_id = ${learnerId}::uuid FOR UPDATE`,
    );
    const walletRow = lockedWalletResult.rows[0] as
      | { id: string; member_id: string; available_credits: number; escrow_credits: number }
      | undefined;

    if (!walletRow) {
      throw new AppError('Member wallet not found', 404, 'WALLET_NOT_FOUND');
    }
    if (walletRow.available_credits < offer.creditCost) {
      throw new AppError(
        `Insufficient credits: this session costs ${offer.creditCost} credits, but you have ${walletRow.available_credits} available.`,
        400,
        'INSUFFICIENT_CREDITS',
      );
    }

    // 5. Enforce max 3 active bookings & no overlapping active booking for learner
    const activeBookings = await tx
      .select({
        id: bookings.id,
        startTime: slots.startTime,
        endTime: slots.endTime,
      })
      .from(bookings)
      .innerJoin(slots, eq(bookings.slotId, slots.id))
      .where(and(eq(bookings.learnerId, learnerId), eq(bookings.status, 'Booked')));

    if (activeBookings.length >= 3) {
      throw new AppError(
        'Maximum limit of 3 active bookings reached. Complete or cancel an existing session first.',
        400,
        'MAX_ACTIVE_BOOKINGS',
      );
    }

    const hasOverlap = activeBookings.some((b) => {
      const bStart = new Date(b.startTime).getTime();
      const bEnd = new Date(b.endTime).getTime();
      return bStart < slotEnd.getTime() && slotStart.getTime() < bEnd;
    });

    if (hasOverlap) {
      throw new AppError(
        'Time conflict: you already have an overlapping active booking during this window.',
        409,
        'OVERLAPPING_BOOKING',
      );
    }

    // 6. Atomically reserve slot, create booking, move credits to escrow, record transaction
    await tx
      .update(slots)
      .set({ isBooked: true })
      .where(eq(slots.id, input.slotId));

    const newAvailable = walletRow.available_credits - offer.creditCost;
    const newEscrow = walletRow.escrow_credits + offer.creditCost;

    await tx
      .update(wallets)
      .set({
        availableCredits: newAvailable,
        escrowCredits: newEscrow,
        updatedAt: now,
      })
      .where(eq(wallets.memberId, learnerId));

    const bookingCode = generateBookingCode();
    const [createdBooking] = await tx
      .insert(bookings)
      .values({
        bookingCode,
        offerId: offer.id,
        slotId: input.slotId,
        learnerId,
        mentorId: offer.mentorId,
        creditAmount: offer.creditCost,
        status: 'Booked',
        refundAmount: 0,
        retainedAmount: 0,
        bookedAt: now,
      })
      .returning();

    await tx.insert(transactions).values({
      memberId: learnerId,
      bookingId: createdBooking.id,
      txType: 'BOOKING',
      amount: -offer.creditCost,
      escrowDelta: offer.creditCost,
      balanceAfter: newAvailable,
      description: `Escrowed ${offer.creditCost} credit${offer.creditCost === 1 ? '' : 's'} for ${offer.title}`,
      createdAt: now,
    });

    return {
      ...createdBooking,
      offerTitle: offer.title,
      slotStartTime: slotStart,
      slotEndTime: slotEnd,
      walletBalanceAfter: newAvailable,
      escrowAfter: newEscrow,
    };
  });
}

export async function listBookings(params: {
  memberId?: string;
  role?: 'learner' | 'mentor' | 'all';
  status?: string;
}) {
  if (params.memberId) {
    assertValidDemoMember(params.memberId);
  }

  const allProfiles = await db.select().from(profiles);
  const profileMap = new Map(allProfiles.map((p) => [p.id, p]));

  const rows = await db
    .select({
      id: bookings.id,
      bookingCode: bookings.bookingCode,
      offerId: bookings.offerId,
      offerTitle: offers.title,
      offerCategory: offers.category,
      offerLevel: offers.level,
      durationMinutes: offers.durationMinutes,
      slotId: bookings.slotId,
      slotStartTime: slots.startTime,
      slotEndTime: slots.endTime,
      learnerId: bookings.learnerId,
      mentorId: bookings.mentorId,
      creditAmount: bookings.creditAmount,
      status: bookings.status,
      refundAmount: bookings.refundAmount,
      retainedAmount: bookings.retainedAmount,
      bookedAt: bookings.bookedAt,
      completedAt: bookings.completedAt,
      cancelledAt: bookings.cancelledAt,
      ratingId: ratings.id,
      ratingValue: ratings.rating,
      ratingComment: ratings.comment,
    })
    .from(bookings)
    .innerJoin(offers, eq(bookings.offerId, offers.id))
    .innerJoin(slots, eq(bookings.slotId, slots.id))
    .leftJoin(ratings, eq(ratings.bookingId, bookings.id))
    .orderBy(desc(slots.startTime));

  const filtered = rows.filter((row) => {
    if (params.memberId) {
      if (params.role === 'learner' && row.learnerId !== params.memberId) return false;
      if (params.role === 'mentor' && row.mentorId !== params.memberId) return false;
      if (
        (!params.role || params.role === 'all') &&
        row.learnerId !== params.memberId &&
        row.mentorId !== params.memberId
      ) {
        return false;
      }
    }
    if (params.status && params.status !== 'All' && row.status !== params.status) {
      return false;
    }
    return true;
  });

  return filtered.map((row) => {
    const learner = profileMap.get(row.learnerId);
    const mentor = profileMap.get(row.mentorId);
    return {
      ...row,
      learnerName: learner?.displayName ?? 'Student',
      learnerRollNumber: learner?.rollNumber ?? '',
      learnerAvatar: learner?.avatarUrl ?? '',
      mentorName: mentor?.displayName ?? 'Mentor',
      mentorRollNumber: mentor?.rollNumber ?? '',
      mentorAvatar: mentor?.avatarUrl ?? '',
      isRated: Boolean(row.ratingId),
    };
  });
}

export async function getBookingById(bookingId: string) {
  const all = await listBookings({});
  const found = all.find((b) => b.id === bookingId);
  if (!found) {
    throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
  }
  return found;
}

export async function cancelBooking(bookingId: string, actorMemberIdInput: string) {
  const actorMemberId = assertValidDemoMember(actorMemberIdInput);

  return await db.transaction(async (tx) => {
    const now = new Date();

    // 1. Lock booking row
    const lockedBooking = await tx.execute(
      sql`SELECT id, booking_code, offer_id, slot_id, learner_id, mentor_id, credit_amount, status FROM bookings WHERE id = ${bookingId}::uuid FOR UPDATE`,
    );
    const bRow = lockedBooking.rows[0] as
      | {
          id: string;
          booking_code: string;
          offer_id: string;
          slot_id: string;
          learner_id: string;
          mentor_id: string;
          credit_amount: number;
          status: string;
        }
      | undefined;

    if (!bRow) {
      throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
    }
    if (bRow.learner_id !== actorMemberId) {
      throw new AppError('Only the learner who booked this session can cancel it', 403, 'NOT_BOOKING_LEARNER');
    }
    if (bRow.status !== 'Booked') {
      throw new AppError(
        `Cannot cancel a booking with status '${bRow.status}'`,
        400,
        'INVALID_BOOKING_STATUS',
      );
    }

    // 2. Lock slot & check start time
    const lockedSlot = await tx.execute(
      sql`SELECT id, start_time FROM slots WHERE id = ${bRow.slot_id}::uuid FOR UPDATE`,
    );
    const slotRow = lockedSlot.rows[0] as { id: string; start_time: Date } | undefined;
    if (!slotRow) {
      throw new AppError('Associated slot not found', 404, 'SLOT_NOT_FOUND');
    }
    const slotStart = new Date(slotRow.start_time);
    if (slotStart.getTime() <= now.getTime()) {
      throw new AppError(
        'Cannot cancel a session that has already started or passed',
        400,
        'SESSION_ALREADY_STARTED',
      );
    }

    // 3. Calculate refund (>= 2 hours: 100%, < 2 hours: 50% rounded down)
    const hoursUntilStart = (slotStart.getTime() - now.getTime()) / (60 * 60 * 1000);
    const refundAmount =
      hoursUntilStart >= 2 ? bRow.credit_amount : Math.floor(bRow.credit_amount * 0.5);
    const retainedAmount = bRow.credit_amount - refundAmount;

    // 4. Lock wallets in deterministic UUID order to avoid deadlocks
    const [firstId, secondId] =
      bRow.learner_id < bRow.mentor_id
        ? [bRow.learner_id, bRow.mentor_id]
        : [bRow.mentor_id, bRow.learner_id];

    await tx.execute(sql`SELECT id FROM wallets WHERE member_id = ${firstId}::uuid FOR UPDATE`);
    await tx.execute(sql`SELECT id FROM wallets WHERE member_id = ${secondId}::uuid FOR UPDATE`);

    const [learnerWallet] = await tx
      .select()
      .from(wallets)
      .where(eq(wallets.memberId, bRow.learner_id));
    const [mentorWallet] = await tx
      .select()
      .from(wallets)
      .where(eq(wallets.memberId, bRow.mentor_id));

    const [offer] = await tx.select().from(offers).where(eq(offers.id, bRow.offer_id));
    const offerTitle = offer?.title ?? 'Skill Session';

    const newLearnerAvailable = learnerWallet.availableCredits + refundAmount;
    const newLearnerEscrow = learnerWallet.escrowCredits - bRow.credit_amount;

    await tx
      .update(wallets)
      .set({
        availableCredits: newLearnerAvailable,
        escrowCredits: newLearnerEscrow,
        totalSpent: learnerWallet.totalSpent + retainedAmount,
        updatedAt: now,
      })
      .where(eq(wallets.memberId, bRow.learner_id));

    if (retainedAmount > 0) {
      const newMentorAvailable = mentorWallet.availableCredits + retainedAmount;
      await tx
        .update(wallets)
        .set({
          availableCredits: newMentorAvailable,
          totalEarned: mentorWallet.totalEarned + retainedAmount,
          updatedAt: now,
        })
        .where(eq(wallets.memberId, bRow.mentor_id));

      await tx.insert(transactions).values({
        memberId: bRow.mentor_id,
        bookingId: bRow.id,
        txType: 'EARNING',
        amount: retainedAmount,
        escrowDelta: 0,
        balanceAfter: newMentorAvailable,
        description: `Late cancellation compensation (${retainedAmount} cr retained, < 2h notice) for ${offerTitle}`,
        createdAt: now,
      });
    }

    await tx.insert(transactions).values({
      memberId: bRow.learner_id,
      bookingId: bRow.id,
      txType: 'REFUND',
      amount: refundAmount,
      escrowDelta: -bRow.credit_amount,
      balanceAfter: newLearnerAvailable,
      description:
        hoursUntilStart >= 2
          ? `100% refund (${refundAmount} cr) for cancelled ${offerTitle} (>= 2h notice)`
          : `50% late-cancellation refund (${refundAmount} cr; ${retainedAmount} cr retained) for ${offerTitle}`,
      createdAt: now,
    });

    await tx
      .update(slots)
      .set({ isBooked: false })
      .where(eq(slots.id, bRow.slot_id));

    const [updatedBooking] = await tx
      .update(bookings)
      .set({
        status: 'Cancelled',
        refundAmount,
        retainedAmount,
        cancelledAt: now,
      })
      .where(eq(bookings.id, bRow.id))
      .returning();

    return {
      ...updatedBooking,
      refundPolicyApplied: hoursUntilStart >= 2 ? '100% (>= 2h notice)' : '50% (< 2h notice)',
      walletBalanceAfter: newLearnerAvailable,
    };
  });
}

export async function completeBooking(bookingId: string, actorMemberIdInput: string) {
  const actorMemberId = assertValidDemoMember(actorMemberIdInput);

  return await db.transaction(async (tx) => {
    const now = new Date();

    const lockedBooking = await tx.execute(
      sql`SELECT id, booking_code, offer_id, slot_id, learner_id, mentor_id, credit_amount, status FROM bookings WHERE id = ${bookingId}::uuid FOR UPDATE`,
    );
    const bRow = lockedBooking.rows[0] as
      | {
          id: string;
          booking_code: string;
          offer_id: string;
          slot_id: string;
          learner_id: string;
          mentor_id: string;
          credit_amount: number;
          status: string;
        }
      | undefined;

    if (!bRow) {
      throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
    }
    if (bRow.mentor_id !== actorMemberId) {
      throw new AppError('Only the assigned mentor can mark this session Completed', 403, 'NOT_BOOKING_MENTOR');
    }
    if (bRow.status === 'Completed') {
      throw new AppError('This session has already been marked Completed', 409, 'ALREADY_COMPLETED');
    }
    if (bRow.status !== 'Booked') {
      throw new AppError(
        `Cannot complete a booking with status '${bRow.status}'`,
        400,
        'INVALID_BOOKING_STATUS',
      );
    }

    const [slotRow] = await tx.select().from(slots).where(eq(slots.id, bRow.slot_id));
    if (!slotRow) {
      throw new AppError('Slot not found', 404, 'SLOT_NOT_FOUND');
    }
    if (new Date(slotRow.startTime).getTime() > now.getTime()) {
      throw new AppError(
        'Cannot complete a session before its scheduled start time has passed',
        400,
        'SESSION_NOT_STARTED_YET',
      );
    }

    // Lock wallets in deterministic order
    const [firstId, secondId] =
      bRow.learner_id < bRow.mentor_id
        ? [bRow.learner_id, bRow.mentor_id]
        : [bRow.mentor_id, bRow.learner_id];

    await tx.execute(sql`SELECT id FROM wallets WHERE member_id = ${firstId}::uuid FOR UPDATE`);
    await tx.execute(sql`SELECT id FROM wallets WHERE member_id = ${secondId}::uuid FOR UPDATE`);

    const [learnerWallet] = await tx
      .select()
      .from(wallets)
      .where(eq(wallets.memberId, bRow.learner_id));
    const [mentorWallet] = await tx
      .select()
      .from(wallets)
      .where(eq(wallets.memberId, bRow.mentor_id));

    const [offer] = await tx.select().from(offers).where(eq(offers.id, bRow.offer_id));
    const offerTitle = offer?.title ?? 'Skill Session';

    await tx
      .update(wallets)
      .set({
        escrowCredits: learnerWallet.escrowCredits - bRow.credit_amount,
        totalSpent: learnerWallet.totalSpent + bRow.credit_amount,
        updatedAt: now,
      })
      .where(eq(wallets.memberId, bRow.learner_id));

    const newMentorAvailable = mentorWallet.availableCredits + bRow.credit_amount;
    await tx
      .update(wallets)
      .set({
        availableCredits: newMentorAvailable,
        totalEarned: mentorWallet.totalEarned + bRow.credit_amount,
        updatedAt: now,
      })
      .where(eq(wallets.memberId, bRow.mentor_id));

    await tx.insert(transactions).values({
      memberId: bRow.mentor_id,
      bookingId: bRow.id,
      txType: 'EARNING',
      amount: bRow.credit_amount,
      escrowDelta: 0,
      balanceAfter: newMentorAvailable,
      description: `Earned ${bRow.credit_amount} credit${bRow.credit_amount === 1 ? '' : 's'} from ${offerTitle}`,
      createdAt: now,
    });

    const [updatedBooking] = await tx
      .update(bookings)
      .set({
        status: 'Completed',
        completedAt: now,
      })
      .where(eq(bookings.id, bRow.id))
      .returning();

    return {
      ...updatedBooking,
      mentorBalanceAfter: newMentorAvailable,
    };
  });
}

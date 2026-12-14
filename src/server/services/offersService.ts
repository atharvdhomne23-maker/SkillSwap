import { and, asc, desc, eq, gt, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { bookings, offers, profiles, ratings, slots } from '../../db/schema.ts';
import { AppError } from '../errors.ts';
import { assertValidDemoMember } from '../validation.ts';

export interface OfferFilters {
  search?: string;
  category?: string;
  level?: string;
  mentorId?: string;
  sort?: 'cost_asc' | 'cost_desc' | 'rating_desc' | 'newest';
}

export async function listOffers(filters: OfferFilters = {}) {
  const rows = await db
    .select({
      id: offers.id,
      mentorId: offers.mentorId,
      mentorName: profiles.displayName,
      mentorRollNumber: profiles.rollNumber,
      mentorMajor: profiles.major,
      mentorAvatar: profiles.avatarUrl,
      title: offers.title,
      description: offers.description,
      category: offers.category,
      level: offers.level,
      durationMinutes: offers.durationMinutes,
      creditCost: offers.creditCost,
      avgRating: offers.avgRating,
      ratingCount: offers.ratingCount,
      createdAt: offers.createdAt,
    })
    .from(offers)
    .innerJoin(profiles, eq(offers.mentorId, profiles.id))
    .where(eq(offers.isActive, true));

  const now = new Date();
  const futureAvailableSlots = await db
    .select({
      id: slots.id,
      offerId: slots.offerId,
      startTime: slots.startTime,
      endTime: slots.endTime,
      isBooked: slots.isBooked,
    })
    .from(slots)
    .where(and(eq(slots.isBooked, false), gt(slots.startTime, now)))
    .orderBy(asc(slots.startTime));

  const slotsByOffer = new Map<string, typeof futureAvailableSlots>();
  for (const s of futureAvailableSlots) {
    const arr = slotsByOffer.get(s.offerId) ?? [];
    arr.push(s);
    slotsByOffer.set(s.offerId, arr);
  }

  let enriched = rows.map((row) => {
    const avail = slotsByOffer.get(row.id) ?? [];
    return {
      ...row,
      avgRating: Number(row.avgRating),
      availableSlotsCount: avail.length,
      availableSlots: avail,
      isFullyBooked: avail.length === 0,
    };
  });

  if (filters.search && filters.search.trim().length > 0) {
    const q = filters.search.trim().toLowerCase();
    enriched = enriched.filter(
      (o) =>
        o.title.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q) ||
        o.mentorName.toLowerCase().includes(q) ||
        o.category.toLowerCase().includes(q),
    );
  }

  if (filters.category && filters.category !== 'All') {
    enriched = enriched.filter((o) => o.category === filters.category);
  }

  if (filters.level && filters.level !== 'All') {
    enriched = enriched.filter((o) => o.level === filters.level);
  }

  if (filters.mentorId) {
    enriched = enriched.filter((o) => o.mentorId === filters.mentorId);
  }

  switch (filters.sort) {
    case 'cost_asc':
      enriched.sort((a, b) => a.creditCost - b.creditCost || b.avgRating - a.avgRating);
      break;
    case 'cost_desc':
      enriched.sort((a, b) => b.creditCost - a.creditCost || b.avgRating - a.avgRating);
      break;
    case 'rating_desc':
      enriched.sort((a, b) => b.avgRating - a.avgRating || b.ratingCount - a.ratingCount);
      break;
    default:
      enriched.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      break;
  }

  return enriched;
}

export async function getOfferById(offerId: string) {
  const rows = await db
    .select({
      id: offers.id,
      mentorId: offers.mentorId,
      mentorName: profiles.displayName,
      mentorRollNumber: profiles.rollNumber,
      mentorMajor: profiles.major,
      mentorBio: profiles.bio,
      mentorAvatar: profiles.avatarUrl,
      title: offers.title,
      description: offers.description,
      category: offers.category,
      level: offers.level,
      durationMinutes: offers.durationMinutes,
      creditCost: offers.creditCost,
      avgRating: offers.avgRating,
      ratingCount: offers.ratingCount,
      isActive: offers.isActive,
      createdAt: offers.createdAt,
    })
    .from(offers)
    .innerJoin(profiles, eq(offers.mentorId, profiles.id))
    .where(and(eq(offers.id, offerId), eq(offers.isActive, true)))
    .limit(1);

  if (rows.length === 0) {
    throw new AppError('Skill offer not found', 404, 'OFFER_NOT_FOUND');
  }

  const now = new Date();
  const offerSlots = await db
    .select()
    .from(slots)
    .where(and(eq(slots.offerId, offerId), gt(slots.startTime, now)))
    .orderBy(asc(slots.startTime));

  const offerRatings = await db
    .select({
      id: ratings.id,
      rating: ratings.rating,
      comment: ratings.comment,
      createdAt: ratings.createdAt,
      learnerName: profiles.displayName,
      learnerRollNumber: profiles.rollNumber,
    })
    .from(ratings)
    .innerJoin(profiles, eq(ratings.learnerId, profiles.id))
    .where(eq(ratings.offerId, offerId))
    .orderBy(desc(ratings.createdAt));

  const availableSlots = offerSlots.filter((s) => !s.isBooked);

  return {
    ...rows[0],
    avgRating: Number(rows[0].avgRating),
    slots: offerSlots,
    availableSlots,
    availableSlotsCount: availableSlots.length,
    isFullyBooked: availableSlots.length === 0,
    ratings: offerRatings,
  };
}

export async function createOffer(input: {
  mentorId: string;
  title: string;
  description: string;
  category: string;
  level: string;
  durationMinutes: 30 | 60;
  creditCost: number;
  slotStartTimes: string[];
}) {
  const mentorId = assertValidDemoMember(input.mentorId);
  const now = new Date();

  const parsedSlots = input.slotStartTimes.map((iso) => {
    const start = new Date(iso);
    if (Number.isNaN(start.getTime())) {
      throw new AppError('Invalid slot date format', 400, 'INVALID_SLOT_DATE');
    }
    if (start.getTime() <= now.getTime() + 60_000) {
      throw new AppError('All offer slots must be scheduled in the future', 400, 'PAST_SLOT');
    }
    return {
      startTime: start,
      endTime: new Date(start.getTime() + input.durationMinutes * 60_000),
    };
  });

  // Deduplicate identical start times
  const uniqueTimes = new Map<number, { startTime: Date; endTime: Date }>();
  for (const s of parsedSlots) {
    uniqueTimes.set(s.startTime.getTime(), s);
  }
  const slotList = Array.from(uniqueTimes.values());

  return await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(offers)
      .values({
        mentorId,
        title: input.title,
        description: input.description,
        category: input.category,
        level: input.level,
        durationMinutes: input.durationMinutes,
        creditCost: input.creditCost,
      })
      .returning();

    const createdSlots = await tx
      .insert(slots)
      .values(
        slotList.map((s) => ({
          offerId: created.id,
          startTime: s.startTime,
          endTime: s.endTime,
          isBooked: false,
        })),
      )
      .returning();

    return {
      ...created,
      avgRating: Number(created.avgRating),
      availableSlots: createdSlots,
      availableSlotsCount: createdSlots.length,
    };
  });
}

export async function updateOffer(
  offerId: string,
  input: {
    actorMemberId: string;
    title?: string;
    description?: string;
    category?: string;
    level?: string;
    durationMinutes?: 30 | 60;
    creditCost?: number;
  },
) {
  const actorMemberId = assertValidDemoMember(input.actorMemberId);

  return await db.transaction(async (tx) => {
    const existingRows = await tx
      .select()
      .from(offers)
      .where(and(eq(offers.id, offerId), eq(offers.isActive, true)))
      .limit(1);

    if (existingRows.length === 0) {
      throw new AppError('Offer not found', 404, 'OFFER_NOT_FOUND');
    }
    const existing = existingRows[0];

    if (existing.mentorId !== actorMemberId) {
      throw new AppError('Only the offer owner can edit this offer', 403, 'NOT_OFFER_OWNER');
    }

    const [updated] = await tx
      .update(offers)
      .set({
        title: input.title ?? existing.title,
        description: input.description ?? existing.description,
        category: input.category ?? existing.category,
        level: input.level ?? existing.level,
        durationMinutes: input.durationMinutes ?? existing.durationMinutes,
        creditCost: input.creditCost ?? existing.creditCost,
        updatedAt: new Date(),
      })
      .where(eq(offers.id, offerId))
      .returning();

    return {
      ...updated,
      avgRating: Number(updated.avgRating),
    };
  });
}

export async function deleteOffer(offerId: string, actorMemberIdInput: string) {
  const actorMemberId = assertValidDemoMember(actorMemberIdInput);

  return await db.transaction(async (tx) => {
    const existingRows = await tx
      .select()
      .from(offers)
      .where(and(eq(offers.id, offerId), eq(offers.isActive, true)))
      .limit(1);

    if (existingRows.length === 0) {
      throw new AppError('Offer not found', 404, 'OFFER_NOT_FOUND');
    }
    const existing = existingRows[0];

    if (existing.mentorId !== actorMemberId) {
      throw new AppError('Only the offer owner can delete this offer', 403, 'NOT_OFFER_OWNER');
    }

    const activeBookingCheck = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(bookings)
      .where(and(eq(bookings.offerId, offerId), eq(bookings.status, 'Booked')));

    if ((activeBookingCheck[0]?.count ?? 0) > 0) {
      throw new AppError(
        'Cannot delete an offer with active booked sessions. Complete or wait for active sessions first.',
        409,
        'OFFER_HAS_ACTIVE_BOOKINGS',
      );
    }

    const anyBookingCheck = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(bookings)
      .where(eq(bookings.offerId, offerId));

    if ((anyBookingCheck[0]?.count ?? 0) > 0) {
      // Soft-archive to preserve historical booking & ledger integrity
      await tx
        .update(offers)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(offers.id, offerId));
      return { id: offerId, archived: true };
    }

    await tx.delete(offers).where(eq(offers.id, offerId));
    return { id: offerId, deleted: true };
  });
}

export async function addSlotsToOffer(
  offerId: string,
  actorMemberIdInput: string,
  slotStartTimes: string[],
) {
  const actorMemberId = assertValidDemoMember(actorMemberIdInput);
  const now = new Date();

  return await db.transaction(async (tx) => {
    const offerRows = await tx
      .select()
      .from(offers)
      .where(and(eq(offers.id, offerId), eq(offers.isActive, true)))
      .limit(1);

    if (offerRows.length === 0) {
      throw new AppError('Offer not found', 404, 'OFFER_NOT_FOUND');
    }
    const offer = offerRows[0];

    if (offer.mentorId !== actorMemberId) {
      throw new AppError('Only the offer owner can add slots', 403, 'NOT_OFFER_OWNER');
    }

    const parsed = slotStartTimes.map((iso) => {
      const start = new Date(iso);
      if (Number.isNaN(start.getTime())) {
        throw new AppError('Invalid slot date format', 400, 'INVALID_SLOT_DATE');
      }
      if (start.getTime() <= now.getTime() + 60_000) {
        throw new AppError('Slots must be scheduled in the future', 400, 'PAST_SLOT');
      }
      return {
        offerId,
        startTime: start,
        endTime: new Date(start.getTime() + offer.durationMinutes * 60_000),
        isBooked: false,
      };
    });

    const inserted = await tx
      .insert(slots)
      .values(parsed)
      .onConflictDoNothing()
      .returning();

    if (inserted.length === 0) {
      throw new AppError('That slot time already exists for this offer', 409, 'DUPLICATE_SLOT');
    }

    return inserted;
  });
}

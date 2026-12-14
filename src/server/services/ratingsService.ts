import { eq, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { bookings, offers, ratings } from '../../db/schema.ts';
import { AppError } from '../errors.ts';
import { assertValidDemoMember } from '../validation.ts';

export async function createRating(input: {
  actorMemberId: string;
  bookingId: string;
  rating: number;
  comment: string;
}) {
  const actorMemberId = assertValidDemoMember(input.actorMemberId);

  return await db.transaction(async (tx) => {
    const [booking] = await tx
      .select()
      .from(bookings)
      .where(eq(bookings.id, input.bookingId))
      .limit(1);

    if (!booking) {
      throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
    }
    if (booking.learnerId !== actorMemberId) {
      throw new AppError('Only the learner for this session can submit a rating', 403, 'NOT_BOOKING_LEARNER');
    }
    if (booking.status !== 'Completed') {
      throw new AppError('Ratings are only allowed after a session is Completed', 400, 'BOOKING_NOT_COMPLETED');
    }

    const existing = await tx
      .select({ id: ratings.id })
      .from(ratings)
      .where(eq(ratings.bookingId, booking.id))
      .limit(1);

    if (existing.length > 0) {
      throw new AppError('This session has already been rated', 409, 'DUPLICATE_RATING');
    }

    const [inserted] = await tx
      .insert(ratings)
      .values({
        bookingId: booking.id,
        offerId: booking.offerId,
        learnerId: booking.learnerId,
        mentorId: booking.mentorId,
        rating: input.rating,
        comment: input.comment,
      })
      .returning();

    const [agg] = await tx
      .select({
        avg: sql<string>`ROUND(AVG(${ratings.rating})::numeric, 2)::text`,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(ratings)
      .where(eq(ratings.offerId, booking.offerId));

    const avgRating = agg?.avg ?? '0.00';
    const ratingCount = agg?.count ?? 0;

    await tx
      .update(offers)
      .set({
        avgRating,
        ratingCount,
        updatedAt: new Date(),
      })
      .where(eq(offers.id, booking.offerId));

    return {
      ...inserted,
      offerAvgRating: Number(avgRating),
      offerRatingCount: ratingCount,
    };
  });
}

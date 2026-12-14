import { z } from 'zod';
import { ALLOWED_CATEGORIES, ALLOWED_LEVELS } from '../db/schema.ts';
import { DEMO_MEMBER_IDS } from '../db/seed.ts';
import { AppError } from './errors.ts';

export const uuidSchema = z.string().uuid('Invalid UUID identifier');

export function assertValidDemoMember(memberId: string): string {
  const parsed = uuidSchema.safeParse(memberId);
  if (!parsed.success || !DEMO_MEMBER_IDS.has(parsed.data)) {
    throw new AppError(
      'Invalid demonstration member ID. Actions are restricted to predefined demo identities.',
      403,
      'INVALID_DEMO_MEMBER',
    );
  }
  return parsed.data;
}

export const createOfferSchema = z.object({
  mentorId: uuidSchema,
  title: z.string().trim().min(4, 'Title must be at least 4 characters').max(90, 'Title is too long'),
  description: z
    .string()
    .trim()
    .min(15, 'Description must be at least 15 characters')
    .max(500, 'Description is too long'),
  category: z.enum(ALLOWED_CATEGORIES),
  level: z.enum(ALLOWED_LEVELS),
  durationMinutes: z.union([z.literal(30), z.literal(60)]),
  creditCost: z.number().int().min(1).max(5),
  slotStartTimes: z
    .array(z.string().datetime({ offset: true }))
    .min(1, 'At least one future available slot is required')
    .max(10, 'Add up to 10 initial slots at once'),
});

export const updateOfferSchema = z.object({
  actorMemberId: uuidSchema,
  title: z.string().trim().min(4).max(90).optional(),
  description: z.string().trim().min(15).max(500).optional(),
  category: z.enum(ALLOWED_CATEGORIES).optional(),
  level: z.enum(ALLOWED_LEVELS).optional(),
  durationMinutes: z.union([z.literal(30), z.literal(60)]).optional(),
  creditCost: z.number().int().min(1).max(5).optional(),
});

export const deleteOfferSchema = z.object({
  actorMemberId: uuidSchema,
});

export const addSlotsSchema = z.object({
  actorMemberId: uuidSchema,
  slotStartTimes: z
    .array(z.string().datetime({ offset: true }))
    .min(1, 'Provide at least one future slot time')
    .max(10),
});

export const createBookingSchema = z.object({
  learnerId: uuidSchema,
  offerId: uuidSchema,
  slotId: uuidSchema,
});

export const actorActionSchema = z.object({
  actorMemberId: uuidSchema,
});

export const createRatingSchema = z.object({
  actorMemberId: uuidSchema,
  bookingId: uuidSchema,
  rating: z.number().int().min(1, 'Rating must be between 1 and 5').max(5, 'Rating must be between 1 and 5'),
  comment: z.string().trim().max(300, 'Review comment max 300 characters').optional().default(''),
});

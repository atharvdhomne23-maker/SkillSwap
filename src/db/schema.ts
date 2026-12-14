import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const ALLOWED_CATEGORIES = [
  'Programming',
  'Design',
  'Data & AI',
  'Academics',
  'Languages',
  'Career & Prep',
] as const;

export const ALLOWED_LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
export const ALLOWED_BOOKING_STATUSES = ['Booked', 'Completed', 'Cancelled'] as const;
export const ALLOWED_TX_TYPES = ['INITIAL', 'BOOKING', 'REFUND', 'EARNING'] as const;

export const profiles = pgTable(
  'profiles',
  {
    id: uuid('id').primaryKey(),
    displayName: text('display_name').notNull(),
    rollNumber: text('roll_number').notNull().unique(),
    major: text('major').notNull(),
    year: text('year').notNull(),
    bio: text('bio').notNull(),
    avatarUrl: text('avatar_url').notNull(),
    skillsHighlight: text('skills_highlight').notNull(),
    isDemoMember: boolean('is_demo_member').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_profiles_demo').on(table.isDemoMember),
  ],
);

export const wallets = pgTable(
  'wallets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    memberId: uuid('member_id')
      .notNull()
      .unique()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    availableCredits: integer('available_credits').notNull().default(10),
    escrowCredits: integer('escrow_credits').notNull().default(0),
    totalEarned: integer('total_earned').notNull().default(0),
    totalSpent: integer('total_spent').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('chk_wallets_available_non_negative', sql`${table.availableCredits} >= 0`),
    check('chk_wallets_escrow_non_negative', sql`${table.escrowCredits} >= 0`),
    check('chk_wallets_earned_non_negative', sql`${table.totalEarned} >= 0`),
    check('chk_wallets_spent_non_negative', sql`${table.totalSpent} >= 0`),
  ],
);

export const offers = pgTable(
  'offers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    mentorId: uuid('mentor_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull(),
    category: text('category').notNull(),
    level: text('level').notNull(),
    durationMinutes: integer('duration_minutes').notNull(),
    creditCost: integer('credit_cost').notNull(),
    avgRating: numeric('avg_rating', { precision: 3, scale: 2 }).notNull().default('0.00'),
    ratingCount: integer('rating_count').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('chk_offers_duration', sql`${table.durationMinutes} IN (30, 60)`),
    check('chk_offers_credit_cost', sql`${table.creditCost} >= 1 AND ${table.creditCost} <= 5`),
    check(
      'chk_offers_category',
      sql`${table.category} IN ('Programming', 'Design', 'Data & AI', 'Academics', 'Languages', 'Career & Prep')`,
    ),
    check('chk_offers_level', sql`${table.level} IN ('Beginner', 'Intermediate', 'Advanced')`),
    check('chk_offers_rating_count', sql`${table.ratingCount} >= 0`),
    index('idx_offers_mentor').on(table.mentorId),
    index('idx_offers_category_level').on(table.category, table.level),
  ],
);

export const slots = pgTable(
  'slots',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'cascade' }),
    startTime: timestamp('start_time', { withTimezone: true }).notNull(),
    endTime: timestamp('end_time', { withTimezone: true }).notNull(),
    isBooked: boolean('is_booked').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('chk_slots_time_order', sql`${table.endTime} > ${table.startTime}`),
    uniqueIndex('uq_slots_offer_start').on(table.offerId, table.startTime),
    index('idx_slots_offer_available').on(table.offerId, table.isBooked, table.startTime),
  ],
);

export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookingCode: text('booking_code').notNull().unique(),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'restrict' }),
    slotId: uuid('slot_id')
      .notNull()
      .references(() => slots.id, { onDelete: 'restrict' }),
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    mentorId: uuid('mentor_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    creditAmount: integer('credit_amount').notNull(),
    status: text('status').notNull().default('Booked'),
    refundAmount: integer('refund_amount').notNull().default(0),
    retainedAmount: integer('retained_amount').notNull().default(0),
    bookedAt: timestamp('booked_at', { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  },
  (table) => [
    check('chk_bookings_no_self', sql`${table.learnerId} <> ${table.mentorId}`),
    check('chk_bookings_credit_amount', sql`${table.creditAmount} >= 1 AND ${table.creditAmount} <= 5`),
    check('chk_bookings_status', sql`${table.status} IN ('Booked', 'Completed', 'Cancelled')`),
    check('chk_bookings_refund', sql`${table.refundAmount} >= 0`),
    check('chk_bookings_retained', sql`${table.retainedAmount} >= 0`),
    uniqueIndex('uq_bookings_active_slot')
      .on(table.slotId)
      .where(sql`${table.status} = 'Booked'`),
    index('idx_bookings_learner').on(table.learnerId, table.status),
    index('idx_bookings_mentor').on(table.mentorId, table.status),
  ],
);

export const transactions = pgTable(
  'transactions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    bookingId: uuid('booking_id').references(() => bookings.id, { onDelete: 'set null' }),
    txType: text('tx_type').notNull(),
    amount: integer('amount').notNull(),
    escrowDelta: integer('escrow_delta').notNull().default(0),
    balanceAfter: integer('balance_after').notNull(),
    description: text('description').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('chk_tx_type', sql`${table.txType} IN ('INITIAL', 'BOOKING', 'REFUND', 'EARNING')`),
    check('chk_tx_balance_after', sql`${table.balanceAfter} >= 0`),
    index('idx_tx_member_created').on(table.memberId, table.createdAt),
    index('idx_tx_booking').on(table.bookingId),
  ],
);

export const ratings = pgTable(
  'ratings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookingId: uuid('booking_id')
      .notNull()
      .unique()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'cascade' }),
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    mentorId: uuid('mentor_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    comment: text('comment').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('chk_ratings_range', sql`${table.rating} >= 1 AND ${table.rating} <= 5`),
    index('idx_ratings_offer').on(table.offerId),
  ],
);

// Relations
export const profilesRelations = relations(profiles, ({ one, many }) => ({
  wallet: one(wallets, { fields: [profiles.id], references: [wallets.memberId] }),
  offers: many(offers),
  learnerBookings: many(bookings, { relationName: 'learner' }),
  mentorBookings: many(bookings, { relationName: 'mentor' }),
  transactions: many(transactions),
}));

export const offersRelations = relations(offers, ({ one, many }) => ({
  mentor: one(profiles, { fields: [offers.mentorId], references: [profiles.id] }),
  slots: many(slots),
  bookings: many(bookings),
  ratings: many(ratings),
}));

export const slotsRelations = relations(slots, ({ one }) => ({
  offer: one(offers, { fields: [slots.offerId], references: [offers.id] }),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  offer: one(offers, { fields: [bookings.offerId], references: [offers.id] }),
  slot: one(slots, { fields: [bookings.slotId], references: [slots.id] }),
  learner: one(profiles, {
    fields: [bookings.learnerId],
    references: [profiles.id],
    relationName: 'learner',
  }),
  mentor: one(profiles, {
    fields: [bookings.mentorId],
    references: [profiles.id],
    relationName: 'mentor',
  }),
  rating: one(ratings, { fields: [bookings.id], references: [ratings.bookingId] }),
}));

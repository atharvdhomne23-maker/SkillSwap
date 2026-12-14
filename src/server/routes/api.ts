import { Router, type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { ensureSeeded } from '../../db/seed.ts';
import { AppError } from '../errors.ts';
import {
  cancelBooking,
  completeBooking,
  createBooking,
  getBookingById,
  listBookings,
} from '../services/bookingsService.ts';
import {
  addSlotsToOffer,
  createOffer,
  deleteOffer,
  getOfferById,
  listOffers,
  updateOffer,
} from '../services/offersService.ts';
import { createRating } from '../services/ratingsService.ts';
import {
  getMembersWithWallets,
  getTransactionsForMember,
  getWalletForMember,
} from '../services/walletService.ts';
import {
  actorActionSchema,
  addSlotsSchema,
  createBookingSchema,
  createOfferSchema,
  createRatingSchema,
  deleteOfferSchema,
  updateOfferSchema,
  uuidSchema,
} from '../validation.ts';

export const apiRouter = Router();

let seedPromise: Promise<void> | null = null;
async function ensureSeededOnce(_req: Request, _res: Response, next: NextFunction) {
  try {
    if (!seedPromise) {
      seedPromise = ensureSeeded().catch((err) => {
        seedPromise = null;
        throw err;
      });
    }
    await seedPromise;
    next();
  } catch (error) {
    next(error);
  }
}

const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 90,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many write requests from this client. Please wait a moment and try again.',
  },
});

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

function parseUuidParam(value: unknown, label = 'ID'): string {
  const parsed = uuidSchema.safeParse(value);
  if (!parsed.success) {
    throw new AppError(`Invalid ${label} format`, 400, 'INVALID_UUID');
  }
  return parsed.data;
}

apiRouter.use(ensureSeededOnce);

// Apply rate limiter to all write operations
apiRouter.use((req, res, next) => {
  if (req.method === 'POST' || req.method === 'PUT' || req.method === 'DELETE') {
    return writeLimiter(req, res, next);
  }
  next();
});

// Demo Members
apiRouter.get(
  '/members',
  asyncHandler(async (_req, res) => {
    const members = await getMembersWithWallets();
    res.json({
      success: true,
      message: 'Demo members loaded',
      data: members,
    });
  }),
);

// Offers
apiRouter.get(
  '/offers',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const level = typeof req.query.level === 'string' ? req.query.level : undefined;
    const mentorId = typeof req.query.mentorId === 'string' ? parseUuidParam(req.query.mentorId, 'mentorId') : undefined;
    const sortParam = typeof req.query.sort === 'string' ? req.query.sort : undefined;
    const sort =
      sortParam === 'cost_asc' ||
      sortParam === 'cost_desc' ||
      sortParam === 'rating_desc' ||
      sortParam === 'newest'
        ? sortParam
        : 'newest';

    const offersList = await listOffers({ search, category, level, mentorId, sort });
    res.json({
      success: true,
      message: 'Marketplace offers loaded',
      data: offersList,
    });
  }),
);

apiRouter.get(
  '/offers/:id',
  asyncHandler(async (req, res) => {
    const offerId = parseUuidParam(req.params.id, 'offer ID');
    const offer = await getOfferById(offerId);
    res.json({
      success: true,
      message: 'Offer details loaded',
      data: offer,
    });
  }),
);

apiRouter.post(
  '/offers',
  asyncHandler(async (req, res) => {
    const parsed = createOfferSchema.parse(req.body);
    const created = await createOffer(parsed);
    res.status(201).json({
      success: true,
      message: 'Skill offer created successfully',
      data: created,
    });
  }),
);

apiRouter.put(
  '/offers/:id',
  asyncHandler(async (req, res) => {
    const offerId = parseUuidParam(req.params.id, 'offer ID');
    const parsed = updateOfferSchema.parse(req.body);
    const updated = await updateOffer(offerId, parsed);
    res.json({
      success: true,
      message: 'Skill offer updated successfully',
      data: updated,
    });
  }),
);

apiRouter.delete(
  '/offers/:id',
  asyncHandler(async (req, res) => {
    const offerId = parseUuidParam(req.params.id, 'offer ID');
    const actorBody = req.body?.actorMemberId ?? req.query.actorMemberId;
    const parsed = deleteOfferSchema.parse({ actorMemberId: actorBody });
    const result = await deleteOffer(offerId, parsed.actorMemberId);
    res.json({
      success: true,
      message: 'Skill offer removed',
      data: result,
    });
  }),
);

apiRouter.post(
  '/offers/:id/slots',
  asyncHandler(async (req, res) => {
    const offerId = parseUuidParam(req.params.id, 'offer ID');
    const parsed = addSlotsSchema.parse(req.body);
    const createdSlots = await addSlotsToOffer(offerId, parsed.actorMemberId, parsed.slotStartTimes);
    res.status(201).json({
      success: true,
      message: `Added ${createdSlots.length} available slot${createdSlots.length === 1 ? '' : 's'}`,
      data: createdSlots,
    });
  }),
);

// Bookings
apiRouter.post(
  '/bookings',
  asyncHandler(async (req, res) => {
    const parsed = createBookingSchema.parse(req.body);
    const booking = await createBooking(parsed);
    res.status(201).json({
      success: true,
      message: 'Booking confirmed',
      data: booking,
    });
  }),
);

apiRouter.get(
  '/bookings',
  asyncHandler(async (req, res) => {
    const memberId =
      typeof req.query.memberId === 'string' && req.query.memberId.length > 0
        ? parseUuidParam(req.query.memberId, 'memberId')
        : undefined;
    const roleParam = typeof req.query.role === 'string' ? req.query.role : 'all';
    const role = roleParam === 'learner' || roleParam === 'mentor' ? roleParam : 'all';
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;

    const list = await listBookings({ memberId, role, status });
    res.json({
      success: true,
      message: 'Bookings loaded',
      data: list,
    });
  }),
);

apiRouter.get(
  '/bookings/:id',
  asyncHandler(async (req, res) => {
    const bookingId = parseUuidParam(req.params.id, 'booking ID');
    const booking = await getBookingById(bookingId);
    res.json({
      success: true,
      message: 'Booking loaded',
      data: booking,
    });
  }),
);

apiRouter.post(
  '/bookings/:id/cancel',
  asyncHandler(async (req, res) => {
    const bookingId = parseUuidParam(req.params.id, 'booking ID');
    const parsed = actorActionSchema.parse(req.body);
    const cancelled = await cancelBooking(bookingId, parsed.actorMemberId);
    res.json({
      success: true,
      message: `Booking cancelled (${cancelled.refundPolicyApplied}, ${cancelled.refundAmount} credits refunded)`,
      data: cancelled,
    });
  }),
);

apiRouter.post(
  '/bookings/:id/complete',
  asyncHandler(async (req, res) => {
    const bookingId = parseUuidParam(req.params.id, 'booking ID');
    const parsed = actorActionSchema.parse(req.body);
    const completed = await completeBooking(bookingId, parsed.actorMemberId);
    res.json({
      success: true,
      message: 'Session marked Completed and mentor credits released',
      data: completed,
    });
  }),
);

// Wallet & Ledger
apiRouter.get(
  '/wallet/:memberId',
  asyncHandler(async (req, res) => {
    const memberId = parseUuidParam(req.params.memberId, 'member ID');
    const wallet = await getWalletForMember(memberId);
    res.json({
      success: true,
      message: 'Wallet loaded',
      data: wallet,
    });
  }),
);

apiRouter.get(
  '/wallet/:memberId/transactions',
  asyncHandler(async (req, res) => {
    const memberId = parseUuidParam(req.params.memberId, 'member ID');
    const txRows = await getTransactionsForMember(memberId);
    res.json({
      success: true,
      message: 'Wallet transactions loaded',
      data: txRows,
    });
  }),
);

// Ratings
apiRouter.post(
  '/ratings',
  asyncHandler(async (req, res) => {
    const parsed = createRatingSchema.parse(req.body);
    const created = await createRating(parsed);
    res.status(201).json({
      success: true,
      message: 'Thank you for rating this session',
      data: created,
    });
  }),
);

import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { bookings, offers, profiles, transactions, wallets } from '../../db/schema.ts';
import { AppError } from '../errors.ts';
import { assertValidDemoMember } from '../validation.ts';

export async function getMembersWithWallets() {
  const rows = await db
    .select({
      id: profiles.id,
      displayName: profiles.displayName,
      rollNumber: profiles.rollNumber,
      major: profiles.major,
      year: profiles.year,
      bio: profiles.bio,
      avatarUrl: profiles.avatarUrl,
      skillsHighlight: profiles.skillsHighlight,
      availableCredits: wallets.availableCredits,
      escrowCredits: wallets.escrowCredits,
      totalEarned: wallets.totalEarned,
      totalSpent: wallets.totalSpent,
    })
    .from(profiles)
    .innerJoin(wallets, eq(wallets.memberId, profiles.id))
    .where(eq(profiles.isDemoMember, true));

  return rows;
}

export async function getWalletForMember(memberIdInput: string) {
  const memberId = assertValidDemoMember(memberIdInput);

  const [wallet] = await db
    .select()
    .from(wallets)
    .where(eq(wallets.memberId, memberId))
    .limit(1);

  if (!wallet) {
    throw new AppError('Wallet not found', 404, 'WALLET_NOT_FOUND');
  }

  const [ledgerAgg] = await db
    .select({
      ledgerSum: sql<number>`COALESCE(SUM(${transactions.amount}), 0)::int`,
      txCount: sql<number>`COUNT(*)::int`,
    })
    .from(transactions)
    .where(eq(transactions.memberId, memberId));

  const [escrowAgg] = await db
    .select({
      activeEscrow: sql<number>`COALESCE(SUM(${bookings.creditAmount}), 0)::int`,
    })
    .from(bookings)
    .where(and(eq(bookings.learnerId, memberId), eq(bookings.status, 'Booked')));

  const ledgerSum = ledgerAgg?.ledgerSum ?? 0;
  const activeEscrow = escrowAgg?.activeEscrow ?? 0;

  return {
    ...wallet,
    reconciliation: {
      ledgerSum,
      activeEscrow,
      txCount: ledgerAgg?.txCount ?? 0,
      isReconciled: wallet.availableCredits === ledgerSum && wallet.escrowCredits === activeEscrow,
    },
  };
}

export async function getTransactionsForMember(memberIdInput: string) {
  const memberId = assertValidDemoMember(memberIdInput);

  const rows = await db
    .select({
      id: transactions.id,
      memberId: transactions.memberId,
      bookingId: transactions.bookingId,
      bookingCode: bookings.bookingCode,
      offerTitle: offers.title,
      txType: transactions.txType,
      amount: transactions.amount,
      escrowDelta: transactions.escrowDelta,
      balanceAfter: transactions.balanceAfter,
      description: transactions.description,
      createdAt: transactions.createdAt,
    })
    .from(transactions)
    .leftJoin(bookings, eq(transactions.bookingId, bookings.id))
    .leftJoin(offers, eq(bookings.offerId, offers.id))
    .where(eq(transactions.memberId, memberId))
    .orderBy(desc(transactions.createdAt));

  return rows;
}

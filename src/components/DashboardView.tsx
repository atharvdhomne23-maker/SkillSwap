import {
  ArrowRight,
  BookOpen,
  Calendar,
  CalendarCheck,
  Coins,
  Compass,
  GraduationCap,
  Wallet,
} from 'lucide-react';
import type {
  AppModule,
  BookingRecord,
  DemoMember,
  SkillOffer,
  WalletDetails,
  WalletTransaction,
} from '../types/skillswap.ts';

interface DashboardViewProps {
  activeMember: DemoMember;
  wallet: WalletDetails | null;
  bookings: BookingRecord[];
  offers: SkillOffer[];
  transactions: WalletTransaction[];
  onNavigate: (module: AppModule, offerId?: string) => void;
}

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function DashboardView({
  activeMember,
  wallet,
  bookings,
  offers,
  transactions,
  onNavigate,
}: DashboardViewProps) {
  const myOffers = offers.filter((o) => o.mentorId === activeMember.id);
  const myActiveLearnerBookings = bookings.filter(
    (b) => b.learnerId === activeMember.id && b.status === 'Booked',
  );
  const upcomingSessions = bookings
    .filter((b) => b.status === 'Booked')
    .sort((a, b) => new Date(a.slotStartTime).getTime() - new Date(b.slotStartTime).getTime());

  const skillsBeingLearned = Array.from(
    new Set(
      bookings
        .filter((b) => b.learnerId === activeMember.id && b.status !== 'Cancelled')
        .map((b) => b.offerTitle),
    ),
  );

  // Build real credit flow bars from the member's recent ledger entries
  const recentActivity = transactions.slice(0, 7).reverse();
  const maxAbs = Math.max(5, ...recentActivity.map((t) => Math.abs(t.amount)));

  return (
    <div className="space-y-6">
      {/* Top Hero Row (CampusHub-inspired Welcome Banner + Upcoming Schedule Panel) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 text-white lg:col-span-8 min-h-[260px] flex flex-col justify-between">
          <img
            src="/src/assets/images/banner_dashboard_campus_1797240139004.jpg"
            alt="Student study desk workspace"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-900/80 to-slate-900/35" />

          <div className="relative z-10 p-6 sm:p-8 flex flex-col justify-between h-full">
            <div>
              <p className="text-xs font-medium text-indigo-300">
                {activeMember.major} <span aria-hidden="true">·</span>{' '}
                <span className="font-mono">{activeMember.rollNumber}</span>
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl max-w-lg">
                Welcome back, {activeMember.displayName}
              </h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-200">
                You have{' '}
                <span className="font-semibold text-white tabular-nums">
                  {wallet?.availableCredits ?? activeMember.availableCredits} available credits
                </span>{' '}
                and{' '}
                <span className="font-semibold text-white tabular-nums">
                  {upcomingSessions.length} active session{upcomingSessions.length === 1 ? '' : 's'}
                </span>{' '}
                scheduled across campus.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-indigo-50 whitespace-nowrap shrink-0"
              >
                Explore Marketplace
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('mentor')}
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-slate-900/60 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800/80 whitespace-nowrap shrink-0"
              >
                Open Mentor Desk
              </button>
            </div>
          </div>
        </div>

        {/* Upcoming Sessions Schedule Card */}
        <div className="rounded-2xl border border-slate-200 bg-slate-950 p-5 text-white lg:col-span-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h2 className="font-display text-sm font-semibold text-white">
                  Upcoming Schedule
                </h2>
                <p className="text-xs text-slate-400">Active learning & mentoring</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('sessions')}
                className="text-xs font-medium text-indigo-400 hover:text-indigo-300 whitespace-nowrap"
              >
                View all
              </button>
            </div>

            {upcomingSessions.length === 0 ? (
              <div className="py-8 text-center">
                <Calendar className="mx-auto h-6 w-6 text-slate-500" />
                <p className="mt-2 text-sm text-slate-300">No upcoming sessions yet</p>
                <button
                  type="button"
                  onClick={() => onNavigate('booking')}
                  className="mt-3 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
                >
                  Book a session now
                </button>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {upcomingSessions.slice(0, 3).map((session) => {
                  const isMentor = session.mentorId === activeMember.id;
                  return (
                    <div
                      key={session.id}
                      className="rounded-xl border border-slate-800 bg-slate-900/90 p-3"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 tabular-nums">
                        <span className="font-mono text-indigo-300">{session.bookingCode}</span>
                        <span>{formatShortDate(session.slotStartTime)}</span>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-white">
                        {session.offerTitle}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {isMentor
                          ? `Mentoring ${session.learnerName}`
                          : `Learning from ${session.mentorName}`}{' '}
                        <span aria-hidden="true">·</span>{' '}
                        <span className="tabular-nums">{session.creditAmount} cr</span>
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 tabular-nums">
            <span>Active learner quota</span>
            <span className="font-mono font-semibold text-white">
              {myActiveLearnerBookings.length} / 3 used
            </span>
          </div>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('wallet')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-indigo-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Available Credits</span>
            <Wallet className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-950 tabular-nums">
            {wallet?.availableCredits ?? activeMember.availableCredits}
          </p>
          <p className="mt-1 text-xs text-slate-500">Ready to spend on bookings</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('wallet')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-indigo-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pending Escrow</span>
            <Coins className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-950 tabular-nums">
            {wallet?.escrowCredits ?? activeMember.escrowCredits}
          </p>
          <p className="mt-1 text-xs text-slate-500">Held for booked sessions</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('sessions')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-indigo-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Active Learner Bookings</span>
            <CalendarCheck className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-950 tabular-nums">
            {myActiveLearnerBookings.length} / 3
          </p>
          <p className="mt-1 text-xs text-slate-500">Concurrent booking cap</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('mentor')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-indigo-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Earned Credits</span>
            <GraduationCap className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            +{wallet?.totalEarned ?? activeMember.totalEarned}
          </p>
          <p className="mt-1 text-xs text-slate-500">Credited from completed sessions</p>
        </button>
      </div>

      {/* Lower Two-Column Layout: Credit Flow Rhythm + Teaching & Learning Summary + Module Launchpad */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Ledger Movement Rhythm + Module Quick Navigation */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-950">
                  Credit Ledger Activity
                </h2>
                <p className="text-xs text-slate-500">
                  Recent credit movements recorded for {activeMember.displayName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('wallet')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
              >
                Open Credit Wallet
              </button>
            </div>

            {recentActivity.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No ledger activity recorded yet.
              </p>
            ) : (
              <div className="mt-6 grid grid-cols-7 gap-3 items-end h-40 pt-4 border-b border-slate-100 pb-3">
                {recentActivity.map((tx) => {
                  const pct = Math.max(18, Math.round((Math.abs(tx.amount) / maxAbs) * 100));
                  const isPositive = tx.amount >= 0;
                  return (
                    <div key={tx.id} className="flex flex-col items-center justify-end h-full gap-1.5">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          isPositive ? 'text-emerald-700' : 'text-slate-700'
                        }`}
                      >
                        {isPositive ? `+${tx.amount}` : tx.amount}
                      </span>
                      <div className="w-full max-w-[36px] flex items-end justify-center h-24">
                        <div
                          className={`w-full rounded-t-md transition-all ${
                            tx.txType === 'EARNING'
                              ? 'bg-emerald-500'
                              : tx.txType === 'REFUND'
                                ? 'bg-indigo-500'
                                : tx.txType === 'INITIAL'
                                  ? 'bg-slate-400'
                                  : 'bg-slate-800'
                          }`}
                          style={{ height: `${pct}%` }}
                          title={tx.description}
                        />
                      </div>
                      <span className="text-[10px] font-medium text-slate-500 truncate max-w-full">
                        {tx.txType}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Navigation to All 5 Mandatory Modules */}
          <div className="mt-6">
            <h3 className="text-xs font-semibold text-slate-500 mb-3">Quick Module Navigation</h3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {[
                { id: 'marketplace' as AppModule, label: 'Marketplace', icon: Compass },
                { id: 'wallet' as AppModule, label: 'Credit Wallet', icon: Wallet },
                { id: 'booking' as AppModule, label: 'Book Session', icon: Calendar },
                { id: 'sessions' as AppModule, label: 'My Sessions', icon: CalendarCheck },
                { id: 'mentor' as AppModule, label: 'Mentor Desk', icon: GraduationCap },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className="flex flex-col items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
                  >
                    <Icon className="h-4 w-4 text-indigo-600" />
                    <span className="text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Skills Taught & Skills Learned */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 space-y-6">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-950">
                Skills You Teach ({myOffers.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('mentor')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Manage offers
              </button>
            </div>

            {myOffers.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                You have no active offers. Publish one from Mentor Desk to earn credits.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {myOffers.map((offer) => (
                  <li key={offer.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{offer.title}</p>
                      <p className="text-xs text-slate-500">
                        {offer.category} <span aria-hidden="true">·</span> {offer.durationMinutes} min{' '}
                        <span aria-hidden="true">·</span>{' '}
                        {offer.isFullyBooked ? 'Fully Booked' : `${offer.availableSlotsCount} slots`}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums shrink-0">
                      {offer.creditCost} cr
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-950">
                Skills Being Learned ({skillsBeingLearned.length})
              </h2>
              <BookOpen className="h-4 w-4 text-slate-400" />
            </div>

            {skillsBeingLearned.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">
                No active or completed learning sessions yet. Browse the Marketplace to book one.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {skillsBeingLearned.map((skill) => (
                  <li
                    key={skill}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 border border-slate-200/70"
                  >
                    <span className="truncate">{skill}</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('sessions')}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 shrink-0 ml-2"
                    >
                      Details
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

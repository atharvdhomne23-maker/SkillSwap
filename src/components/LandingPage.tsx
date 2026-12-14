import { ArrowRight, Clock, ShieldCheck, Star, Users } from 'lucide-react';
import type { AppModule, DemoMember, SkillOffer } from '../types/skillswap.ts';
import { MemberAvatar } from './MemberAvatar.tsx';

interface LandingPageProps {
  members: DemoMember[];
  activeMember: DemoMember | null;
  featuredOffers: SkillOffer[];
  onSelectMember: (memberId: string) => void;
  onNavigate: (module: AppModule, offerId?: string) => void;
}

export function LandingPage({
  members,
  activeMember,
  featuredOffers,
  onSelectMember,
  onNavigate,
}: LandingPageProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
          >
            SkillSwap
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#how-it-works"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#time-credits"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Time Credits
            </a>
            <a
              href="#featured-skills"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Featured Skills
            </a>
            <a
              href="#demo-members"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Demo Members
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              Explore Marketplace
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split Section */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-10 px-6 py-14 lg:grid-cols-12 lg:py-20">
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <p className="text-sm font-medium text-slate-600">
                  Student-to-Student Skill Exchange <span aria-hidden="true">·</span>{' '}
                  <span className="font-mono font-semibold text-indigo-700">
                    Roll No: 24CS101
                  </span>
                </p>

                <h1
                  className="mt-4 font-display text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl leading-[1.12]"
                  style={{ textWrap: 'balance' }}
                >
                  Exchange skills with peers. Pay with time, not money.
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                  Teach a 30- or 60-minute session on a topic you know, earn time credits into your
                  wallet, and spend those credits to book 1-on-1 mentoring with fellow students.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('marketplace')}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
                  >
                    Explore Marketplace
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('dashboard')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Open Student Dashboard
                  </button>
                </div>
              </div>

              {/* Landing Page Demo Member Switcher */}
              <div
                id="demo-members"
                className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Demo Member Switcher
                    </p>
                    <p className="text-xs text-slate-600">
                      No login or signup required — switch active student identity before entering.
                    </p>
                  </div>
                  {activeMember && (
                    <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                      Active: {activeMember.displayName} ({activeMember.availableCredits} cr)
                    </span>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {members.map((member) => {
                    const isSelected = activeMember?.id === member.id;
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => onSelectMember(member.id)}
                        className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                        }`}
                      >
                        <MemberAvatar
                          name={member.displayName}
                          avatarUrl={member.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold">
                            {member.displayName}
                          </div>
                          <div className="truncate text-[11px] text-slate-500 font-mono tabular-nums">
                            {member.rollNumber} · {member.availableCredits} cr
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col">
              <div className="relative flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/hero_skillswap_collab_1797240138503.jpg"
                  alt="University students collaborating during a peer mentoring session"
                  referrerPolicy="no-referrer"
                  className="h-full w-full min-h-[320px] object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-6 text-white">
                  <div className="grid grid-cols-3 gap-4 border-t border-white/20 pt-4">
                    <div>
                      <p className="text-xs text-slate-300">Starting Grant</p>
                      <p className="mt-0.5 font-display text-lg font-bold tabular-nums">
                        10 Credits
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-300">Live Catalog</p>
                      <p className="mt-0.5 font-display text-lg font-bold tabular-nums">
                        {featuredOffers.length}+ Offers
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-300">Session Lengths</p>
                      <p className="mt-0.5 font-display text-lg font-bold tabular-nums">
                        30 / 60 min
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Time Credits & Escrow Economy */}
        <section id="time-credits" className="mx-auto max-w-7xl px-6 py-16">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-indigo-600">Time-Credit Economy</p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Fair, escrow-backed credit accounting on every session
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every student starts with 10 time credits. Credits move through an audited PostgreSQL
              ledger so no credit is ever created or lost silently.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <Clock className="h-5 w-5 text-indigo-600" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-950">
                1 to 5 Credits per Session
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Mentors set session lengths of 30 or 60 minutes and price them between 1 and 5 time
                credits depending on depth and preparation.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-950">
                Escrow Held Until Completion
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                When you book a future slot, credits are reserved in escrow. The mentor earns them
                only after the session start time passes and is marked Completed.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <Users className="h-5 w-5 text-indigo-600" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-950">
                Transparent Refund Windows
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Cancel at least 2 hours before start for a 100% credit refund. Cancelling within 2
                hours returns 50% (rounded down) and releases the slot automatically.
              </p>
            </div>
          </div>
        </section>

        {/* How SkillSwap Works */}
        <section id="how-it-works" className="border-y border-slate-200 bg-white py-16">
          <div className="mx-auto max-w-7xl px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-indigo-600">How SkillSwap Works</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Four steps from discovery to verified credit earnings
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: '01. Choose Demo Student',
                  body: 'Pick one of the five predefined campus members in the switcher to inspect their wallet, offers, and sessions.',
                },
                {
                  step: '02. Book a Future Slot',
                  body: 'Filter the marketplace by category, level, or cost and reserve an open future slot with atomic lock protection.',
                },
                {
                  step: '03. Meet & Complete',
                  body: 'Once the scheduled start time passes, the mentor marks the session Completed in Mentor Desk to release escrow.',
                },
                {
                  step: '04. Rate & Re-Invest',
                  body: 'Learners submit a 1–5 star review after completion, updating marketplace ratings while mentors spend earned credits.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-6"
                >
                  <h3 className="font-display text-base font-bold text-slate-950">{item.step}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Skill Offers */}
        <section id="featured-skills" className="mx-auto max-w-7xl px-6 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-indigo-600">Featured Skill Offers</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Live mentoring sessions ready to book
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all marketplace offers
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {featuredOffers.slice(0, 4).map((offer) => (
              <div
                key={offer.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {offer.category} <span aria-hidden="true">·</span> {offer.level}{' '}
                    <span aria-hidden="true">·</span> {offer.durationMinutes} min
                  </p>
                  <h3 className="mt-2 font-display text-base font-bold text-slate-950 leading-snug">
                    {offer.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">{offer.description}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <MemberAvatar
                        name={offer.mentorName}
                        avatarUrl={offer.mentorAvatar}
                        size="sm"
                      />
                      <span className="truncate text-xs font-medium text-slate-700">
                        {offer.mentorName}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums shrink-0">
                      {offer.creditCost} cr
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs text-slate-500 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                      {offer.ratingCount > 0 ? `${offer.avgRating.toFixed(1)} (${offer.ratingCount})` : 'New'}
                    </span>
                    <span>
                      {offer.isFullyBooked ? 'Fully Booked' : `${offer.availableSlotsCount} slots open`}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={offer.isFullyBooked || offer.mentorId === activeMember?.id}
                    onClick={() => onNavigate('booking', offer.id)}
                    className="mt-4 w-full rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    {offer.mentorId === activeMember?.id
                      ? 'Your Own Offer'
                      : offer.isFullyBooked
                        ? 'Fully Booked'
                        : 'Book Session'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-slate-600">
            <span className="font-display font-semibold text-slate-900">SkillSwap</span>{' '}
            <span aria-hidden="true">·</span> Student-to-Student Skill Exchange{' '}
            <span aria-hidden="true">·</span>{' '}
            <span className="font-mono font-medium text-slate-800">Roll No: 24CS101</span>
          </div>
          <p className="text-xs text-slate-500">
            Public demonstration environment with predefined demo identities (not production user authentication).
          </p>
        </div>
      </footer>
    </div>
  );
}

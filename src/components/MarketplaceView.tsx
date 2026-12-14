import { ArrowUpDown, Clock, Search, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { DemoMember, SkillOffer } from '../types/skillswap.ts';
import { MemberAvatar } from './MemberAvatar.tsx';

interface MarketplaceViewProps {
  offers: SkillOffer[];
  activeMember: DemoMember;
  initialSearch?: string;
  loading: boolean;
  onBookOffer: (offerId: string) => void;
}

const CATEGORIES = [
  'All',
  'Programming',
  'Design',
  'Data & AI',
  'Academics',
  'Languages',
  'Career & Prep',
];

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export function MarketplaceView({
  offers,
  activeMember,
  initialSearch = '',
  loading,
  onBookOffer,
}: MarketplaceViewProps) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [sort, setSort] = useState<'newest' | 'cost_asc' | 'cost_desc' | 'rating_desc'>('newest');

  const filteredOffers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = offers.filter((offer) => {
      if (category !== 'All' && offer.category !== category) return false;
      if (level !== 'All' && offer.level !== level) return false;
      if (q) {
        const matches =
          offer.title.toLowerCase().includes(q) ||
          offer.description.toLowerCase().includes(q) ||
          offer.mentorName.toLowerCase().includes(q) ||
          offer.category.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (sort) {
      case 'cost_asc':
        sorted.sort((a, b) => a.creditCost - b.creditCost || b.avgRating - a.avgRating);
        break;
      case 'cost_desc':
        sorted.sort((a, b) => b.creditCost - a.creditCost || b.avgRating - a.avgRating);
        break;
      case 'rating_desc':
        sorted.sort((a, b) => b.avgRating - a.avgRating || b.ratingCount - a.ratingCount);
        break;
      default:
        sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
    }
    return sorted;
  }, [offers, search, category, level, sort]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            Skill Marketplace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse peer-taught sessions across campus and book open time slots using credits.
          </p>
        </div>
        <p className="font-mono text-xs text-slate-500 tabular-nums">
          Showing {filteredOffers.length} of {offers.length} offers
        </p>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by skill title, topic, or mentor name..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by skill level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl === 'All' ? 'All Skill Levels' : `${lvl} Level`}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <ArrowUpDown className="h-4 w-4 text-slate-400 shrink-0" />
            <select
              aria-label="Sort offers"
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as 'newest' | 'cost_asc' | 'cost_desc' | 'rating_desc')
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="newest">Newest Offers</option>
              <option value="cost_asc">Credit Cost: Low to High</option>
              <option value="cost_desc">Credit Cost: High to Low</option>
              <option value="rating_desc">Highest Rated</option>
            </select>
          </div>
        </div>

        {/* Category Segmented Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Offers Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : filteredOffers.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            No matching skill offers found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search query or switching category and level filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setLevel('All');
            }}
            className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredOffers.map((offer) => {
            const isOwnOffer = offer.mentorId === activeMember.id;
            const isFullyBooked = offer.isFullyBooked;

            return (
              <article
                key={offer.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="truncate font-medium">
                      {offer.category} <span aria-hidden="true">·</span> {offer.level}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums shrink-0">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {offer.durationMinutes} min
                    </span>
                  </div>

                  <h2 className="mt-2 font-display text-lg font-bold text-slate-950 leading-snug">
                    {offer.title}
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-slate-600 line-clamp-3">
                    {offer.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MemberAvatar
                        name={offer.mentorName}
                        avatarUrl={offer.mentorAvatar}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {offer.mentorName}
                        </p>
                        <p className="truncate text-xs text-slate-500 font-mono">
                          {offer.mentorRollNumber}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-display text-base font-bold text-indigo-700 tabular-nums">
                        {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                      <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                      {offer.ratingCount > 0
                        ? `${offer.avgRating.toFixed(1)} (${offer.ratingCount} review${offer.ratingCount === 1 ? '' : 's'})`
                        : 'No ratings yet'}
                    </span>

                    <span
                      className={`font-semibold ${
                        isFullyBooked ? 'text-red-600' : 'text-emerald-700'
                      }`}
                    >
                      {isFullyBooked
                        ? 'Fully Booked'
                        : `${offer.availableSlotsCount} slot${offer.availableSlotsCount === 1 ? '' : 's'} available`}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={isOwnOffer || isFullyBooked}
                    onClick={() => onBookOffer(offer.id)}
                    className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                      isOwnOffer
                        ? 'cursor-not-allowed bg-slate-100 text-slate-500 border border-slate-200'
                        : isFullyBooked
                          ? 'cursor-not-allowed bg-red-50 text-red-700 border border-red-200'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    {isOwnOffer
                      ? 'Your Offer (Cannot Self-Book)'
                      : isFullyBooked
                        ? 'Fully Booked'
                        : 'Select Slot & Book'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

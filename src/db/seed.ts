import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  bookings,
  offers,
  profiles,
  ratings,
  slots,
  transactions,
  wallets,
} from './schema.ts';

export const DEMO_MEMBERS = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    displayName: 'Maya Deshmukh',
    rollNumber: 'CS24B101',
    major: 'B.Tech Computer Science',
    year: '3rd Year',
    bio: 'Full-stack builder & algorithms peer mentor. Loves breaking down React state architecture and dynamic programming.',
    avatarUrl: '/src/assets/images/avatar_student_maya_1797240139171.jpg',
    skillsHighlight: 'React, TypeScript, DSA',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    displayName: 'Liam Chen',
    rollNumber: 'DS24B104',
    major: 'B.Des Interaction Design',
    year: '3rd Year',
    bio: 'Product designer focused on accessible design systems, Figma tokens, and micro-interaction prototyping.',
    avatarUrl: '/src/assets/images/avatar_student_liam_1797240139047.jpg',
    skillsHighlight: 'Figma, Design Systems, Prototyping',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    displayName: 'Sofia Ramirez',
    rollNumber: 'AI24M202',
    major: 'M.S. Data Science & AI',
    year: '1st Year',
    bio: 'Research assistant helping undergrads master Python data pipelines, PyTorch training loops, and linear algebra.',
    avatarUrl: '/src/assets/images/avatar_student_sofia_1797240139814.jpg',
    skillsHighlight: 'Python, PyTorch, Linear Algebra',
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    displayName: 'Marcus Vance',
    rollNumber: 'EC24B118',
    major: 'B.Tech Systems & Cloud',
    year: '4th Year',
    bio: 'Backend systems enthusiast mentoring students on PostgreSQL indexing, Docker workflows, and secure REST APIs.',
    avatarUrl: '/src/assets/images/avatar_student_marcus_1797240139260.jpg',
    skillsHighlight: 'PostgreSQL, Docker, API Security',
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    displayName: 'Elena Novak',
    rollNumber: 'LA24B109',
    major: 'B.A. Economics & Languages',
    year: '2nd Year',
    bio: 'Writing center fellow and bilingual tutor offering research paper editing and conversational Spanish practice.',
    avatarUrl: '',
    skillsHighlight: 'Technical Writing, Spanish, Case Prep',
  },
] as const;

export const DEMO_MEMBER_IDS = new Set<string>(DEMO_MEMBERS.map((m) => m.id));

const hoursFromNow = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000);
const minutesFromNow = (minutes: number) => new Date(Date.now() + minutes * 60 * 1000);

export async function ensureSeeded(): Promise<void> {
  const existing = await db.select({ value: count() }).from(profiles);
  if ((existing[0]?.value ?? 0) > 0) {
    return;
  }

  await db.transaction(async (tx) => {
    // Re-check inside transaction to avoid race on concurrent startup requests
    const innerExisting = await tx.select({ value: count() }).from(profiles);
    if ((innerExisting[0]?.value ?? 0) > 0) {
      return;
    }

    // 1. Insert 5 Demo Member Profiles
    await tx.insert(profiles).values(
      DEMO_MEMBERS.map((m) => ({
        ...m,
        isDemoMember: true,
      })),
    );

    const mayaId = DEMO_MEMBERS[0].id;
    const liamId = DEMO_MEMBERS[1].id;
    const sofiaId = DEMO_MEMBERS[2].id;
    const marcusId = DEMO_MEMBERS[3].id;
    const elenaId = DEMO_MEMBERS[4].id;

    // 2. Insert 14 Realistic Marketplace Offers
    const offerRows = [
      {
        id: '22222222-2222-4222-8222-222222222201',
        mentorId: mayaId,
        title: 'React & TypeScript Architecture',
        description:
          'Hands-on pairing session covering component composition, custom hooks, strict TypeScript patterns, and state separation.',
        category: 'Programming',
        level: 'Intermediate',
        durationMinutes: 60,
        creditCost: 3,
        avgRating: '5.00',
        ratingCount: 1,
      },
      {
        id: '22222222-2222-4222-8222-222222222202',
        mentorId: mayaId,
        title: 'Algorithmic Problem Solving & DSA',
        description:
          'Master graph traversal, sliding window patterns, and dynamic programming step by step with mock interview prompts.',
        category: 'Programming',
        level: 'Advanced',
        durationMinutes: 60,
        creditCost: 2,
        avgRating: '0.00',
        ratingCount: 0,
      },
      {
        id: '22222222-2222-4222-8222-222222222203',
        mentorId: mayaId,
        title: 'Git, CI/CD & Clean Pull Requests',
        description:
          'Learn interactive rebasing, conflict resolution, and team Git workflows before your next hackathon or internship.',
        category: 'Career & Prep',
        level: 'Beginner',
        durationMinutes: 30,
        creditCost: 1,
        avgRating: '0.00',
        ratingCount: 0,
      },
      {
        id: '22222222-2222-4222-8222-222222222204',
        mentorId: liamId,
        title: 'Figma Design Systems & Components',
        description:
          'Build scalable auto-layout components, semantic color tokens, and accessible typography scales in Figma.',
        category: 'Design',
        level: 'Intermediate',
        durationMinutes: 60,
        creditCost: 2,
        avgRating: '5.00',
        ratingCount: 1,
      },
      {
        id: '22222222-2222-4222-8222-222222222205',
        mentorId: liamId,
        title: 'Interactive Prototyping & Micro-Motion',
        description:
          'Design crisp state transitions, smart animate flows, and usability-tested prototype walkthroughs.',
        category: 'Design',
        level: 'Advanced',
        durationMinutes: 60,
        creditCost: 3,
        avgRating: '0.00',
        ratingCount: 0,
      },
      {
        id: '22222222-2222-4222-8222-222222222206',
        mentorId: liamId,
        title: 'Portfolio Case Study Critique',
        description:
          'Rapid 30-minute review of your design or developer portfolio structure, storytelling clarity, and visual hierarchy.',
        category: 'Career & Prep',
        level: 'Beginner',
        durationMinutes: 30,
        creditCost: 1,
        avgRating: '0.00',
        ratingCount: 0,
      },
      {
        id: '22222222-2222-4222-8222-222222222207',
        mentorId: sofiaId,
        title: 'Python Data Cleaning with Pandas',
        description:
          'Transform messy CSV and JSON datasets into clean analytical tables using vectorized Pandas operations.',
        category: 'Data & AI',
        level: 'Beginner',
        durationMinutes: 30,
        creditCost: 2,
        avgRating: '0.00',
        ratingCount: 0,
      },
      {
        id: '22222222-2222-4222-8222-222222222208',
        mentorId: sofiaId,
        title: 'PyTorch Fundamentals & Training Loops',
        description:
          'Write clean dataset loaders, custom nn.Module architectures, and reproducible evaluation metrics in PyTorch.',
        category: 'Data & AI',
        level: 'Intermediate',
        durationMinutes: 60,
        creditCost: 4,
        avgRating: '0.00',
        ratingCount: 0,
      },
      {
        id: '22222222-2222-4222-8222-222222222209',
        mentorId: sofiaId,
        title: 'Linear Algebra for Machine Learning',
        description:
          'Intuitive visual walkthrough of eigenvalues, SVD, projections, and matrix calculus used in ML coursework.',
        category: 'Academics',
        level: 'Intermediate',
        durationMinutes: 60,
        creditCost: 3,
        avgRating: '0.00',
        ratingCount: 0,
      },
      {
        id: '22222222-2222-4222-8222-222222222210',
        mentorId: marcusId,
        title: 'PostgreSQL Indexing & Query Tuning',
        description:
          'Read EXPLAIN ANALYZE plans, design partial/composite indexes, and prevent race conditions with row locks.',
        category: 'Programming',
        level: 'Intermediate',
        durationMinutes: 60,
        creditCost: 2,
        avgRating: '0.00',
        ratingCount: 0,
      },
      {
        id: '22222222-2222-4222-8222-222222222211',
        mentorId: marcusId,
        title: 'Docker Containers & Linux Workflows',
        description:
          'Containerize full-stack apps with multi-stage Dockerfiles, compose networks, and clean environment hygiene.',
        category: 'Programming',
        level: 'Beginner',
        durationMinutes: 30,
        creditCost: 2,
        avgRating: '0.00',
        ratingCount: 0,
      },
      {
        id: '22222222-2222-4222-8222-222222222212',
        mentorId: marcusId,
        title: 'REST API Security & Rate Limiting',
        description:
          'Harden Express APIs using Zod schemas, parameterized queries, strict CORS policies, and atomic transactions.',
        category: 'Programming',
        level: 'Advanced',
        durationMinutes: 60,
        creditCost: 5,
        avgRating: '0.00',
        ratingCount: 0,
      },
      {
        id: '22222222-2222-4222-8222-222222222213',
        mentorId: elenaId,
        title: 'Technical Writing & Research Abstracts',
        description:
          'Sharpen lab reports, project READMEs, and IEEE/ACM abstracts for clarity, conciseness, and strong flow.',
        category: 'Academics',
        level: 'Beginner',
        durationMinutes: 30,
        creditCost: 1,
        avgRating: '0.00',
        ratingCount: 0,
      },
      {
        id: '22222222-2222-4222-8222-222222222214',
        mentorId: elenaId,
        title: 'Conversational Spanish for Campus Life',
        description:
          'Guided 30-minute speaking practice focused on everyday campus conversations, pronunciation, and confidence.',
        category: 'Languages',
        level: 'Beginner',
        durationMinutes: 30,
        creditCost: 2,
        avgRating: '0.00',
        ratingCount: 0,
      },
    ];

    await tx.insert(offers).values(offerRows);

    // 3. Create Slots (past completed/active + rich future slots including <2h and >=2h windows)
    const addSlot = (
      id: string,
      offerId: string,
      start: Date,
      durationMinutes: number,
      isBooked = false,
    ) => ({
      id,
      offerId,
      startTime: start,
      endTime: new Date(start.getTime() + durationMinutes * 60 * 1000),
      isBooked,
    });

    const slotRows = [
      // Offer 1 (Maya React): 1 completed past + 3 future
      addSlot('33333333-3333-4333-8333-333333333301', offerRows[0].id, hoursFromNow(-48), 60, true),
      addSlot('33333333-3333-4333-8333-333333333302', offerRows[0].id, minutesFromNow(80), 60, false),
      addSlot('33333333-3333-4333-8333-333333333303', offerRows[0].id, hoursFromNow(6), 60, false),
      addSlot('33333333-3333-4333-8333-333333333304', offerRows[0].id, hoursFromNow(30), 60, false),

      // Offer 2 (Maya DSA): 1 past-start active (for Mentor Desk completion!) + 2 future
      addSlot('33333333-3333-4333-8333-333333333305', offerRows[1].id, minutesFromNow(-45), 60, true),
      addSlot('33333333-3333-4333-8333-333333333306', offerRows[1].id, hoursFromNow(18), 60, false),
      addSlot('33333333-3333-4333-8333-333333333307', offerRows[1].id, hoursFromNow(44), 60, false),

      // Offer 3 (Maya Git): 3 future
      addSlot('33333333-3333-4333-8333-333333333308', offerRows[2].id, minutesFromNow(70), 30, false),
      addSlot('33333333-3333-4333-8333-333333333309', offerRows[2].id, hoursFromNow(22), 30, false),
      addSlot('33333333-3333-4333-8333-333333333310', offerRows[2].id, hoursFromNow(50), 30, false),

      // Offer 4 (Liam Figma): 1 completed past + 3 future
      addSlot('33333333-3333-4333-8333-333333333311', offerRows[3].id, hoursFromNow(-72), 60, true),
      addSlot('33333333-3333-4333-8333-333333333312', offerRows[3].id, minutesFromNow(90), 60, false),
      addSlot('33333333-3333-4333-8333-333333333313', offerRows[3].id, hoursFromNow(10), 60, false),
      addSlot('33333333-3333-4333-8333-333333333314', offerRows[3].id, hoursFromNow(36), 60, false),

      // Offer 5 (Liam Motion): 2 future
      addSlot('33333333-3333-4333-8333-333333333315', offerRows[4].id, hoursFromNow(14), 60, false),
      addSlot('33333333-3333-4333-8333-333333333316', offerRows[4].id, hoursFromNow(40), 60, false),

      // Offer 6 (Liam Portfolio Critique): FULLY BOOKED (1 slot, booked by Marcus)
      addSlot('33333333-3333-4333-8333-333333333317', offerRows[5].id, hoursFromNow(28), 30, true),

      // Offer 7 (Sofia Pandas): 1 completed past + 3 future
      addSlot('33333333-3333-4333-8333-333333333318', offerRows[6].id, hoursFromNow(-24), 30, true),
      addSlot('33333333-3333-4333-8333-333333333319', offerRows[6].id, minutesFromNow(75), 30, false),
      addSlot('33333333-3333-4333-8333-333333333320', offerRows[6].id, hoursFromNow(12), 30, false),
      addSlot('33333333-3333-4333-8333-333333333321', offerRows[6].id, hoursFromNow(54), 30, false),

      // Offer 8 (Sofia PyTorch): 2 future
      addSlot('33333333-3333-4333-8333-333333333322', offerRows[7].id, hoursFromNow(20), 60, false),
      addSlot('33333333-3333-4333-8333-333333333323', offerRows[7].id, hoursFromNow(48), 60, false),

      // Offer 9 (Sofia Linear Algebra): 2 future
      addSlot('33333333-3333-4333-8333-333333333324', offerRows[8].id, hoursFromNow(16), 60, false),
      addSlot('33333333-3333-4333-8333-333333333325', offerRows[8].id, hoursFromNow(60), 60, false),

      // Offer 10 (Marcus PostgreSQL): 1 future booked by Maya + 2 future available
      addSlot('33333333-3333-4333-8333-333333333326', offerRows[9].id, hoursFromNow(26), 60, true),
      addSlot('33333333-3333-4333-8333-333333333327', offerRows[9].id, hoursFromNow(52), 60, false),
      addSlot('33333333-3333-4333-8333-333333333328', offerRows[9].id, hoursFromNow(74), 60, false),

      // Offer 11 (Marcus Docker): 1 previously cancelled (slot released -> available!) + 2 future
      addSlot('33333333-3333-4333-8333-333333333329', offerRows[10].id, hoursFromNow(8), 30, false),
      addSlot('33333333-3333-4333-8333-333333333330', offerRows[10].id, hoursFromNow(32), 30, false),

      // Offer 12 (Marcus API Security): 2 future
      addSlot('33333333-3333-4333-8333-333333333331', offerRows[11].id, hoursFromNow(19), 60, false),
      addSlot('33333333-3333-4333-8333-333333333332', offerRows[11].id, hoursFromNow(64), 60, false),

      // Offer 13 (Elena Technical Writing): 3 future
      addSlot('33333333-3333-4333-8333-333333333333', offerRows[12].id, minutesFromNow(85), 30, false),
      addSlot('33333333-3333-4333-8333-333333333334', offerRows[12].id, hoursFromNow(24), 30, false),
      addSlot('33333333-3333-4333-8333-333333333335', offerRows[12].id, hoursFromNow(72), 30, false),

      // Offer 14 (Elena Spanish): 2 future
      addSlot('33333333-3333-4333-8333-333333333336', offerRows[13].id, hoursFromNow(11), 30, false),
      addSlot('33333333-3333-4333-8333-333333333337', offerRows[13].id, hoursFromNow(46), 30, false),
    ];

    await tx.insert(slots).values(slotRows);

    // 4. Seed Bookings (reconciled!)
    const booking1Id = '44444444-4444-4444-8444-444444444401'; // Completed & Rated: Maya learned Figma from Liam (2 cr)
    const booking2Id = '44444444-4444-4444-8444-444444444402'; // Completed & Rated: Marcus learned React from Maya (3 cr)
    const booking3Id = '44444444-4444-4444-8444-444444444403'; // Completed (unrated): Liam learned Pandas from Sofia (2 cr)
    const booking4Id = '44444444-4444-4444-8444-444444444404'; // Cancelled (100% refund): Sofia cancelled Docker w/ Marcus (2 cr)
    const booking5Id = '44444444-4444-4444-8444-444444444405'; // Booked (future +26h): Maya booked PostgreSQL w/ Marcus (2 cr)
    const booking6Id = '44444444-4444-4444-8444-444444444406'; // Booked (past start -45m): Elena booked DSA w/ Maya (2 cr) -> ready to complete!
    const booking7Id = '44444444-4444-4444-8444-444444444407'; // Booked (future +28h): Marcus booked Liam's Portfolio Critique (1 cr) -> makes Offer 6 Fully Booked!

    await tx.insert(bookings).values([
      {
        id: booking1Id,
        bookingCode: 'SW-104201',
        offerId: offerRows[3].id,
        slotId: '33333333-3333-4333-8333-333333333311',
        learnerId: mayaId,
        mentorId: liamId,
        creditAmount: 2,
        status: 'Completed',
        refundAmount: 0,
        retainedAmount: 0,
        bookedAt: hoursFromNow(-96),
        completedAt: hoursFromNow(-70),
      },
      {
        id: booking2Id,
        bookingCode: 'SW-104202',
        offerId: offerRows[0].id,
        slotId: '33333333-3333-4333-8333-333333333301',
        learnerId: marcusId,
        mentorId: mayaId,
        creditAmount: 3,
        status: 'Completed',
        refundAmount: 0,
        retainedAmount: 0,
        bookedAt: hoursFromNow(-72),
        completedAt: hoursFromNow(-46),
      },
      {
        id: booking3Id,
        bookingCode: 'SW-104203',
        offerId: offerRows[6].id,
        slotId: '33333333-3333-4333-8333-333333333318',
        learnerId: liamId,
        mentorId: sofiaId,
        creditAmount: 2,
        status: 'Completed',
        refundAmount: 0,
        retainedAmount: 0,
        bookedAt: hoursFromNow(-48),
        completedAt: hoursFromNow(-23),
      },
      {
        id: booking4Id,
        bookingCode: 'SW-104204',
        offerId: offerRows[10].id,
        slotId: '33333333-3333-4333-8333-333333333329',
        learnerId: sofiaId,
        mentorId: marcusId,
        creditAmount: 2,
        status: 'Cancelled',
        refundAmount: 2,
        retainedAmount: 0,
        bookedAt: hoursFromNow(-16),
        cancelledAt: hoursFromNow(-12),
      },
      {
        id: booking5Id,
        bookingCode: 'SW-104205',
        offerId: offerRows[9].id,
        slotId: '33333333-3333-4333-8333-333333333326',
        learnerId: mayaId,
        mentorId: marcusId,
        creditAmount: 2,
        status: 'Booked',
        refundAmount: 0,
        retainedAmount: 0,
        bookedAt: hoursFromNow(-4),
      },
      {
        id: booking6Id,
        bookingCode: 'SW-104206',
        offerId: offerRows[1].id,
        slotId: '33333333-3333-4333-8333-333333333305',
        learnerId: elenaId,
        mentorId: mayaId,
        creditAmount: 2,
        status: 'Booked',
        refundAmount: 0,
        retainedAmount: 0,
        bookedAt: hoursFromNow(-10),
      },
      {
        id: booking7Id,
        bookingCode: 'SW-104207',
        offerId: offerRows[5].id,
        slotId: '33333333-3333-4333-8333-333333333317',
        learnerId: marcusId,
        mentorId: liamId,
        creditAmount: 1,
        status: 'Booked',
        refundAmount: 0,
        retainedAmount: 0,
        bookedAt: hoursFromNow(-2),
      },
    ]);

    // 5. Seed Ratings (2 completed rated bookings)
    await tx.insert(ratings).values([
      {
        bookingId: booking1Id,
        offerId: offerRows[3].id,
        learnerId: mayaId,
        mentorId: liamId,
        rating: 5,
        comment: 'Super clear Figma component hierarchy tips and practical shortcuts!',
        createdAt: hoursFromNow(-69),
      },
      {
        bookingId: booking2Id,
        offerId: offerRows[0].id,
        learnerId: marcusId,
        mentorId: mayaId,
        rating: 5,
        comment: 'Helped me untangle React hooks and TypeScript generics in one session.',
        createdAt: hoursFromNow(-45),
      },
    ]);

    // 6. Seed Wallets (100% reconciled with transactions & escrow)
    await tx.insert(wallets).values([
      {
        memberId: mayaId,
        availableCredits: 9, // 10 - 2 (booking1) + 3 (earning2) - 2 (booking5 escrow)
        escrowCredits: 2,
        totalEarned: 3,
        totalSpent: 2,
      },
      {
        memberId: liamId,
        availableCredits: 10, // 10 + 2 (earning1) - 2 (booking3)
        escrowCredits: 0,
        totalEarned: 2,
        totalSpent: 2,
      },
      {
        memberId: sofiaId,
        availableCredits: 12, // 10 + 2 (earning3) - 2 (booking4) + 2 (refund4)
        escrowCredits: 0,
        totalEarned: 2,
        totalSpent: 0,
      },
      {
        memberId: marcusId,
        availableCredits: 6, // 10 - 3 (booking2) - 1 (booking7 escrow)
        escrowCredits: 1,
        totalEarned: 0,
        totalSpent: 3,
      },
      {
        memberId: elenaId,
        availableCredits: 8, // 10 - 2 (booking6 escrow)
        escrowCredits: 2,
        totalEarned: 0,
        totalSpent: 0,
      },
    ]);

    // 7. Seed Reconciled Ledger Transactions
    await tx.insert(transactions).values([
      // Maya
      {
        memberId: mayaId,
        bookingId: null,
        txType: 'INITIAL',
        amount: 10,
        escrowDelta: 0,
        balanceAfter: 10,
        description: 'Initial student time-credit balance',
        createdAt: hoursFromNow(-120),
      },
      {
        memberId: mayaId,
        bookingId: booking1Id,
        txType: 'BOOKING',
        amount: -2,
        escrowDelta: 2,
        balanceAfter: 8,
        description: 'Escrowed 2 credits for Figma Design Systems & Components',
        createdAt: hoursFromNow(-96),
      },
      {
        memberId: mayaId,
        bookingId: booking2Id,
        txType: 'EARNING',
        amount: 3,
        escrowDelta: 0,
        balanceAfter: 11,
        description: 'Earned 3 credits from React & TypeScript Architecture',
        createdAt: hoursFromNow(-46),
      },
      {
        memberId: mayaId,
        bookingId: booking5Id,
        txType: 'BOOKING',
        amount: -2,
        escrowDelta: 2,
        balanceAfter: 9,
        description: 'Escrowed 2 credits for PostgreSQL Indexing & Query Tuning',
        createdAt: hoursFromNow(-4),
      },

      // Liam
      {
        memberId: liamId,
        bookingId: null,
        txType: 'INITIAL',
        amount: 10,
        escrowDelta: 0,
        balanceAfter: 10,
        description: 'Initial student time-credit balance',
        createdAt: hoursFromNow(-120),
      },
      {
        memberId: liamId,
        bookingId: booking1Id,
        txType: 'EARNING',
        amount: 2,
        escrowDelta: 0,
        balanceAfter: 12,
        description: 'Earned 2 credits from Figma Design Systems & Components',
        createdAt: hoursFromNow(-70),
      },
      {
        memberId: liamId,
        bookingId: booking3Id,
        txType: 'BOOKING',
        amount: -2,
        escrowDelta: 2,
        balanceAfter: 10,
        description: 'Escrowed 2 credits for Python Data Cleaning with Pandas',
        createdAt: hoursFromNow(-48),
      },

      // Sofia
      {
        memberId: sofiaId,
        bookingId: null,
        txType: 'INITIAL',
        amount: 10,
        escrowDelta: 0,
        balanceAfter: 10,
        description: 'Initial student time-credit balance',
        createdAt: hoursFromNow(-120),
      },
      {
        memberId: sofiaId,
        bookingId: booking3Id,
        txType: 'EARNING',
        amount: 2,
        escrowDelta: 0,
        balanceAfter: 12,
        description: 'Earned 2 credits from Python Data Cleaning with Pandas',
        createdAt: hoursFromNow(-23),
      },
      {
        memberId: sofiaId,
        bookingId: booking4Id,
        txType: 'BOOKING',
        amount: -2,
        escrowDelta: 2,
        balanceAfter: 10,
        description: 'Escrowed 2 credits for Docker Containers & Linux Workflows',
        createdAt: hoursFromNow(-16),
      },
      {
        memberId: sofiaId,
        bookingId: booking4Id,
        txType: 'REFUND',
        amount: 2,
        escrowDelta: -2,
        balanceAfter: 12,
        description: '100% refund for cancelled Docker Containers & Linux Workflows (>= 2h notice)',
        createdAt: hoursFromNow(-12),
      },

      // Marcus
      {
        memberId: marcusId,
        bookingId: null,
        txType: 'INITIAL',
        amount: 10,
        escrowDelta: 0,
        balanceAfter: 10,
        description: 'Initial student time-credit balance',
        createdAt: hoursFromNow(-120),
      },
      {
        memberId: marcusId,
        bookingId: booking2Id,
        txType: 'BOOKING',
        amount: -3,
        escrowDelta: 3,
        balanceAfter: 7,
        description: 'Escrowed 3 credits for React & TypeScript Architecture',
        createdAt: hoursFromNow(-72),
      },
      {
        memberId: marcusId,
        bookingId: booking7Id,
        txType: 'BOOKING',
        amount: -1,
        escrowDelta: 1,
        balanceAfter: 6,
        description: 'Escrowed 1 credit for Portfolio Case Study Critique',
        createdAt: hoursFromNow(-2),
      },

      // Elena
      {
        memberId: elenaId,
        bookingId: null,
        txType: 'INITIAL',
        amount: 10,
        escrowDelta: 0,
        balanceAfter: 10,
        description: 'Initial student time-credit balance',
        createdAt: hoursFromNow(-120),
      },
      {
        memberId: elenaId,
        bookingId: booking6Id,
        txType: 'BOOKING',
        amount: -2,
        escrowDelta: 2,
        balanceAfter: 8,
        description: 'Escrowed 2 credits for Algorithmic Problem Solving & DSA',
        createdAt: hoursFromNow(-10),
      },
    ]);
  });
}

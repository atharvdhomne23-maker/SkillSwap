export type SkillCategory =
  | 'Programming'
  | 'Design'
  | 'Data & AI'
  | 'Academics'
  | 'Languages'
  | 'Career & Prep';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';
export type TransactionType = 'INITIAL' | 'BOOKING' | 'REFUND' | 'EARNING';
export type AppModule =
  | 'landing'
  | 'dashboard'
  | 'marketplace'
  | 'wallet'
  | 'booking'
  | 'sessions'
  | 'mentor';

export interface DemoMember {
  id: string;
  displayName: string;
  rollNumber: string;
  major: string;
  year: string;
  bio: string;
  avatarUrl: string;
  skillsHighlight: string;
  availableCredits: number;
  escrowCredits: number;
  totalEarned: number;
  totalSpent: number;
}

export interface SkillSlot {
  id: string;
  offerId: string;
  startTime: string;
  endTime: string;
  isBooked: boolean;
}

export interface OfferRating {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  learnerName: string;
  learnerRollNumber: string;
}

export interface SkillOffer {
  id: string;
  mentorId: string;
  mentorName: string;
  mentorRollNumber: string;
  mentorMajor: string;
  mentorBio?: string;
  mentorAvatar: string;
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: 30 | 60;
  creditCost: number;
  avgRating: number;
  ratingCount: number;
  createdAt: string;
  availableSlotsCount: number;
  availableSlots: SkillSlot[];
  slots?: SkillSlot[];
  ratings?: OfferRating[];
  isFullyBooked: boolean;
}

export interface BookingRecord {
  id: string;
  bookingCode: string;
  offerId: string;
  offerTitle: string;
  offerCategory: SkillCategory;
  offerLevel: SkillLevel;
  durationMinutes: 30 | 60;
  slotId: string;
  slotStartTime: string;
  slotEndTime: string;
  learnerId: string;
  learnerName: string;
  learnerRollNumber: string;
  learnerAvatar: string;
  mentorId: string;
  mentorName: string;
  mentorRollNumber: string;
  mentorAvatar: string;
  creditAmount: number;
  status: BookingStatus;
  refundAmount: number;
  retainedAmount: number;
  bookedAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  isRated: boolean;
  ratingValue: number | null;
  ratingComment: string | null;
}

export interface WalletDetails {
  id: string;
  memberId: string;
  availableCredits: number;
  escrowCredits: number;
  totalEarned: number;
  totalSpent: number;
  updatedAt: string;
  reconciliation: {
    ledgerSum: number;
    activeEscrow: number;
    txCount: number;
    isReconciled: boolean;
  };
}

export interface WalletTransaction {
  id: string;
  memberId: string;
  bookingId: string | null;
  bookingCode: string | null;
  offerTitle: string | null;
  txType: TransactionType;
  amount: number;
  escrowDelta: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

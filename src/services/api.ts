import type {
  ApiResponse,
  BookingRecord,
  DemoMember,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  WalletDetails,
  WalletTransaction,
} from '../types/skillswap.ts';

async function request<T>(path: string, init?: RequestInit): Promise<{ data: T; message: string }> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;
  if (!response.ok || !payload || !payload.success) {
    throw new Error(payload?.message || `Request failed with status ${response.status}`);
  }

  return {
    data: payload.data as T,
    message: payload.message,
  };
}

export const skillSwapApi = {
  async getMembers(): Promise<DemoMember[]> {
    const res = await request<DemoMember[]>('/api/members');
    return res.data;
  },

  async getOffers(params?: {
    search?: string;
    category?: string;
    level?: string;
    mentorId?: string;
    sort?: string;
  }): Promise<SkillOffer[]> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.category && params.category !== 'All') query.set('category', params.category);
    if (params?.level && params.level !== 'All') query.set('level', params.level);
    if (params?.mentorId) query.set('mentorId', params.mentorId);
    if (params?.sort) query.set('sort', params.sort);
    const qs = query.toString();
    const res = await request<SkillOffer[]>(`/api/offers${qs ? `?${qs}` : ''}`);
    return res.data;
  },

  async getOfferById(offerId: string): Promise<SkillOffer> {
    const res = await request<SkillOffer>(`/api/offers/${offerId}`);
    return res.data;
  },

  async createOffer(input: {
    mentorId: string;
    title: string;
    description: string;
    category: SkillCategory;
    level: SkillLevel;
    durationMinutes: 30 | 60;
    creditCost: number;
    slotStartTimes: string[];
  }): Promise<{ data: SkillOffer; message: string }> {
    return await request<SkillOffer>('/api/offers', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateOffer(
    offerId: string,
    input: {
      actorMemberId: string;
      title?: string;
      description?: string;
      category?: SkillCategory;
      level?: SkillLevel;
      durationMinutes?: 30 | 60;
      creditCost?: number;
    },
  ): Promise<{ data: SkillOffer; message: string }> {
    return await request<SkillOffer>(`/api/offers/${offerId}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  async deleteOffer(offerId: string, actorMemberId: string): Promise<{ message: string }> {
    const res = await request<{ id: string }>(`/api/offers/${offerId}`, {
      method: 'DELETE',
      body: JSON.stringify({ actorMemberId }),
    });
    return { message: res.message };
  },

  async addSlots(
    offerId: string,
    actorMemberId: string,
    slotStartTimes: string[],
  ): Promise<{ message: string }> {
    const res = await request<unknown[]>(`/api/offers/${offerId}/slots`, {
      method: 'POST',
      body: JSON.stringify({ actorMemberId, slotStartTimes }),
    });
    return { message: res.message };
  },

  async createBooking(input: {
    learnerId: string;
    offerId: string;
    slotId: string;
  }): Promise<{ data: BookingRecord & { bookingCode: string; offerTitle: string; slotStartTime: string }; message: string }> {
    return await request('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async getBookings(params?: {
    memberId?: string;
    role?: 'learner' | 'mentor' | 'all';
    status?: string;
  }): Promise<BookingRecord[]> {
    const query = new URLSearchParams();
    if (params?.memberId) query.set('memberId', params.memberId);
    if (params?.role) query.set('role', params.role);
    if (params?.status) query.set('status', params.status);
    const qs = query.toString();
    const res = await request<BookingRecord[]>(`/api/bookings${qs ? `?${qs}` : ''}`);
    return res.data;
  },

  async cancelBooking(bookingId: string, actorMemberId: string): Promise<{ message: string }> {
    const res = await request<BookingRecord>(`/api/bookings/${bookingId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ actorMemberId }),
    });
    return { message: res.message };
  },

  async completeBooking(bookingId: string, actorMemberId: string): Promise<{ message: string }> {
    const res = await request<BookingRecord>(`/api/bookings/${bookingId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ actorMemberId }),
    });
    return { message: res.message };
  },

  async getWallet(memberId: string): Promise<WalletDetails> {
    const res = await request<WalletDetails>(`/api/wallet/${memberId}`);
    return res.data;
  },

  async getTransactions(memberId: string): Promise<WalletTransaction[]> {
    const res = await request<WalletTransaction[]>(`/api/wallet/${memberId}/transactions`);
    return res.data;
  },

  async submitRating(input: {
    actorMemberId: string;
    bookingId: string;
    rating: number;
    comment: string;
  }): Promise<{ message: string }> {
    const res = await request<unknown>('/api/ratings', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return { message: res.message };
  },
};

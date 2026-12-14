-- SkillSwap PostgreSQL Schema Migration (001_skillswap_schema.sql)
-- Note: In AI Studio this schema is managed via Drizzle ORM (src/db/schema.ts) on Cloud SQL PostgreSQL.
-- This SQL migration documents the full relational schema, constraints, indexes, and RLS baseline
-- for portable PostgreSQL / Supabase deployments.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY,
  display_name TEXT NOT NULL,
  roll_number TEXT NOT NULL UNIQUE,
  major TEXT NOT NULL,
  year TEXT NOT NULL,
  bio TEXT NOT NULL,
  avatar_url TEXT NOT NULL,
  skills_highlight TEXT NOT NULL,
  is_demo_member BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  available_credits INTEGER NOT NULL DEFAULT 10 CHECK (available_credits >= 0),
  escrow_credits INTEGER NOT NULL DEFAULT 0 CHECK (escrow_credits >= 0),
  total_earned INTEGER NOT NULL DEFAULT 0 CHECK (total_earned >= 0),
  total_spent INTEGER NOT NULL DEFAULT 0 CHECK (total_spent >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Programming', 'Design', 'Data & AI', 'Academics', 'Languages', 'Career & Prep')),
  level TEXT NOT NULL CHECK (level IN ('Beginner', 'Intermediate', 'Advanced')),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes IN (30, 60)),
  credit_cost INTEGER NOT NULL CHECK (credit_cost BETWEEN 1 AND 5),
  avg_rating NUMERIC(3, 2) NOT NULL DEFAULT 0.00,
  rating_count INTEGER NOT NULL DEFAULT 0 CHECK (rating_count >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id UUID NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  is_booked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_slots_time_order CHECK (end_time > start_time),
  CONSTRAINT uq_slots_offer_start UNIQUE (offer_id, start_time)
);

CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code TEXT NOT NULL UNIQUE,
  offer_id UUID NOT NULL REFERENCES offers(id) ON DELETE RESTRICT,
  slot_id UUID NOT NULL REFERENCES slots(id) ON DELETE RESTRICT,
  learner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  mentor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  credit_amount INTEGER NOT NULL CHECK (credit_amount BETWEEN 1 AND 5),
  status TEXT NOT NULL DEFAULT 'Booked' CHECK (status IN ('Booked', 'Completed', 'Cancelled')),
  refund_amount INTEGER NOT NULL DEFAULT 0 CHECK (refund_amount >= 0),
  retained_amount INTEGER NOT NULL DEFAULT 0 CHECK (retained_amount >= 0),
  booked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  CONSTRAINT chk_bookings_no_self CHECK (learner_id <> mentor_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_bookings_active_slot
  ON bookings(slot_id)
  WHERE status = 'Booked';

CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  tx_type TEXT NOT NULL CHECK (tx_type IN ('INITIAL', 'BOOKING', 'REFUND', 'EARNING')),
  amount INTEGER NOT NULL,
  escrow_delta INTEGER NOT NULL DEFAULT 0,
  balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  offer_id UUID NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  mentor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Row Level Security baseline (restricts direct public client mutations; Express service role handles validated demo operations)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;

-- Public read-only policies for demo catalog visibility when using anon client; mutations remain server-mediated
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'public_read_profiles') THEN
    CREATE POLICY public_read_profiles ON profiles FOR SELECT USING (is_demo_member = TRUE);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'public_read_offers') THEN
    CREATE POLICY public_read_offers ON offers FOR SELECT USING (is_active = TRUE);
  END IF;
END $$;

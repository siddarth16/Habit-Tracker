-- ============================================================
--  Habit Tracker — Supabase Schema
--  Run this entire script in your Supabase SQL Editor
-- ============================================================

-- ── Extensions ──────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Profiles ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id                    UUID        REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  display_name          TEXT,
  avatar_url            TEXT,
  date_of_birth         DATE,
  height_cm             DECIMAL(5,2),
  height_unit           TEXT        DEFAULT 'cm' CHECK (height_unit IN ('cm', 'imperial')),
  target_weight_kg      DECIMAL(5,2),
  target_daily_calories INTEGER,
  target_daily_protein  INTEGER     DEFAULT 120,
  water_goal_ml         INTEGER     DEFAULT 2500,
  bmr                   DECIMAL(6,2),
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

-- ── Daily logs ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.daily_logs (
  id                      UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id                 UUID        REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  log_date                DATE        NOT NULL,
  -- Weight
  weight_kg               DECIMAL(5,2),
  -- Medication
  morning_pill            BOOLEAN     DEFAULT FALSE,
  lunch_pill              BOOLEAN     DEFAULT FALSE,
  evening_pill            BOOLEAN     DEFAULT FALSE,
  dinner_pill             BOOLEAN     DEFAULT FALSE,
  -- Nutrition
  breakfast_calories      INTEGER,
  breakfast_protein       DECIMAL(6,2),
  lunch_calories          INTEGER,
  lunch_protein           DECIMAL(6,2),
  snacks_calories         INTEGER,
  snacks_protein          DECIMAL(6,2),
  dinner_calories         INTEGER,
  dinner_protein          DECIMAL(6,2),
  water_ml                INTEGER,
  -- Fitness
  calories_burned         INTEGER,
  -- Hygiene
  teeth_morning           BOOLEAN     DEFAULT FALSE,
  teeth_night             BOOLEAN     DEFAULT FALSE,
  bath                    BOOLEAN     DEFAULT FALSE,
  hair_oil                BOOLEAN     DEFAULT FALSE,
  redensyl                BOOLEAN     DEFAULT FALSE,
  -- Sleep (stored as text HH:MM for simplicity)
  sleep_start             TEXT,
  sleep_end               TEXT,
  sleep_duration_minutes  INTEGER,
  -- Score
  daily_score             DECIMAL(5,2),
  notes                   TEXT,
  created_at              TIMESTAMPTZ DEFAULT NOW(),
  updated_at              TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, log_date)
);

-- ── Row Level Security ───────────────────────────────────────
ALTER TABLE public.profiles   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_logs ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Daily logs policies
CREATE POLICY "logs_select_own" ON public.daily_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "logs_insert_own" ON public.daily_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "logs_update_own" ON public.daily_logs
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "logs_delete_own" ON public.daily_logs
  FOR DELETE USING (auth.uid() = user_id);

-- ── Auto-create profile on sign-up ──────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── Auto-update updated_at ───────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER daily_logs_updated_at
  BEFORE UPDATE ON public.daily_logs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ── Indexes ──────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_daily_logs_user_date
  ON public.daily_logs (user_id, log_date DESC);

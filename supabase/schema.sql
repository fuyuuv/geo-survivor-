-- ============================================================================
-- Geo Survivor - Supabase PostgreSQL Schema, RLS Policies & RPC Functions
-- Idempotent script safe to run multiple times in Supabase SQL Editor.
-- ============================================================================

-- Ensure pgcrypto / gen_random_uuid support
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- User profiles linked 1-to-1 with auth.users
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  gold integer NOT NULL DEFAULT 0 CHECK (gold >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Individual completed game runs (leaderboard source)
CREATE TABLE IF NOT EXISTS public.game_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  score integer NOT NULL CHECK (score >= 0),
  survival_seconds integer NOT NULL CHECK (survival_seconds >= 0),
  kills integer NOT NULL DEFAULT 0 CHECK (kills >= 0),
  level_reached integer NOT NULL DEFAULT 1 CHECK (level_reached >= 1),
  gold_earned integer NOT NULL DEFAULT 0 CHECK (gold_earned >= 0),
  played_at timestamptz NOT NULL DEFAULT now()
);

-- Meta-progression shop catalog
CREATE TABLE IF NOT EXISTS public.shop_items (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  stat_key text NOT NULL CHECK (
    stat_key IN ('max_hp', 'damage_pct', 'move_speed_pct', 'magnet_pct', 'gold_pct')
  ),
  base_cost integer NOT NULL CHECK (base_cost > 0),
  cost_multiplier double precision NOT NULL CHECK (cost_multiplier >= 1),
  max_level integer NOT NULL CHECK (max_level > 0),
  bonus_per_level double precision NOT NULL
);

-- Per-user purchased upgrade levels
CREATE TABLE IF NOT EXISTS public.user_upgrades (
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  item_id text NOT NULL REFERENCES public.shop_items (id) ON DELETE CASCADE,
  level integer NOT NULL DEFAULT 0 CHECK (level >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_id)
);

-- Phase 2 ready: Payment / top-up transactions table (VNPay, MoMo, Stripe, etc.)
CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  provider text NOT NULL,
  provider_tx_id text UNIQUE,
  amount_vnd integer NOT NULL CHECK (amount_vnd > 0),
  gold_granted integer NOT NULL CHECK (gold_granted > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'completed', 'failed', 'refunded')
  ),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_game_runs_score_desc
  ON public.game_runs (score DESC);

CREATE INDEX IF NOT EXISTS idx_game_runs_survival_seconds_desc
  ON public.game_runs (survival_seconds DESC);

CREATE INDEX IF NOT EXISTS idx_game_runs_user_id
  ON public.game_runs (user_id);

CREATE INDEX IF NOT EXISTS idx_transactions_user_id
  ON public.transactions (user_id);

-- ============================================================================
-- 3. SEED SHOP ITEMS (matches DEFAULT_SHOP_ITEMS in src/models/types.ts)
-- ============================================================================

INSERT INTO public.shop_items (
  id,
  name,
  description,
  stat_key,
  base_cost,
  cost_multiplier,
  max_level,
  bonus_per_level
)
VALUES
  (
    'vitality',
    'Vitality Core',
    '+20 Máu tối đa khởi đầu mỗi cấp.',
    'max_hp',
    50,
    1.7,
    5,
    20
  ),
  (
    'power',
    'Power Prism',
    '+12% Sát thương toàn bộ vũ khí mỗi cấp.',
    'damage_pct',
    60,
    1.75,
    5,
    0.12
  ),
  (
    'agility',
    'Agility Vector',
    '+8% Tốc độ di chuyển mỗi cấp.',
    'move_speed_pct',
    55,
    1.7,
    5,
    0.08
  ),
  (
    'magnet',
    'Magnet Field',
    '+20% Phạm vi hút XP & Vàng mỗi cấp.',
    'magnet_pct',
    45,
    1.65,
    5,
    0.2
  ),
  (
    'greed',
    'Golden Ratio',
    '+15% Vàng nhận được trong mỗi trận mỗi cấp.',
    'gold_pct',
    70,
    1.8,
    5,
    0.15
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  stat_key = EXCLUDED.stat_key,
  base_cost = EXCLUDED.base_cost,
  cost_multiplier = EXCLUDED.cost_multiplier,
  max_level = EXCLUDED.max_level,
  bonus_per_level = EXCLUDED.bonus_per_level;

-- ============================================================================
-- 4. AUTH TRIGGER: AUTO-CREATE PROFILE ON NEW USER SIGNUP
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_base_username text;
  v_candidate text;
  v_attempt integer := 0;
BEGIN
  v_base_username := NULLIF(
    trim(
      regexp_replace(
        COALESCE(
          NEW.raw_user_meta_data->>'username',
          NEW.raw_user_meta_data->>'user_name',
          NEW.raw_user_meta_data->>'preferred_username',
          NEW.raw_user_meta_data->>'full_name',
          NEW.raw_user_meta_data->>'name',
          split_part(COALESCE(NEW.email, ''), '@', 1)
        ),
        '[^a-zA-Z0-9_]+',
        '_',
        'g'
      )
    ),
    ''
  );
  v_base_username := trim(both '_' from COALESCE(v_base_username, ''));

  IF v_base_username = '' OR length(v_base_username) < 2 THEN
    v_base_username := NULLIF(
      trim(
        both '_' from regexp_replace(
          split_part(COALESCE(NEW.email, ''), '@', 1),
          '[^a-zA-Z0-9_]+',
          '_',
          'g'
        )
      ),
      ''
    );
  END IF;

  IF v_base_username IS NULL OR v_base_username = '' THEN
    v_base_username := 'survivor';
  END IF;

  -- Limit base length so appending a suffix always stays compact
  v_base_username := left(v_base_username, 20);
  v_candidate := v_base_username;

  LOOP
    BEGIN
      INSERT INTO public.profiles (id, username, gold)
      VALUES (NEW.id, v_candidate, 0)
      ON CONFLICT (id) DO NOTHING;
      EXIT;
    EXCEPTION
      WHEN unique_violation THEN
        v_attempt := v_attempt + 1;
        v_candidate := left(v_base_username, 14) || '_' || substr(
          md5(random()::text || clock_timestamp()::text || NEW.id::text),
          1,
          6
        );
        IF v_attempt >= 10 THEN
          v_candidate := 'user_' || substr(replace(NEW.id::text, '-', ''), 1, 12);
          INSERT INTO public.profiles (id, username, gold)
          VALUES (NEW.id, v_candidate, 0)
          ON CONFLICT (id) DO NOTHING;
          EXIT;
        END IF;
    END;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Backfill profiles for any existing auth.users accounts created before trigger setup
INSERT INTO public.profiles (id, username, gold)
SELECT
  u.id,
  COALESCE(
    NULLIF(
      trim(both '_' from regexp_replace(
        COALESCE(
          u.raw_user_meta_data->>'username',
          u.raw_user_meta_data->>'user_name',
          u.raw_user_meta_data->>'full_name',
          split_part(COALESCE(u.email, ''), '@', 1)
        ),
        '[^a-zA-Z0-9_]+', '_', 'g'
      )),
      ''
    ),
    'user_' || substr(replace(u.id::text, '-', ''), 1, 8)
  ) || '_' || substr(replace(u.id::text, '-', ''), 1, 4),
  0
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT DO NOTHING;

-- ============================================================================
-- 5. TABLE GRANTS & ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Required on newer Supabase projects where public schema tables do not grant
-- default privileges to anon / authenticated roles.
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.profiles TO anon, authenticated;
GRANT UPDATE (username) ON public.profiles TO authenticated;

GRANT SELECT ON public.game_runs TO anon, authenticated;
GRANT INSERT ON public.game_runs TO authenticated;

GRANT SELECT ON public.shop_items TO anon, authenticated;

GRANT SELECT ON public.user_upgrades TO authenticated;

GRANT SELECT ON public.transactions TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_upgrades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- profiles: public SELECT; authenticated UPDATE own row
DROP POLICY IF EXISTS "profiles_public_select" ON public.profiles;
CREATE POLICY "profiles_public_select"
  ON public.profiles
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "profiles_authenticated_update_own" ON public.profiles;
CREATE POLICY "profiles_authenticated_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- game_runs: public SELECT; authenticated INSERT own row
DROP POLICY IF EXISTS "game_runs_public_select" ON public.game_runs;
CREATE POLICY "game_runs_public_select"
  ON public.game_runs
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "game_runs_authenticated_insert_own" ON public.game_runs;
CREATE POLICY "game_runs_authenticated_insert_own"
  ON public.game_runs
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- shop_items: public SELECT
DROP POLICY IF EXISTS "shop_items_public_select" ON public.shop_items;
CREATE POLICY "shop_items_public_select"
  ON public.shop_items
  FOR SELECT
  USING (true);

-- user_upgrades: authenticated SELECT own rows
DROP POLICY IF EXISTS "user_upgrades_authenticated_select_own" ON public.user_upgrades;
CREATE POLICY "user_upgrades_authenticated_select_own"
  ON public.user_upgrades
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- transactions (Phase 2): authenticated SELECT own rows
DROP POLICY IF EXISTS "transactions_authenticated_select_own" ON public.transactions;
CREATE POLICY "transactions_authenticated_select_own"
  ON public.transactions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================================
-- 6. SECURITY-DEFINER RPC FUNCTIONS
-- ============================================================================

-- Atomic game run submission + gold reward credit
CREATE OR REPLACE FUNCTION public.submit_game_run(
  p_score int,
  p_survival_seconds int,
  p_kills int,
  p_level_reached int,
  p_gold_earned int
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_run public.game_runs%ROWTYPE;
  v_new_gold integer;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF p_score IS NULL OR p_score < 0
     OR p_survival_seconds IS NULL OR p_survival_seconds < 0
     OR p_kills IS NULL OR p_kills < 0
     OR p_level_reached IS NULL OR p_level_reached < 1
     OR p_gold_earned IS NULL OR p_gold_earned < 0 THEN
    RAISE EXCEPTION 'Invalid game run metrics' USING ERRCODE = '22023';
  END IF;

  -- Ensure profile exists (self-healing if user signed up before trigger existed)
  INSERT INTO public.profiles (id, username, gold)
  VALUES (v_user_id, 'user_' || substr(replace(v_user_id::text, '-', ''), 1, 10), 0)
  ON CONFLICT (id) DO NOTHING;

  UPDATE public.profiles
  SET gold = gold + p_gold_earned
  WHERE id = v_user_id
  RETURNING gold INTO v_new_gold;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.game_runs (
    user_id,
    score,
    survival_seconds,
    kills,
    level_reached,
    gold_earned
  )
  VALUES (
    v_user_id,
    p_score,
    p_survival_seconds,
    p_kills,
    p_level_reached,
    p_gold_earned
  )
  RETURNING * INTO v_run;

  RETURN jsonb_build_object(
    'run', to_jsonb(v_run),
    'new_gold', v_new_gold
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_game_run(int, int, int, int, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_game_run(int, int, int, int, int) TO authenticated;

-- Atomic upgrade purchase with row-level lock on profiles
CREATE OR REPLACE FUNCTION public.purchase_upgrade(p_item_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_current_gold integer;
  v_item public.shop_items%ROWTYPE;
  v_current_level integer := 0;
  v_cost integer;
  v_new_level integer;
  v_remaining_gold integer;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF p_item_id IS NULL OR trim(p_item_id) = '' THEN
    RAISE EXCEPTION 'Item ID is required' USING ERRCODE = '22023';
  END IF;

  -- Lock the player's profile row to prevent concurrent double-spend races
  SELECT gold
  INTO v_current_gold
  FROM public.profiles
  WHERE id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT *
  INTO v_item
  FROM public.shop_items
  WHERE id = p_item_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Shop item not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT level
  INTO v_current_level
  FROM public.user_upgrades
  WHERE user_id = v_user_id AND item_id = p_item_id
  FOR UPDATE;

  IF NOT FOUND THEN
    v_current_level := 0;
  END IF;

  IF v_current_level >= v_item.max_level THEN
    RAISE EXCEPTION 'Upgrade already at maximum level' USING ERRCODE = 'P0001';
  END IF;

  -- Cast to numeric before round() to match JS Math.round (half away from zero)
  v_cost := round((v_item.base_cost * power(v_item.cost_multiplier, v_current_level))::numeric)::int;

  IF v_current_gold < v_cost THEN
    RAISE EXCEPTION 'Insufficient gold' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.profiles
  SET gold = gold - v_cost
  WHERE id = v_user_id
  RETURNING gold INTO v_remaining_gold;

  v_new_level := v_current_level + 1;

  INSERT INTO public.user_upgrades (user_id, item_id, level, updated_at)
  VALUES (v_user_id, p_item_id, v_new_level, now())
  ON CONFLICT (user_id, item_id)
  DO UPDATE SET
    level = EXCLUDED.level,
    updated_at = now();

  RETURN jsonb_build_object(
    'item_id', p_item_id,
    'new_level', v_new_level,
    'remaining_gold', v_remaining_gold
  );
END;
$$;

REVOKE ALL ON FUNCTION public.purchase_upgrade(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.purchase_upgrade(text) TO authenticated;

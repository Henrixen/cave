-- CAVE — Supabase PostgreSQL schema, v1
-- All application tables, functions, triggers, policies and indexes use cave_ names.
-- Paste the ENTIRE script into Supabase SQL Editor and run once.
-- Requires Supabase Postgres 15+ (auth/storage schemas, service_role,
-- authenticated and anon roles). No existing data or tables are dropped.
-- Creates structure only: reference/vintage data and existing cellar data
-- are imported separately. API keys belong in backend environment secrets.
-- If a cave_* table already exists, this transaction fails without partial changes.

BEGIN;

-- ============================================================
-- 1. SHARED WINE KNOWLEDGE (authenticated read; server writes)
-- ============================================================
CREATE TABLE public.cave_countries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  iso2 text UNIQUE CHECK (iso2 IS NULL OR iso2 ~ '^[A-Z]{2}$'),
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.cave_regions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_id uuid NOT NULL REFERENCES public.cave_countries(id),
  name text NOT NULL,
  description text,
  climate text,
  terroir text,
  latitude double precision CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision CHECK (longitude BETWEEN -180 AND 180),
  map_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (country_id, name)
);

CREATE TABLE public.cave_appellations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id uuid NOT NULL REFERENCES public.cave_regions(id),
  name text NOT NULL,
  classification text,
  description text,
  typical_style text,
  latitude double precision CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision CHECK (longitude BETWEEN -180 AND 180),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (region_id, name),
  UNIQUE (id, region_id)
);

CREATE TABLE public.cave_grapes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  aliases text[] NOT NULL DEFAULT '{}',
  color text CHECK (color IN ('red','white','other')),
  origin_country_id uuid REFERENCES public.cave_countries(id),
  description text,
  typical_flavors text[] NOT NULL DEFAULT '{}',
  body smallint CHECK (body BETWEEN 1 AND 5),
  acidity smallint CHECK (acidity BETWEEN 1 AND 5),
  sweetness smallint CHECK (sweetness BETWEEN 1 AND 5),
  tannin smallint CHECK (tannin BETWEEN 1 AND 5),
  aging_from_years smallint CHECK (aging_from_years >= 0),
  aging_to_years smallint CHECK (aging_to_years >= 0),
  food_pairings text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (aging_from_years IS NULL OR aging_to_years IS NULL OR aging_from_years <= aging_to_years)
);

CREATE TABLE public.cave_aromas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid REFERENCES public.cave_aromas(id),
  category text NOT NULL,
  name text NOT NULL,
  color_hex text CHECK (color_hex IS NULL OR color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  UNIQUE (category, name),
  CHECK (parent_id IS NULL OR parent_id <> id)
);

CREATE TABLE public.cave_grape_aromas (
  grape_id uuid NOT NULL REFERENCES public.cave_grapes(id) ON DELETE CASCADE,
  aroma_id uuid NOT NULL REFERENCES public.cave_aromas(id) ON DELETE CASCADE,
  intensity smallint CHECK (intensity BETWEEN 1 AND 5),
  notes text,
  PRIMARY KEY (grape_id, aroma_id)
);

CREATE TABLE public.cave_region_grapes (
  region_id uuid NOT NULL REFERENCES public.cave_regions(id) ON DELETE CASCADE,
  grape_id uuid NOT NULL REFERENCES public.cave_grapes(id) ON DELETE CASCADE,
  notes text,
  PRIMARY KEY (region_id, grape_id)
);

CREATE TABLE public.cave_appellation_grapes (
  appellation_id uuid NOT NULL REFERENCES public.cave_appellations(id) ON DELETE CASCADE,
  grape_id uuid NOT NULL REFERENCES public.cave_grapes(id) ON DELETE CASCADE,
  notes text,
  PRIMARY KEY (appellation_id, grape_id)
);

CREATE TABLE public.cave_vintage_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id uuid NOT NULL REFERENCES public.cave_regions(id),
  appellation_id uuid,
  vintage_year smallint NOT NULL CHECK (vintage_year BETWEEN 1800 AND 2100),
  wine_type text NOT NULL DEFAULT 'all'
    CHECK (wine_type IN ('all','red','white','rose','sparkling','dessert','fortified','other')),
  score numeric(5,2) CHECK (score BETWEEN 0 AND 100),
  growing_season text,
  wine_character text,
  source_name text NOT NULL CHECK (btrim(source_name) <> ''),
  source_url text,
  source_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (appellation_id, region_id)
    REFERENCES public.cave_appellations(id, region_id),
  UNIQUE NULLS NOT DISTINCT (region_id, appellation_id, vintage_year, wine_type, source_name)
);

-- ============================================================
-- 2. PERSONAL WINE LIBRARY
-- Wine identifies a producer/cuvee; wine_vintage identifies a year.
-- 0 = confirmed non-vintage (NV); NULL = vintage not yet known.
-- ============================================================
CREATE TABLE public.cave_wines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (btrim(name) <> ''),
  producer text NOT NULL CHECK (btrim(producer) <> ''),
  wine_type text NOT NULL DEFAULT 'unknown'
    CHECK (wine_type IN ('red','white','rose','sparkling','dessert','fortified','other','unknown')),
  country_id uuid REFERENCES public.cave_countries(id),
  region_id uuid REFERENCES public.cave_regions(id),
  appellation_id uuid REFERENCES public.cave_appellations(id),
  -- Free-text fallback for wine regions not yet in the knowledge library.
  country_name text,
  region_name text,
  appellation_name text,
  description text,
  grape_names text[] NOT NULL DEFAULT '{}',
  tasting_notes text[] NOT NULL DEFAULT '{}',
  food_pairings text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);

CREATE UNIQUE INDEX cave_wines_identity_uq ON public.cave_wines
  (user_id, lower(btrim(producer)), lower(btrim(name)), wine_type);

CREATE TABLE public.cave_wine_vintages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  wine_id uuid NOT NULL,
  vintage_year smallint CHECK (vintage_year = 0 OR vintage_year BETWEEN 1800 AND 2100),
  abv_percent numeric(5,2) CHECK (abv_percent BETWEEN 0 AND 100),
  drink_from_year smallint CHECK (drink_from_year BETWEEN 1800 AND 2200),
  drink_to_year smallint CHECK (drink_to_year BETWEEN 1800 AND 2200),
  drinking_window_source text,
  description text,
  tasting_notes text[] NOT NULL DEFAULT '{}',
  body smallint CHECK (body BETWEEN 1 AND 5),
  acidity smallint CHECK (acidity BETWEEN 1 AND 5),
  sweetness smallint CHECK (sweetness BETWEEN 1 AND 5),
  tannin smallint CHECK (tannin BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (wine_id, user_id) REFERENCES public.cave_wines(id, user_id),
  UNIQUE (id, user_id),
  UNIQUE (id, wine_id, user_id),
  UNIQUE NULLS NOT DISTINCT (wine_id, vintage_year),
  CHECK (drink_from_year IS NULL OR drink_to_year IS NULL OR drink_from_year <= drink_to_year)
);

CREATE TABLE public.cave_wine_grapes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  wine_vintage_id uuid NOT NULL,
  grape_id uuid REFERENCES public.cave_grapes(id),
  grape_name text NOT NULL CHECK (btrim(grape_name) <> ''),
  percent numeric(5,2) CHECK (percent BETWEEN 0 AND 100),
  FOREIGN KEY (wine_vintage_id, user_id)
    REFERENCES public.cave_wine_vintages(id, user_id) ON DELETE CASCADE,
  UNIQUE (wine_vintage_id, grape_name)
);

CREATE TABLE public.cave_wine_aromas (
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  wine_vintage_id uuid NOT NULL,
  aroma_id uuid NOT NULL REFERENCES public.cave_aromas(id),
  intensity smallint CHECK (intensity BETWEEN 1 AND 5),
  FOREIGN KEY (wine_vintage_id, user_id)
    REFERENCES public.cave_wine_vintages(id, user_id) ON DELETE CASCADE,
  PRIMARY KEY (wine_vintage_id, aroma_id)
);

CREATE TABLE public.cave_wine_barcodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  wine_id uuid NOT NULL,
  wine_vintage_id uuid,
  barcode text NOT NULL CHECK (btrim(barcode) <> '' AND length(barcode) <= 128),
  barcode_format text,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (wine_id, user_id) REFERENCES public.cave_wines(id, user_id) ON DELETE CASCADE,
  FOREIGN KEY (wine_vintage_id, wine_id, user_id)
    REFERENCES public.cave_wine_vintages(id, wine_id, user_id) ON DELETE CASCADE,
  UNIQUE NULLS NOT DISTINCT (user_id, barcode, wine_id, wine_vintage_id)
);
CREATE INDEX cave_barcodes_lookup_idx ON public.cave_wine_barcodes(user_id, barcode);

-- ============================================================
-- 3. CELLAR, STOCK, PERSONAL RATINGS AND WISHLIST
-- Each stock row is a wine vintage at one location in one cellar.
-- A quantity of zero keeps the stock record and its audit trail.
-- ============================================================
CREATE TABLE public.cave_cellars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Min vinkjeller' CHECK (btrim(name) <> ''),
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id),
  UNIQUE (user_id, name)
);

CREATE TABLE public.cave_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  cellar_id uuid NOT NULL,
  wine_vintage_id uuid NOT NULL,
  location text NOT NULL DEFAULT '',
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  purchase_price numeric(12,2) CHECK (purchase_price >= 0),
  currency text NOT NULL DEFAULT 'NOK' CHECK (currency ~ '^[A-Z]{3}$'),
  purchase_date date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (cellar_id, user_id) REFERENCES public.cave_cellars(id, user_id),
  FOREIGN KEY (wine_vintage_id, user_id) REFERENCES public.cave_wine_vintages(id, user_id),
  UNIQUE (cellar_id, wine_vintage_id, location)
);

CREATE TABLE public.cave_inventory_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cellar_id uuid NOT NULL,
  wine_vintage_id uuid NOT NULL,
  location text NOT NULL DEFAULT '',
  quantity_before integer NOT NULL CHECK (quantity_before >= 0),
  quantity_after integer NOT NULL CHECK (quantity_after >= 0),
  quantity_delta integer GENERATED ALWAYS AS (quantity_after - quantity_before) STORED,
  action text NOT NULL CHECK (action IN ('in','out')),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (cellar_id, user_id) REFERENCES public.cave_cellars(id, user_id),
  FOREIGN KEY (wine_vintage_id, user_id) REFERENCES public.cave_wine_vintages(id, user_id),
  CHECK (quantity_before <> quantity_after),
  CHECK ((action = 'in' AND quantity_after > quantity_before)
      OR (action = 'out' AND quantity_after < quantity_before))
);

CREATE TABLE public.cave_wine_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  wine_vintage_id uuid NOT NULL,
  rating numeric(2,1) CHECK (rating BETWEEN 0 AND 5),
  tasting_notes text,
  tasted_at timestamptz NOT NULL DEFAULT now(),
  location text,
  liked boolean,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (wine_vintage_id, user_id) REFERENCES public.cave_wine_vintages(id, user_id),
  CHECK (rating IS NOT NULL OR nullif(btrim(tasting_notes), '') IS NOT NULL OR liked IS NOT NULL)
);

CREATE TABLE public.cave_wishlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  wine_vintage_id uuid NOT NULL,
  desired_quantity integer NOT NULL DEFAULT 1 CHECK (desired_quantity > 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (wine_vintage_id, user_id) REFERENCES public.cave_wine_vintages(id, user_id),
  UNIQUE (user_id, wine_vintage_id)
);

CREATE TABLE public.cave_wine_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  wine_vintage_id uuid NOT NULL,
  storage_path text NOT NULL UNIQUE,
  photo_type text NOT NULL DEFAULT 'label'
    CHECK (photo_type IN ('label','bottle','back_label','other')),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (wine_vintage_id, user_id)
    REFERENCES public.cave_wine_vintages(id, user_id) ON DELETE CASCADE,
  CHECK (split_part(storage_path, '/', 1) = user_id::text AND strpos(storage_path, '/') > 0)
);

-- ============================================================
-- 4. EXTERNAL SOURCES AND API QUOTAS
-- User-confirmed personal wine records are separate from provider data.
-- Persist provider IDs, scores or metadata ONLY if the API licence permits.
-- For a provider that disallows caching, show live ratings instead.
-- Never store API keys, raw authorization headers or whole response bodies.
-- ============================================================
CREATE TABLE public.cave_external_wine_refs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  wine_vintage_id uuid NOT NULL,
  provider text NOT NULL CHECK (provider IN ('wineapi','winevery','openfoodfacts','other')),
  external_id text NOT NULL CHECK (btrim(external_id) <> ''),
  provider_vintage_year smallint
    CHECK (provider_vintage_year = 0 OR provider_vintage_year BETWEEN 1800 AND 2100),
  source_url text,
  checked_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (wine_vintage_id, user_id)
    REFERENCES public.cave_wine_vintages(id, user_id) ON DELETE CASCADE,
  UNIQUE (id, user_id),
  UNIQUE (wine_vintage_id, provider, external_id)
);

CREATE TABLE public.cave_external_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  external_ref_id uuid NOT NULL,
  rating_kind text NOT NULL CHECK (rating_kind IN ('community','critic','other')),
  reviewer text NOT NULL DEFAULT '',
  score numeric(8,3) CHECK (score >= 0),
  score_scale numeric(8,3) CHECK (score_scale > 0),
  score_text text,
  rating_count integer CHECK (rating_count >= 0),
  source_vintage_year smallint
    CHECK (source_vintage_year = 0 OR source_vintage_year BETWEEN 1800 AND 2100),
  fetched_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (external_ref_id, user_id)
    REFERENCES public.cave_external_wine_refs(id, user_id) ON DELETE CASCADE,
  CHECK (score IS NOT NULL OR nullif(btrim(score_text), '') IS NOT NULL),
  CHECK (score_scale IS NULL OR score IS NULL OR score <= score_scale)
);

CREATE TABLE public.cave_api_usage_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('wineapi','winevery','openfoodfacts','other')),
  operation text NOT NULL CHECK (operation IN ('search','detail','barcode','identify','other')),
  status_code integer CHECK (status_code BETWEEN 100 AND 599),
  credits_used integer CHECK (credits_used >= 0),
  quota_remaining integer CHECK (quota_remaining >= 0),
  quota_limit integer CHECK (quota_limit >= 0),
  quota_resets_at timestamptz,
  elapsed_ms integer CHECK (elapsed_ms >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Fast user-scoped views/queries and joins.
CREATE INDEX cave_wines_user_idx ON public.cave_wines(user_id);
CREATE INDEX cave_vintages_user_idx ON public.cave_wine_vintages(user_id, wine_id);
CREATE INDEX cave_wine_grapes_user_idx ON public.cave_wine_grapes(user_id);
CREATE INDEX cave_wine_aromas_user_idx ON public.cave_wine_aromas(user_id);
CREATE INDEX cave_cellars_user_idx ON public.cave_cellars(user_id);
CREATE INDEX cave_inventory_user_idx ON public.cave_inventory(user_id, cellar_id);
CREATE INDEX cave_history_user_time_idx ON public.cave_inventory_history(user_id, created_at DESC);
CREATE INDEX cave_personal_rating_user_idx ON public.cave_wine_ratings(user_id, wine_vintage_id, tasted_at DESC);
CREATE INDEX cave_wishlist_user_idx ON public.cave_wishlist(user_id);
CREATE INDEX cave_photos_user_idx ON public.cave_wine_photos(user_id, wine_vintage_id);
CREATE INDEX cave_external_refs_user_idx ON public.cave_external_wine_refs(user_id, wine_vintage_id);
CREATE INDEX cave_external_rating_user_idx ON public.cave_external_ratings(user_id, external_ref_id, fetched_at DESC);
CREATE INDEX cave_usage_provider_time_idx ON public.cave_api_usage_log(provider, created_at DESC);
CREATE INDEX cave_usage_user_time_idx ON public.cave_api_usage_log(user_id, created_at DESC);
CREATE INDEX cave_vintage_rating_lookup_idx ON public.cave_vintage_ratings(region_id, wine_type, vintage_year);

-- ============================================================
-- 5. ROW LEVEL SECURITY AND GRANTS
-- All reference tables are read-only for logged-in clients.
-- Personal rows are scoped to auth.uid(). Composite foreign keys prevent
-- linking a private child to another user's wine or cellar.
-- ============================================================
DO $$
DECLARE tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'cave_countries','cave_regions','cave_appellations','cave_grapes',
    'cave_aromas','cave_grape_aromas','cave_region_grapes',
    'cave_appellation_grapes','cave_vintage_ratings'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', tbl);
    EXECUTE format('GRANT SELECT ON public.%I TO authenticated', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO service_role', tbl);
    EXECUTE format('CREATE POLICY cave_reference_read ON public.%I FOR SELECT TO authenticated USING (true)', tbl);
  END LOOP;

  FOREACH tbl IN ARRAY ARRAY[
    'cave_wines','cave_wine_vintages','cave_wine_grapes','cave_wine_aromas',
    'cave_wine_barcodes','cave_cellars','cave_wine_ratings','cave_wishlist','cave_wine_photos'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated, service_role', tbl);
    EXECUTE format(
      'CREATE POLICY cave_owner_access ON public.%I FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id)',
      tbl
    );
  END LOOP;

  FOREACH tbl IN ARRAY ARRAY[
    'cave_inventory_history','cave_external_wine_refs','cave_external_ratings','cave_api_usage_log'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', tbl);
    EXECUTE format('GRANT SELECT ON public.%I TO authenticated', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO service_role', tbl);
    EXECUTE format(
      'CREATE POLICY cave_owner_read ON public.%I FOR SELECT TO authenticated USING ((select auth.uid()) = user_id)',
      tbl
    );
  END LOOP;
END $$;

-- Inventory rows are not deletable by the app. Set quantity to zero.
-- Ownership, cellar, vintage and location are immutable for these rows;
-- a location transfer is a decrement and an increment.
ALTER TABLE public.cave_inventory ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cave_inventory FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.cave_inventory TO authenticated;
GRANT UPDATE (quantity, purchase_price, currency, purchase_date, notes)
  ON public.cave_inventory TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cave_inventory TO service_role;
CREATE POLICY cave_inventory_read ON public.cave_inventory
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY cave_inventory_insert ON public.cave_inventory
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY cave_inventory_update ON public.cave_inventory
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- ============================================================
-- 6. AUTOMATIC TIMESTAMPS AND STOCK HISTORY
-- The history trigger runs in the same database transaction as the update.
-- No history row is created for a zero change.
-- ============================================================
CREATE FUNCTION public.cave_set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'cave_wines','cave_wine_vintages','cave_cellars','cave_inventory','cave_wine_ratings'
  ] LOOP
    EXECUTE format(
      'CREATE TRIGGER cave_touch_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.cave_set_updated_at()', tbl
    );
  END LOOP;
END $$;

CREATE FUNCTION public.cave_log_inventory_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE before_qty integer;
BEGIN
  IF TG_OP = 'INSERT' THEN
    before_qty := 0;
  ELSE
    before_qty := OLD.quantity;
    IF NEW.user_id <> OLD.user_id OR NEW.cellar_id <> OLD.cellar_id
       OR NEW.wine_vintage_id <> OLD.wine_vintage_id OR NEW.location <> OLD.location THEN
      RAISE EXCEPTION 'Inventory identity is immutable; adjust both stock rows instead.';
    END IF;
  END IF;
  IF NEW.quantity <> before_qty THEN
    INSERT INTO public.cave_inventory_history
      (user_id, cellar_id, wine_vintage_id, location, quantity_before, quantity_after, action)
    VALUES
      (NEW.user_id, NEW.cellar_id, NEW.wine_vintage_id, NEW.location,
       before_qty, NEW.quantity, CASE WHEN NEW.quantity > before_qty THEN 'in' ELSE 'out' END);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER cave_inventory_audit
  AFTER INSERT OR UPDATE ON public.cave_inventory
  FOR EACH ROW EXECUTE FUNCTION public.cave_log_inventory_change();

REVOKE ALL ON FUNCTION public.cave_set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cave_log_inventory_change() FROM PUBLIC, anon, authenticated;

-- Atomic scan IN/OUT operation. Positive delta adds bottles; negative delta
-- takes them out. Insufficient stock raises an error without saving a change.
-- SECURITY INVOKER means caller's existing RLS and grants still apply.
CREATE FUNCTION public.cave_adjust_inventory(
  p_cellar_id uuid,
  p_wine_vintage_id uuid,
  p_delta integer,
  p_location text DEFAULT ''
)
RETURNS public.cave_inventory
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  current_user_id uuid := auth.uid();
  inventory_row public.cave_inventory;
  bin text := coalesce(p_location, '');
BEGIN
  IF current_user_id IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF p_delta IS NULL OR p_delta = 0 OR p_delta NOT BETWEEN -1000000 AND 1000000 THEN
    RAISE EXCEPTION 'Invalid quantity change';
  END IF;

  IF p_delta > 0 THEN
    INSERT INTO public.cave_inventory AS inv
      (user_id, cellar_id, wine_vintage_id, location, quantity)
    VALUES
      (current_user_id, p_cellar_id, p_wine_vintage_id, bin, p_delta)
    ON CONFLICT (cellar_id, wine_vintage_id, location)
    DO UPDATE SET quantity = inv.quantity + EXCLUDED.quantity
    RETURNING * INTO inventory_row;
  ELSE
    UPDATE public.cave_inventory
    SET quantity = quantity + p_delta
    WHERE user_id = current_user_id AND cellar_id = p_cellar_id
      AND wine_vintage_id = p_wine_vintage_id AND location = bin
      AND quantity >= -p_delta
    RETURNING * INTO inventory_row;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Not enough bottles at this location';
    END IF;
  END IF;
  RETURN inventory_row;
END;
$$;
REVOKE ALL ON FUNCTION public.cave_adjust_inventory(uuid,uuid,integer,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cave_adjust_inventory(uuid,uuid,integer,text) TO authenticated;

-- ============================================================
-- 7. PRIVATE PHOTO STORAGE
-- Upload via Supabase Storage API into <auth.uid()>/<filename>.
-- Store the relative path in cave_wine_photos.storage_path.
-- Use signed URLs, not a public bucket or a public URL.
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('cave_photos', 'cave_photos', false, 10485760,
        ARRAY['image/jpeg','image/png','image/webp','image/heic','image/heif']);

-- Restrictive policy keeps other permissive policies in a shared Supabase
-- project from granting access to Cave photos. It does not restrict other buckets.
CREATE POLICY cave_photos_isolation ON storage.objects AS RESTRICTIVE
  FOR ALL TO anon, authenticated
  USING (bucket_id <> 'cave_photos'
    OR ((select auth.uid()) IS NOT NULL AND (storage.foldername(name))[1] = (select auth.uid())::text))
  WITH CHECK (bucket_id <> 'cave_photos'
    OR ((select auth.uid()) IS NOT NULL AND (storage.foldername(name))[1] = (select auth.uid())::text));

CREATE POLICY cave_photos_select ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'cave_photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY cave_photos_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'cave_photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY cave_photos_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'cave_photos' AND (storage.foldername(name))[1] = (select auth.uid())::text)
  WITH CHECK (bucket_id = 'cave_photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY cave_photos_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'cave_photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);

COMMIT;

-- Verify tables and RLS after execution.
SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
FROM pg_catalog.pg_class c
JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r'
  AND starts_with(c.relname, 'cave_')
ORDER BY c.relname;

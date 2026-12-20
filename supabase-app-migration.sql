-- Cave standalone migration v1. Run AFTER the 23-table cave_supabase_schema.sql.
-- One extra compatibility table preserves the exact existing Cave UI/backup format.
-- Every save also updates relational wine, vintage, inventory, barcode, tasting,
-- wishlist and photo metadata rows atomically. Stock history uses existing trigger.
-- No existing tables or user rows are deleted by this migration.
BEGIN;

ALTER TABLE public.cave_wine_vintages ADD COLUMN IF NOT EXISTS cave_app_key text;
CREATE UNIQUE INDEX IF NOT EXISTS cave_app_vintage_key ON public.cave_wine_vintages(user_id,cave_app_key);
ALTER TABLE public.cave_wine_ratings ADD COLUMN IF NOT EXISTS cave_is_current boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS cave_current_rating_key ON public.cave_wine_ratings(user_id,wine_vintage_id) WHERE cave_is_current;

CREATE TABLE IF NOT EXISTS public.cave_app_state (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 cellar_id uuid,
 state jsonb NOT NULL DEFAULT '{"inventory":[],"custom":[],"history":[],"wishlist":[],"demo":false}'::jsonb,
 revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
 updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY (cellar_id,user_id) REFERENCES public.cave_cellars(id,user_id)
);
ALTER TABLE public.cave_app_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cave_app_state FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.cave_app_state TO authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.cave_app_state TO service_role;
DROP POLICY IF EXISTS cave_app_state_read ON public.cave_app_state;
CREATE POLICY cave_app_state_read ON public.cave_app_state FOR SELECT TO authenticated
 USING ((select auth.uid()) = user_id);

-- SECURITY DEFINER permits the atomic mirror to write the restricted history-related
-- and source-reference tables. The caller is always scoped to auth.uid(); supplied
-- JSON cannot choose user IDs, database IDs or arbitrary SQL.
CREATE OR REPLACE FUNCTION public.cave_save_app_state(
 p_state jsonb, p_profiles jsonb, p_revision integer
) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
 u uuid := auth.uid();
 cid uuid;
 current_revision integer;
 v jsonb;
 e jsonb;
 wid uuid;
 vid uuid;
 natural_vintage_id uuid;
 mapped_vintage_id uuid;
 natural_app_key text;
 k text;
 typ text;
 yr smallint;
 qty integer;
 loc text;
 new_rating numeric;
 new_note text;
 photo_path text;
 source_provider text;
 source_id text;
 source_year smallint;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF p_revision IS NULL OR p_revision < 0 OR p_state IS NULL OR p_profiles IS NULL
    OR jsonb_typeof(p_state) IS DISTINCT FROM 'object'
    OR jsonb_typeof(p_state->'inventory') IS DISTINCT FROM 'array'
    OR jsonb_typeof(p_state->'custom') IS DISTINCT FROM 'array'
    OR jsonb_typeof(p_state->'history') IS DISTINCT FROM 'array'
    OR jsonb_typeof(p_state->'wishlist') IS DISTINCT FROM 'array'
    OR jsonb_typeof(p_profiles) IS DISTINCT FROM 'array'
    OR octet_length(p_state::text) > 3000000
    OR octet_length(p_profiles::text) > 3000000
    OR jsonb_array_length(p_profiles) > 3000
    OR jsonb_array_length(p_state->'inventory') > 3000
    OR jsonb_array_length(p_state->'history') > 25000
 THEN RAISE EXCEPTION 'Invalid or oversized cellar data'; END IF;

 INSERT INTO public.cave_app_state(user_id) VALUES(u) ON CONFLICT(user_id) DO NOTHING;
 SELECT s.revision,s.cellar_id INTO current_revision,cid FROM public.cave_app_state s
 WHERE s.user_id=u FOR UPDATE;
 IF current_revision <> p_revision THEN RAISE EXCEPTION 'CAVE_CONFLICT: cellar changed on another device'; END IF;
 IF cid IS NULL THEN
   INSERT INTO public.cave_cellars(user_id,name) VALUES (u,'Min vinkjeller')
   ON CONFLICT(user_id,name) DO UPDATE SET name=EXCLUDED.name RETURNING id INTO cid;
 END IF;

 -- Verify identity uniqueness and that every inventory/custom/wishlist ID is present.
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(p_profiles) x GROUP BY x->>'id' HAVING count(*)>1)
 THEN RAISE EXCEPTION 'Duplicate wine IDs'; END IF;
 IF EXISTS (
   SELECT 1 FROM jsonb_array_elements(p_state->'inventory') x
   WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(p_profiles) p WHERE p->>'id'=x->>'id')
 ) OR EXISTS (
   SELECT 1 FROM jsonb_array_elements(p_state->'custom') x
   WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(p_profiles) p WHERE p->>'id'=x->>'id')
 ) OR EXISTS (
   SELECT 1 FROM jsonb_array_elements_text(p_state->'wishlist') x
   WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(p_profiles) p WHERE p->>'id'=x)
 ) THEN RAISE EXCEPTION 'Wine profile missing'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(p_state->'inventory') x GROUP BY x->>'id' HAVING count(*)>1)
 THEN RAISE EXCEPTION 'Duplicate inventory IDs'; END IF;

 -- Remove only app-managed barcode associations so wine edits can safely relink
 -- them to a different producer/cuvee; independent rows are not touched.
 DELETE FROM public.cave_wine_barcodes b
 USING public.cave_wine_vintages vv
 WHERE b.user_id=u AND b.wine_vintage_id=vv.id AND vv.user_id=u AND vv.cave_app_key IS NOT NULL;

 FOR v IN SELECT value FROM jsonb_array_elements(p_profiles) LOOP
   k := v->>'id';
   IF k IS NULL OR length(k)>128 OR btrim(k)='' OR length(coalesce(v->>'name','')) NOT BETWEEN 1 AND 250
     OR length(coalesce(v->>'producer','')) NOT BETWEEN 1 AND 250
     OR btrim(coalesce(v->>'name',''))='' OR btrim(coalesce(v->>'producer',''))=''
   THEN RAISE EXCEPTION 'Invalid wine identity'; END IF;
   typ:=CASE v->>'type' WHEN 'Rød' THEN 'red' WHEN 'Hvit' THEN 'white'
        WHEN 'Rosé' THEN 'rose' WHEN 'Musserende' THEN 'sparkling'
        WHEN 'Dessert' THEN 'dessert' WHEN 'Sterkvin' THEN 'fortified' ELSE 'unknown' END;
   yr:=NULLIF(v->>'vintage','')::smallint;
   IF yr IS NOT NULL AND yr<>0 AND yr NOT BETWEEN 1800 AND 2100 THEN RAISE EXCEPTION 'Invalid vintage'; END IF;
   INSERT INTO public.cave_wines(user_id,name,producer,wine_type,country_name,region_name,appellation_name,grape_names,food_pairings)
   VALUES(u,btrim(v->>'name'),btrim(v->>'producer'),typ,nullif(v->>'country',''),nullif(v->>'region',''),
     nullif(v->>'appellation',''),ARRAY(SELECT jsonb_array_elements_text(coalesce(v->'grapes','[]'::jsonb))),
     ARRAY(SELECT jsonb_array_elements_text(coalesce(v->'food','[]'::jsonb))))
   ON CONFLICT (user_id, lower(btrim(producer)), lower(btrim(name)), wine_type)
   DO UPDATE SET country_name=EXCLUDED.country_name,region_name=EXCLUDED.region_name,
     appellation_name=EXCLUDED.appellation_name,grape_names=EXCLUDED.grape_names,food_pairings=EXCLUDED.food_pairings
   RETURNING id INTO wid;

   -- If a previously removed profile is re-added with a new client ID, reuse
   -- the old vintage row and preserve its audit history. Never merge two active
   -- profiles silently or attach to an unrelated user.
   SELECT vv.id,vv.cave_app_key INTO natural_vintage_id,natural_app_key
   FROM public.cave_wine_vintages vv
   WHERE vv.user_id=u AND vv.wine_id=wid AND vv.vintage_year IS NOT DISTINCT FROM yr;
   SELECT vv.id INTO mapped_vintage_id FROM public.cave_wine_vintages vv
   WHERE vv.user_id=u AND vv.cave_app_key=k;
   IF natural_vintage_id IS NOT NULL AND mapped_vintage_id IS DISTINCT FROM natural_vintage_id THEN
     IF mapped_vintage_id IS NOT NULL OR (natural_app_key IS NOT NULL AND
       EXISTS(SELECT 1 FROM jsonb_array_elements(p_profiles) q WHERE q->>'id'=natural_app_key))
     THEN RAISE EXCEPTION 'Duplicate wine and vintage; choose the existing profile'; END IF;
     UPDATE public.cave_wine_vintages SET cave_app_key=k WHERE id=natural_vintage_id AND user_id=u;
   END IF;

   INSERT INTO public.cave_wine_vintages(user_id,wine_id,vintage_year,cave_app_key,
     drink_from_year,drink_to_year,description,tasting_notes,body,acidity,sweetness,tannin)
   VALUES(u,wid,yr,k,NULLIF(v->>'drinkFrom','0')::smallint,NULLIF(v->>'drinkTo','0')::smallint,
     nullif(v->>'description',''),ARRAY(SELECT jsonb_array_elements_text(coalesce(v->'notes','[]'::jsonb))),
     NULLIF(v->'profile'->>0,'0')::smallint,NULLIF(v->'profile'->>1,'0')::smallint,
     NULLIF(v->'profile'->>2,'0')::smallint,NULLIF(v->'profile'->>3,'0')::smallint)
   ON CONFLICT(user_id,cave_app_key) DO UPDATE SET
     wine_id=EXCLUDED.wine_id, vintage_year=EXCLUDED.vintage_year,
     drink_from_year=EXCLUDED.drink_from_year,drink_to_year=EXCLUDED.drink_to_year,
     description=EXCLUDED.description,tasting_notes=EXCLUDED.tasting_notes,body=EXCLUDED.body,
     acidity=EXCLUDED.acidity,sweetness=EXCLUDED.sweetness,tannin=EXCLUDED.tannin
   RETURNING id INTO vid;

   DELETE FROM public.cave_wine_grapes WHERE user_id=u AND wine_vintage_id=vid;
   INSERT INTO public.cave_wine_grapes(user_id,wine_vintage_id,grape_id,grape_name)
   SELECT u,vid,(SELECT g.id FROM public.cave_grapes g WHERE lower(g.name)=lower(btrim(x)) LIMIT 1),btrim(x)
   FROM (SELECT DISTINCT value AS x FROM jsonb_array_elements_text(coalesce(v->'grapes','[]'::jsonb))) a
   WHERE btrim(x)<>'' ON CONFLICT(wine_vintage_id,grape_name) DO NOTHING;

   IF coalesce(v->>'barcode','')<>'' THEN
     INSERT INTO public.cave_wine_barcodes(user_id,wine_id,wine_vintage_id,barcode)
     VALUES(u,wid,vid,btrim(v->>'barcode')) ON CONFLICT DO NOTHING;
   END IF;

   photo_path:=CASE WHEN starts_with(coalesce(v->>'photo',''),'cavephoto:') THEN substring(v->>'photo' FROM 11) ELSE NULL END;
   IF photo_path IS NOT NULL AND split_part(photo_path,'/',1)<>u::text THEN RAISE EXCEPTION 'Invalid photo ownership'; END IF;
   DELETE FROM public.cave_wine_photos WHERE user_id=u AND wine_vintage_id=vid AND photo_type='label'
     AND storage_path IS DISTINCT FROM photo_path;
   IF photo_path IS NOT NULL THEN
     INSERT INTO public.cave_wine_photos(user_id,wine_vintage_id,storage_path,photo_type)
       VALUES(u,vid,photo_path,'label') ON CONFLICT(storage_path) DO NOTHING;
   END IF;

   -- Store only selected source IDs, not bulk profiles or external scores.
   source_provider:=v->'external'->>'provider';
   source_id:=v->'external'->>'id';
   source_year:=NULLIF(v->'external'->>'vintage','')::smallint;
   IF source_provider IN ('wineapi','winevery','openfoodfacts') AND source_id IS NOT NULL AND length(source_id)<=160 THEN
     INSERT INTO public.cave_external_wine_refs(user_id,wine_vintage_id,provider,external_id,provider_vintage_year)
       VALUES(u,vid,source_provider,source_id,source_year)
       ON CONFLICT(wine_vintage_id,provider,external_id) DO UPDATE SET provider_vintage_year=EXCLUDED.provider_vintage_year;
   END IF;
 END LOOP;

 -- Zero old location rows or removed bottles, preserving the append-only
 -- stock history maintained by the existing cave_inventory_audit trigger.
 UPDATE public.cave_inventory i SET quantity=0
 FROM public.cave_wine_vintages vv
 WHERE i.user_id=u AND i.cellar_id=cid AND i.quantity<>0
   AND i.wine_vintage_id=vv.id AND vv.user_id=u AND vv.cave_app_key IS NOT NULL
   AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(p_state->'inventory') z
      WHERE z->>'id'=vv.cave_app_key AND coalesce(z->>'location','')=i.location);

 FOR e IN SELECT value FROM jsonb_array_elements(p_state->'inventory') LOOP
   k:=e->>'id';
   qty:=(e->>'qty')::integer;
   loc:=coalesce(e->>'location','');
   IF qty IS NULL OR qty NOT BETWEEN 0 AND 1000000 OR length(loc)>200 THEN RAISE EXCEPTION 'Invalid inventory quantity/location'; END IF;
   SELECT vv.id INTO STRICT vid FROM public.cave_wine_vintages vv WHERE vv.user_id=u AND vv.cave_app_key=k;
   SELECT value INTO v FROM jsonb_array_elements(p_profiles) WHERE value->>'id'=k;
   INSERT INTO public.cave_inventory(user_id,cellar_id,wine_vintage_id,location,quantity,purchase_price,notes)
     VALUES(u,cid,vid,loc,qty,NULLIF(v->>'price','0')::numeric,nullif(e->>'note',''))
     ON CONFLICT(cellar_id,wine_vintage_id,location) DO UPDATE SET quantity=EXCLUDED.quantity,
       purchase_price=EXCLUDED.purchase_price,notes=EXCLUDED.notes;
   new_rating:=NULLIF(e->>'rating','0')::numeric; new_note:=nullif(btrim(e->>'note'),'');
   IF new_rating IS NOT NULL OR new_note IS NOT NULL THEN
     INSERT INTO public.cave_wine_ratings(user_id,wine_vintage_id,rating,tasting_notes,cave_is_current)
       VALUES(u,vid,new_rating,new_note,true)
       ON CONFLICT(user_id,wine_vintage_id) WHERE cave_is_current DO UPDATE SET rating=EXCLUDED.rating,tasting_notes=EXCLUDED.tasting_notes
       WHERE cave_wine_ratings.rating IS DISTINCT FROM EXCLUDED.rating OR cave_wine_ratings.tasting_notes IS DISTINCT FROM EXCLUDED.tasting_notes;
   ELSE
     DELETE FROM public.cave_wine_ratings WHERE user_id=u AND wine_vintage_id=vid AND cave_is_current;
   END IF;
 END LOOP;

 -- Wishlist is an app-managed projection; only mapped vintages are touched.
 DELETE FROM public.cave_wishlist l USING public.cave_wine_vintages vv
   WHERE l.user_id=u AND l.wine_vintage_id=vv.id AND vv.user_id=u AND vv.cave_app_key IS NOT NULL
   AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements_text(p_state->'wishlist') x WHERE x=vv.cave_app_key);
 INSERT INTO public.cave_wishlist(user_id,wine_vintage_id)
 SELECT u,vv.id FROM public.cave_wine_vintages vv
 WHERE vv.user_id=u AND vv.cave_app_key IN (SELECT jsonb_array_elements_text(p_state->'wishlist'))
 ON CONFLICT(user_id,wine_vintage_id) DO NOTHING;

 -- Clean current ratings which were removed by a reset/import; historical audit stays.
 DELETE FROM public.cave_wine_ratings r USING public.cave_wine_vintages vv
 WHERE r.user_id=u AND r.wine_vintage_id=vv.id AND r.cave_is_current AND vv.user_id=u
 AND vv.cave_app_key IS NOT NULL AND NOT EXISTS (
   SELECT 1 FROM jsonb_array_elements(p_state->'inventory') x WHERE x->>'id'=vv.cave_app_key);

 UPDATE public.cave_app_state SET state=p_state,cellar_id=cid,revision=revision+1,updated_at=now()
 WHERE user_id=u RETURNING revision INTO current_revision;
 RETURN current_revision;
END;
$$;
REVOKE ALL ON FUNCTION public.cave_save_app_state(jsonb,jsonb,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.cave_save_app_state(jsonb,jsonb,integer) TO authenticated;
COMMIT;

SELECT relname,relrowsecurity FROM pg_class JOIN pg_namespace ON pg_class.relnamespace=pg_namespace.oid
WHERE nspname='public' AND relname='cave_app_state';

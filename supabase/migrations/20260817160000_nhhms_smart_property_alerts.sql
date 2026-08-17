-- NHHMS SMART PROPERTY ALERTS
-- Matches newly verified/available properties against each user's saved searches.

CREATE OR REPLACE FUNCTION public.nhhms_property_matches_saved_search(
  p_property_id uuid,
  p_criteria jsonb
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  p public.properties%ROWTYPE;
  estate_slug text;
  q text;
BEGIN
  SELECT * INTO p FROM public.properties WHERE id = p_property_id;
  IF NOT FOUND THEN RETURN false; END IF;

  IF p.verification_status::text <> 'verified' OR p.status::text <> 'available' THEN
    RETURN false;
  END IF;

  SELECT e.slug INTO estate_slug FROM public.estates e WHERE e.id = p.estate_id;

  q := NULLIF(trim(COALESCE(p_criteria->>'q', '')), '');
  IF q IS NOT NULL AND p.title NOT ILIKE '%' || q || '%' AND COALESCE(p.description, '') NOT ILIKE '%' || q || '%' THEN
    RETURN false;
  END IF;

  IF NULLIF(p_criteria->>'estate', '') IS NOT NULL AND estate_slug <> p_criteria->>'estate' THEN
    RETURN false;
  END IF;

  IF NULLIF(p_criteria->>'min', '') IS NOT NULL AND p.rent_kes < (p_criteria->>'min')::numeric THEN
    RETURN false;
  END IF;

  IF NULLIF(p_criteria->>'max', '') IS NOT NULL AND p.rent_kes > (p_criteria->>'max')::numeric THEN
    RETURN false;
  END IF;

  IF NULLIF(p_criteria->>'type', '') IS NOT NULL AND p.house_type::text <> p_criteria->>'type' THEN
    RETURN false;
  END IF;

  IF NULLIF(p_criteria->>'br', '') IS NOT NULL AND p.bedrooms < (p_criteria->>'br')::integer THEN
    RETURN false;
  END IF;

  IF COALESCE((p_criteria->>'parking')::boolean, false) AND NOT p.has_parking THEN
    RETURN false;
  END IF;

  IF COALESCE((p_criteria->>'internet')::boolean, false) AND NOT p.has_internet THEN
    RETURN false;
  END IF;

  RETURN true;
EXCEPTION WHEN OTHERS THEN
  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION public.nhhms_notify_saved_search_matches()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  saved record;
  property_name text;
  property_estate text;
BEGIN
  IF NEW.verification_status::text <> 'verified' OR NEW.status::text <> 'available' THEN
    RETURN NEW;
  END IF;

  SELECT NEW.title, e.name INTO property_name, property_estate
  FROM public.estates e WHERE e.id = NEW.estate_id;

  FOR saved IN
    SELECT id, user_id, name, criteria
    FROM public.saved_searches
    WHERE alerts_enabled = true
  LOOP
    IF public.nhhms_property_matches_saved_search(NEW.id, saved.criteria) THEN
      IF NOT EXISTS (
        SELECT 1 FROM public.notifications n
        WHERE n.user_id = saved.user_id
          AND n.kind = 'property_alert'
          AND n.link = '/property/' || NEW.id::text
      ) THEN
        INSERT INTO public.notifications (user_id, kind, title, body, link)
        VALUES (
          saved.user_id,
          'property_alert',
          'New home matches your saved search',
          property_name || COALESCE(' · ' || property_estate, '') || ' is now available and verified.',
          '/property/' || NEW.id::text
        );
      END IF;

      UPDATE public.saved_searches
      SET last_alerted_at = now(), updated_at = now()
      WHERE id = saved.id;
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_nhhms_saved_search_property_alert ON public.properties;
CREATE TRIGGER trg_nhhms_saved_search_property_alert
AFTER INSERT OR UPDATE OF verification_status, status ON public.properties
FOR EACH ROW
EXECUTE FUNCTION public.nhhms_notify_saved_search_matches();

CREATE INDEX IF NOT EXISTS idx_saved_searches_alerts_enabled
ON public.saved_searches(alerts_enabled)
WHERE alerts_enabled = true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'saved_searches'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.saved_searches;
  END IF;
END
$$;

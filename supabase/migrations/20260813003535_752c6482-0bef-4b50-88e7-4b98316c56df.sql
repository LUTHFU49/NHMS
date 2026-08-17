CREATE OR REPLACE FUNCTION public.tg_booking_notify()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  l_user uuid;
  p_title text;
  r_name text;
BEGIN
  SELECT l.user_id, p.title INTO l_user, p_title
  FROM public.properties p JOIN public.landlords l ON l.id = p.landlord_id
  WHERE p.id = NEW.property_id;

  IF TG_OP = 'INSERT' THEN
    SELECT full_name INTO r_name FROM public.profiles WHERE id = NEW.requester_id;
    IF l_user IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, kind, title, body, link)
      VALUES (
        l_user,
        'booking_requested',
        'New viewing request',
        COALESCE(NULLIF(r_name, ''), 'A tenant') || ' requested to view "' || COALESCE(p_title, 'your property') || '". Contact: ' || NEW.contact_phone,
        '/dashboard/landlord'
      );
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.notifications (user_id, kind, title, body, link)
    VALUES (
      NEW.requester_id,
      'booking_' || NEW.status::text,
      'Viewing request ' || REPLACE(NEW.status::text, '_', ' '),
      'Your viewing request for "' || COALESCE(p_title, 'a property') || '" is now ' || REPLACE(NEW.status::text, '_', ' ') || '.',
      '/dashboard/bookings'
    );
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_bookings_notify_insert ON public.bookings;
CREATE TRIGGER trg_bookings_notify_insert
AFTER INSERT ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.tg_booking_notify();

DROP TRIGGER IF EXISTS trg_bookings_notify_update ON public.bookings;
CREATE TRIGGER trg_bookings_notify_update
AFTER UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.tg_booking_notify();
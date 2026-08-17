-- NHHMS verification workflow notifications.
-- No new tables. Notifies the owning landlord when an admin changes
-- property or landlord verification state.

CREATE OR REPLACE FUNCTION public.notify_verification_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  owner_id uuid;
  property_title text;
BEGIN
  IF TG_TABLE_NAME = 'properties' AND NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
    SELECT l.user_id, p.title
      INTO owner_id, property_title
      FROM public.properties p
      JOIN public.landlords l ON l.id = p.landlord_id
     WHERE p.id = NEW.id;

    IF owner_id IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, kind, title, body, link)
      VALUES (
        owner_id,
        'verification',
        CASE NEW.verification_status::text
          WHEN 'verified' THEN 'Property verified'
          WHEN 'rejected' THEN 'Property verification needs attention'
          WHEN 'pending' THEN 'Property submitted for verification'
          ELSE 'Property verification updated'
        END,
        CASE NEW.verification_status::text
          WHEN 'verified' THEN COALESCE(property_title, 'Your property') || ' has been verified by NHHMS and is eligible for public discovery.'
          WHEN 'rejected' THEN COALESCE(property_title, 'Your property') || ' was not approved. Review the listing details and submit it again after making corrections.'
          WHEN 'pending' THEN COALESCE(property_title, 'Your property') || ' has been submitted and is now awaiting NHHMS verification.'
          ELSE 'The verification status for ' || COALESCE(property_title, 'your property') || ' has changed.'
        END,
        '/dashboard/landlord'
      );
    END IF;
  END IF;

  IF TG_TABLE_NAME = 'landlords' AND NEW.verified IS DISTINCT FROM OLD.verified THEN
    IF NEW.verified THEN
      INSERT INTO public.notifications (user_id, kind, title, body, link)
      VALUES (NEW.user_id, 'verification', 'Landlord verified', 'Your NHHMS landlord account has been verified. You can now build trust with house hunters using your verified status.', '/dashboard/landlord');
    ELSE
      INSERT INTO public.notifications (user_id, kind, title, body, link)
      VALUES (NEW.user_id, 'verification', 'Landlord verification updated', 'Your NHHMS landlord verification status has changed. Review your account for more information.', '/dashboard/landlord');
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_property_verification ON public.properties;
CREATE TRIGGER trg_notify_property_verification
AFTER UPDATE OF verification_status ON public.properties
FOR EACH ROW
EXECUTE FUNCTION public.notify_verification_change();

DROP TRIGGER IF EXISTS trg_notify_landlord_verification ON public.landlords;
CREATE TRIGGER trg_notify_landlord_verification
AFTER UPDATE OF verified ON public.landlords
FOR EACH ROW
EXECUTE FUNCTION public.notify_verification_change();

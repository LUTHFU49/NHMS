-- NHHMS business-action security hardening.
-- Privileged state changes are enforced in PostgreSQL, not only in the UI.

CREATE OR REPLACE FUNCTION public.request_property_viewing(
  p_property_id uuid,
  p_contact_phone text,
  p_message text DEFAULT NULL,
  p_scheduled_at timestamptz DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_booking_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF length(trim(coalesce(p_contact_phone, ''))) < 7 THEN
    RAISE EXCEPTION 'A valid contact phone is required';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.properties p
    WHERE p.id = p_property_id
      AND p.deleted_at IS NULL
      AND p.status = 'available'
      AND p.verification_status = 'verified'
  ) THEN
    RAISE EXCEPTION 'This property is not currently available for viewing requests';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.property_id = p_property_id
      AND b.requester_id = auth.uid()
      AND b.status IN ('requested', 'approved')
  ) THEN
    RAISE EXCEPTION 'You already have an active viewing request for this property';
  END IF;

  INSERT INTO public.bookings (
    property_id,
    requester_id,
    contact_phone,
    message,
    scheduled_at,
    status
  ) VALUES (
    p_property_id,
    auth.uid(),
    trim(p_contact_phone),
    NULLIF(trim(coalesce(p_message, '')), ''),
    p_scheduled_at,
    'requested'
  )
  RETURNING id INTO new_booking_id;

  RETURN new_booking_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.landlord_update_booking_status(
  p_booking_id uuid,
  p_new_status public.booking_status
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_status public.booking_status;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT b.status INTO current_status
  FROM public.bookings b
  JOIN public.properties p ON p.id = b.property_id
  JOIN public.landlords l ON l.id = p.landlord_id
  WHERE b.id = p_booking_id
    AND l.user_id = auth.uid()
  FOR UPDATE;

  IF current_status IS NULL THEN
    RAISE EXCEPTION 'Booking not found or you do not own its property';
  END IF;

  IF NOT (
    (current_status = 'requested' AND p_new_status IN ('approved', 'cancelled')) OR
    (current_status = 'approved' AND p_new_status IN ('completed', 'cancelled', 'no_show'))
  ) THEN
    RAISE EXCEPTION 'Invalid booking status transition';
  END IF;

  UPDATE public.bookings
  SET status = p_new_status,
      updated_at = now()
  WHERE id = p_booking_id;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_landlord_verification(
  p_landlord_id uuid,
  p_verified boolean
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  UPDATE public.landlords
  SET verified = p_verified,
      updated_at = now()
  WHERE id = p_landlord_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Landlord not found';
  END IF;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_property_verification(
  p_property_id uuid,
  p_approve boolean,
  p_notes text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  next_status public.verification_status;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  next_status := CASE WHEN p_approve THEN 'verified'::public.verification_status ELSE 'rejected'::public.verification_status END;

  UPDATE public.properties
  SET verification_status = next_status,
      status = CASE WHEN p_approve THEN 'available'::public.property_status ELSE 'draft'::public.property_status END,
      verified_at = CASE WHEN p_approve THEN now() ELSE NULL END,
      verified_by = CASE WHEN p_approve THEN auth.uid() ELSE NULL END,
      updated_at = now()
  WHERE id = p_property_id
    AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Property not found';
  END IF;

  INSERT INTO public.verifications (
    property_id,
    inspector_id,
    status,
    notes,
    inspected_at
  ) VALUES (
    p_property_id,
    auth.uid(),
    next_status,
    NULLIF(trim(coalesce(p_notes, '')), ''),
    now()
  );

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.request_property_viewing(uuid, text, text, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_property_viewing(uuid, text, text, timestamptz) TO authenticated;

REVOKE ALL ON FUNCTION public.landlord_update_booking_status(uuid, public.booking_status) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.landlord_update_booking_status(uuid, public.booking_status) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_set_landlord_verification(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_landlord_verification(uuid, boolean) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_set_property_verification(uuid, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_property_verification(uuid, boolean, text) TO authenticated;

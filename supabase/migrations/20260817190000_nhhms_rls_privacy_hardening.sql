-- NHHMS RLS + privacy hardening.
-- Tightens direct client mutations so privileged/business state changes
-- must go through server-side RPCs. Existing tables are preserved.

-- 1) Bookings: clients must not directly mutate booking state.
-- Viewing creation uses request_property_viewing(); landlord actions use
-- landlord_update_booking_status(). Service-role callbacks remain unaffected.
DROP POLICY IF EXISTS "bookings_update" ON public.bookings;

CREATE POLICY "bookings_requester_cancel"
ON public.bookings
FOR UPDATE
TO authenticated
USING (requester_id = auth.uid() AND status IN ('requested','approved'))
WITH CHECK (requester_id = auth.uid() AND status = 'cancelled');

-- 2) Add a safe requester cancellation RPC.
CREATE OR REPLACE FUNCTION public.requester_cancel_booking(p_booking_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.bookings
  SET status = 'cancelled', updated_at = now()
  WHERE id = p_booking_id
    AND requester_id = auth.uid()
    AND status IN ('requested','approved');

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found or cannot be cancelled';
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.requester_cancel_booking(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.requester_cancel_booking(uuid) TO authenticated;

-- 3) Payments: clients may create a pending payment record, but cannot
-- directly alter provider status, receipt, provider reference or failure data.
DROP POLICY IF EXISTS payments_own_insert ON public.payments;
CREATE POLICY payments_own_insert
ON public.payments
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND status = 'pending'
  AND method = 'mpesa'
  AND amount_kes > 0
  AND phone IS NOT NULL
  AND length(trim(phone)) >= 7
  AND (booking_id IS NULL OR EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = payments.booking_id
      AND b.requester_id = auth.uid()
      AND b.status IN ('requested','approved')
  ))
  AND (property_id IS NULL OR EXISTS (
    SELECT 1 FROM public.properties p
    WHERE p.id = payments.property_id
      AND p.deleted_at IS NULL
  ))
);

-- No authenticated UPDATE policy is intentionally created for payments.
-- Daraja/server-side callbacks must use service_role to finalize payments.

-- 4) Audit log privacy: clients can create their own entries, but cannot
-- update/delete audit history. Existing admin/auditor read access remains.
DROP POLICY IF EXISTS "audit_insert_own" ON public.audit_logs;
CREATE POLICY "audit_insert_own"
ON public.audit_logs
FOR INSERT
TO authenticated
WITH CHECK (actor_id = auth.uid());

DROP POLICY IF EXISTS "audit_update_own" ON public.audit_logs;
DROP POLICY IF EXISTS "audit_delete_own" ON public.audit_logs;

-- 5) Explicitly revoke table-level mutation privileges that could otherwise
-- bypass the RLS intent through accidental future policies.
REVOKE UPDATE ON public.payments FROM authenticated;
REVOKE DELETE ON public.payments FROM authenticated;
REVOKE UPDATE ON public.audit_logs FROM authenticated;
REVOKE DELETE ON public.audit_logs FROM authenticated;

-- 6) Keep only intended direct booking UPDATE access for cancellation.
-- Other booking transitions remain RPC-only.
GRANT UPDATE ON public.bookings TO authenticated;

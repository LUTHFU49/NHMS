-- NHHMS production security hardening: account status + server-side admin moderation.
-- Safe extension of the existing profiles table; no existing tables are replaced.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_status text NOT NULL DEFAULT 'active'
  CHECK (account_status IN ('active', 'suspended'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS status_reason text;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS status_changed_at timestamptz;

CREATE INDEX IF NOT EXISTS profiles_account_status_idx
  ON public.profiles(account_status);

-- Prevent a normal user from changing their own moderation status from the client.
CREATE OR REPLACE FUNCTION public.prevent_self_account_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.account_status IS DISTINCT FROM NEW.account_status
     AND NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Only NHHMS administrators can change account status';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_self_account_status_change ON public.profiles;
CREATE TRIGGER trg_prevent_self_account_status_change
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.prevent_self_account_status_change();

-- Explicit admin update policy. Existing self-update policy remains for normal profile edits.
DROP POLICY IF EXISTS profiles_admin_update ON public.profiles;
CREATE POLICY profiles_admin_update
ON public.profiles
FOR UPDATE TO authenticated
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- Server-side moderation endpoint. The browser never receives a service-role key.
CREATE OR REPLACE FUNCTION public.admin_set_account_status(
  target_user_id uuid,
  new_status text,
  reason text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller uuid := auth.uid();
  target_is_super_admin boolean;
  target_is_admin boolean;
BEGIN
  IF caller IS NULL OR NOT public.is_admin(caller) THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  IF target_user_id = caller THEN
    RAISE EXCEPTION 'Administrators cannot suspend their own account';
  END IF;

  IF new_status NOT IN ('active', 'suspended') THEN
    RAISE EXCEPTION 'Invalid account status';
  END IF;

  SELECT public.has_role(target_user_id, 'super_admin'::app_role),
         public.is_admin(target_user_id)
    INTO target_is_super_admin, target_is_admin;

  -- Regional admins cannot suspend or reactivate another administrator.
  IF target_is_admin AND NOT public.has_role(caller, 'super_admin'::app_role) THEN
    RAISE EXCEPTION 'Only Super Admins can change an administrator account';
  END IF;

  UPDATE public.profiles
  SET account_status = new_status,
      status_reason = NULLIF(trim(reason), ''),
      status_changed_at = now(),
      updated_at = now()
  WHERE id = target_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile not found';
  END IF;

  INSERT INTO public.audit_logs (
    actor_id, entity_type, entity_id, action, previous, new_value
  )
  VALUES (
    caller,
    'profile',
    target_user_id,
    CASE WHEN new_status = 'suspended' THEN 'account_suspended' ELSE 'account_reactivated' END,
    jsonb_build_object('account_status', CASE WHEN new_status = 'suspended' THEN 'active' ELSE 'suspended' END),
    jsonb_build_object('account_status', new_status, 'reason', NULLIF(trim(reason), ''))
  );

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_account_status(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_account_status(uuid, text, text) TO authenticated;


-- Drop SECURITY DEFINER from non-critical trigger fns (they only run in triggers)
ALTER FUNCTION public.tg_set_updated_at() SECURITY INVOKER;
ALTER FUNCTION public.gen_house_code() SECURITY INVOKER;

-- For has_role/is_admin/handle_new_user (must be SECURITY DEFINER), revoke public execute
REVOKE EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.is_admin(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

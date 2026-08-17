CREATE POLICY "user_roles_self_claim_business_role"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid() AND role IN ('landlord'::app_role, 'house_hunter'::app_role));

GRANT INSERT ON public.user_roles TO authenticated;
-- FAVORITES
CREATE TABLE public.favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, property_id)
);
GRANT SELECT, INSERT, DELETE ON public.favorites TO authenticated;
GRANT ALL ON public.favorites TO service_role;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY favorites_own_read ON public.favorites FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY favorites_own_insert ON public.favorites FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY favorites_own_delete ON public.favorites FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE INDEX idx_favorites_user ON public.favorites(user_id);

-- SAVED SEARCHES
CREATE TABLE public.saved_searches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  criteria jsonb NOT NULL DEFAULT '{}'::jsonb,
  alerts_enabled boolean NOT NULL DEFAULT true,
  last_alerted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_searches TO authenticated;
GRANT ALL ON public.saved_searches TO service_role;
ALTER TABLE public.saved_searches ENABLE ROW LEVEL SECURITY;
CREATE POLICY saved_searches_own_all ON public.saved_searches FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE INDEX idx_saved_searches_user ON public.saved_searches(user_id);
CREATE TRIGGER trg_saved_searches_updated BEFORE UPDATE ON public.saved_searches
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- NOTIFICATIONS
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'general',
  title text NOT NULL,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY notifications_own_read ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY notifications_own_update ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY notifications_own_delete ON public.notifications FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, read_at);

-- PAYMENTS
DO $$ BEGIN
  CREATE TYPE public.payment_status AS ENUM ('pending','completed','failed','refunded','cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  property_id uuid REFERENCES public.properties(id) ON DELETE SET NULL,
  purpose text NOT NULL DEFAULT 'viewing_fee',
  amount_kes numeric NOT NULL,
  phone text NOT NULL,
  method text NOT NULL DEFAULT 'mpesa',
  status public.payment_status NOT NULL DEFAULT 'pending',
  provider_ref text,
  receipt_number text,
  failure_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY payments_read ON public.payments FOR SELECT TO authenticated USING (
  user_id = auth.uid()
  OR public.is_admin(auth.uid())
  OR public.has_role(auth.uid(), 'auditor')
  OR EXISTS (
    SELECT 1 FROM public.properties p
    JOIN public.landlords l ON l.id = p.landlord_id
    WHERE p.id = payments.property_id AND l.user_id = auth.uid()
  )
);
CREATE POLICY payments_own_insert ON public.payments FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pending');
CREATE INDEX idx_payments_user ON public.payments(user_id);
CREATE INDEX idx_payments_property ON public.payments(property_id);
CREATE TRIGGER trg_payments_updated BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- PERFORMANCE INDEXES ON EXISTING TABLES
CREATE INDEX IF NOT EXISTS idx_properties_browse ON public.properties(verification_status, status, rent_kes);
CREATE INDEX IF NOT EXISTS idx_properties_estate ON public.properties(estate_id);
CREATE INDEX IF NOT EXISTS idx_properties_type ON public.properties(house_type);
CREATE INDEX IF NOT EXISTS idx_bookings_property ON public.bookings(property_id);
CREATE INDEX IF NOT EXISTS idx_bookings_requester ON public.bookings(requester_id);
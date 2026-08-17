
-- Roles enum
CREATE TYPE public.app_role AS ENUM ('super_admin','regional_admin','landlord','house_hunter','tenant','auditor');
CREATE TYPE public.property_status AS ENUM ('draft','pending_verification','available','occupied','archived');
CREATE TYPE public.verification_status AS ENUM ('unverified','pending','verified','rejected');
CREATE TYPE public.booking_status AS ENUM ('requested','approved','cancelled','completed','no_show');
CREATE TYPE public.house_type AS ENUM ('bedsitter','single_room','studio','one_bedroom','two_bedroom','three_bedroom','four_bedroom_plus','maisonette','bungalow','other');

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_self_read" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles_self_insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_self_update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- User roles table (separate table — never on profiles)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role); $$;

CREATE OR REPLACE FUNCTION public.is_admin(_user_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('super_admin','regional_admin')); $$;

CREATE POLICY "user_roles_self_read" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin(auth.uid()));
CREATE POLICY "user_roles_admin_manage" ON public.user_roles FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

-- Estates
CREATE TABLE public.estates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  county TEXT NOT NULL DEFAULT 'Nyeri',
  description TEXT,
  center_lat NUMERIC(9,6),
  center_lng NUMERIC(9,6),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.estates TO anon, authenticated;
GRANT ALL ON public.estates TO service_role;
ALTER TABLE public.estates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "estates_public_read" ON public.estates FOR SELECT USING (is_active = TRUE);
CREATE POLICY "estates_admin_manage" ON public.estates FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

INSERT INTO public.estates (name, slug, description, center_lat, center_lng) VALUES
  ('King''ong''o','kingongo','Residential estate on the western side of Nyeri town.', -0.4090, 36.9430),
  ('Ruring''u','ruringu','Vibrant estate close to Nyeri town CBD.', -0.4300, 36.9600),
  ('Majengo','majengo','Central estate popular with young professionals.', -0.4200, 36.9500),
  ('Skuta','skuta','Quiet residential area near the ring road.', -0.4150, 36.9550),
  ('Kamakwa','kamakwa','Growing residential estate east of Nyeri town.', -0.4050, 36.9700),
  ('Nyeri Town','nyeri-town','Central business district and surroundings.', -0.4246, 36.9500);

-- Landlord profiles
CREATE TABLE public.landlords (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  business_name TEXT,
  id_number TEXT,
  kra_pin TEXT,
  payout_phone TEXT,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.landlords TO authenticated;
GRANT ALL ON public.landlords TO service_role;
ALTER TABLE public.landlords ENABLE ROW LEVEL SECURITY;
CREATE POLICY "landlords_owner_read" ON public.landlords FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin(auth.uid()));
CREATE POLICY "landlords_owner_upsert" ON public.landlords FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "landlords_owner_update" ON public.landlords FOR UPDATE TO authenticated USING (user_id = auth.uid() OR public.is_admin(auth.uid()));

-- House hunters
CREATE TABLE public.house_hunters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  region TEXT,
  commission_rate NUMERIC(5,2) NOT NULL DEFAULT 5.00,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.house_hunters TO authenticated;
GRANT ALL ON public.house_hunters TO service_role;
ALTER TABLE public.house_hunters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hunters_self_read" ON public.house_hunters FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin(auth.uid()));
CREATE POLICY "hunters_self_upsert" ON public.house_hunters FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "hunters_admin_update" ON public.house_hunters FOR UPDATE TO authenticated USING (user_id = auth.uid() OR public.is_admin(auth.uid()));

-- Properties
CREATE TABLE public.properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  house_code TEXT NOT NULL UNIQUE,
  house_number TEXT,
  landlord_id UUID NOT NULL REFERENCES public.landlords(id) ON DELETE RESTRICT,
  estate_id UUID NOT NULL REFERENCES public.estates(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT,
  house_type public.house_type NOT NULL,
  bedrooms SMALLINT NOT NULL DEFAULT 0 CHECK (bedrooms >= 0 AND bedrooms <= 20),
  bathrooms SMALLINT NOT NULL DEFAULT 0 CHECK (bathrooms >= 0 AND bathrooms <= 20),
  rent_kes NUMERIC(12,2) NOT NULL CHECK (rent_kes >= 0),
  deposit_kes NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (deposit_kes >= 0),
  service_charge_kes NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (service_charge_kes >= 0),
  lat NUMERIC(9,6),
  lng NUMERIC(9,6),
  water_reliability SMALLINT NOT NULL DEFAULT 3 CHECK (water_reliability BETWEEN 1 AND 5),
  has_electricity BOOLEAN NOT NULL DEFAULT TRUE,
  has_internet BOOLEAN NOT NULL DEFAULT FALSE,
  has_parking BOOLEAN NOT NULL DEFAULT FALSE,
  security_features TEXT[] NOT NULL DEFAULT '{}',
  cover_image_url TEXT,
  video_url TEXT,
  status public.property_status NOT NULL DEFAULT 'draft',
  verification_status public.verification_status NOT NULL DEFAULT 'unverified',
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (estate_id, house_number, landlord_id)
);
CREATE INDEX properties_estate_idx ON public.properties(estate_id) WHERE deleted_at IS NULL;
CREATE INDEX properties_status_idx ON public.properties(status) WHERE deleted_at IS NULL;
CREATE INDEX properties_verified_idx ON public.properties(verification_status);
CREATE INDEX properties_rent_idx ON public.properties(rent_kes);

GRANT SELECT, INSERT, UPDATE ON public.properties TO authenticated;
GRANT SELECT ON public.properties TO anon;
GRANT ALL ON public.properties TO service_role;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;

-- Public: only verified + available + not deleted
CREATE POLICY "properties_public_read" ON public.properties FOR SELECT
  USING (deleted_at IS NULL AND verification_status = 'verified' AND status = 'available');

-- Landlord: read/update own (any status)
CREATE POLICY "properties_landlord_read_own" ON public.properties FOR SELECT TO authenticated
  USING (landlord_id IN (SELECT id FROM public.landlords WHERE user_id = auth.uid()) OR public.is_admin(auth.uid()) OR public.has_role(auth.uid(),'auditor'));
CREATE POLICY "properties_landlord_insert" ON public.properties FOR INSERT TO authenticated
  WITH CHECK (landlord_id IN (SELECT id FROM public.landlords WHERE user_id = auth.uid()));
CREATE POLICY "properties_landlord_update" ON public.properties FOR UPDATE TO authenticated
  USING (landlord_id IN (SELECT id FROM public.landlords WHERE user_id = auth.uid()) OR public.is_admin(auth.uid()));

-- Property images
CREATE TABLE public.property_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  caption TEXT,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX property_images_prop_idx ON public.property_images(property_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.property_images TO authenticated;
GRANT SELECT ON public.property_images TO anon;
GRANT ALL ON public.property_images TO service_role;
ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "prop_images_public_read" ON public.property_images FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.deleted_at IS NULL AND p.verification_status = 'verified' AND p.status = 'available'));
CREATE POLICY "prop_images_owner_all" ON public.property_images FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p JOIN public.landlords l ON l.id = p.landlord_id WHERE p.id = property_id AND (l.user_id = auth.uid() OR public.is_admin(auth.uid()))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p JOIN public.landlords l ON l.id = p.landlord_id WHERE p.id = property_id AND (l.user_id = auth.uid() OR public.is_admin(auth.uid()))));

-- Verifications
CREATE TABLE public.verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  inspector_id UUID NOT NULL REFERENCES auth.users(id),
  status public.verification_status NOT NULL,
  notes TEXT,
  photos TEXT[] NOT NULL DEFAULT '{}',
  inspected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX verifications_prop_idx ON public.verifications(property_id);
GRANT SELECT, INSERT ON public.verifications TO authenticated;
GRANT ALL ON public.verifications TO service_role;
ALTER TABLE public.verifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "verifications_read" ON public.verifications FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()) OR public.has_role(auth.uid(),'auditor') OR inspector_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.properties p JOIN public.landlords l ON l.id=p.landlord_id WHERE p.id=property_id AND l.user_id=auth.uid()));
CREATE POLICY "verifications_insert" ON public.verifications FOR INSERT TO authenticated
  WITH CHECK (public.is_admin(auth.uid()) AND inspector_id = auth.uid());

-- Bookings
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  hunter_id UUID REFERENCES auth.users(id),
  requester_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  contact_phone TEXT NOT NULL,
  message TEXT,
  scheduled_at TIMESTAMPTZ,
  status public.booking_status NOT NULL DEFAULT 'requested',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX bookings_requester_idx ON public.bookings(requester_id);
CREATE INDEX bookings_property_idx ON public.bookings(property_id);
GRANT SELECT, INSERT, UPDATE ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bookings_read" ON public.bookings FOR SELECT TO authenticated
  USING (requester_id = auth.uid() OR hunter_id = auth.uid() OR public.is_admin(auth.uid()) OR public.has_role(auth.uid(),'auditor')
    OR EXISTS (SELECT 1 FROM public.properties p JOIN public.landlords l ON l.id=p.landlord_id WHERE p.id=property_id AND l.user_id=auth.uid()));
CREATE POLICY "bookings_insert" ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (requester_id = auth.uid());
CREATE POLICY "bookings_update" ON public.bookings FOR UPDATE TO authenticated
  USING (requester_id = auth.uid() OR public.is_admin(auth.uid())
    OR EXISTS (SELECT 1 FROM public.properties p JOIN public.landlords l ON l.id=p.landlord_id WHERE p.id=property_id AND l.user_id=auth.uid()));

-- Audit log
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id),
  entity_type TEXT NOT NULL,
  entity_id UUID,
  action TEXT NOT NULL,
  previous JSONB,
  new_value JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX audit_entity_idx ON public.audit_logs(entity_type, entity_id);
CREATE INDEX audit_actor_idx ON public.audit_logs(actor_id);
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_admin_read" ON public.audit_logs FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()) OR public.has_role(auth.uid(),'auditor'));
CREATE POLICY "audit_insert_own" ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid());

-- updated_at helper
CREATE OR REPLACE FUNCTION public.tg_set_updated_at() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE TRIGGER trg_landlords_updated BEFORE UPDATE ON public.landlords FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE TRIGGER trg_properties_updated BEFORE UPDATE ON public.properties FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE TRIGGER trg_bookings_updated BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- Auto profile + default role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name) VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name',''));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'tenant') ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- House code auto-generator (NYE-<estate_slug_upper>-#####)
CREATE OR REPLACE FUNCTION public.gen_house_code() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE eslug TEXT; n INT;
BEGIN
  IF NEW.house_code IS NULL OR NEW.house_code = '' THEN
    SELECT slug INTO eslug FROM public.estates WHERE id = NEW.estate_id;
    n := floor(random()*90000 + 10000)::INT;
    NEW.house_code := 'NYE-' || UPPER(REPLACE(eslug,'-','')) || '-' || n::TEXT;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_properties_code BEFORE INSERT ON public.properties
  FOR EACH ROW EXECUTE FUNCTION public.gen_house_code();

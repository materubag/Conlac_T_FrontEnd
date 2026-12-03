-- Local PostgreSQL only: Supabase Auth lives in a separate service/database.
-- auth.users here is the minimal compatibility table (id only), not an identity
-- provider. Keep its ID references in sync when local staff profiles are created.
CREATE OR REPLACE FUNCTION public.local_profile_identity_reference()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO auth.users(id) VALUES (NEW.id) ON CONFLICT(id) DO NOTHING;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_local_profile_identity_reference ON public.profiles;
CREATE TRIGGER trg_local_profile_identity_reference
  BEFORE INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.local_profile_identity_reference();

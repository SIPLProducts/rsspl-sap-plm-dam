-- One-time setup on the QAS database (safe to run again).
-- Adds the applied-release log the app uses to apply each configuration release once.
-- It changes no API settings, SAP systems, middleware settings or users.
-- Run the whole file as the QAS database owner. Failure rolls back this setup.
BEGIN;

-- Reuse QAS's existing app_role enum and user_roles assignments; do not seed roles.
-- SECURITY DEFINER avoids recursive user_roles RLS. A fixed, empty search path
-- and fully qualified references prevent object-name substitution.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $has_role$
  SELECT COALESCE(
    auth.uid() IS NOT NULL
    AND _user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.user_roles AS ur
      WHERE ur.user_id = _user_id AND ur.role = _role
    ),
    false
  );
$has_role$;

REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE TABLE IF NOT EXISTS public.sap_config_releases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  release_id text NOT NULL,
  generated_at timestamptz NOT NULL,
  source text NOT NULL DEFAULT '',
  origin text NOT NULL DEFAULT 'bundled',
  inserted_count integer NOT NULL DEFAULT 0,
  updated_count integer NOT NULL DEFAULT 0,
  applied_by uuid DEFAULT auth.uid(),
  applied_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sap_config_releases_generated_at_idx ON public.sap_config_releases (generated_at DESC);
REVOKE ALL ON public.sap_config_releases FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.sap_config_releases TO authenticated;
GRANT ALL ON public.sap_config_releases TO service_role;
ALTER TABLE public.sap_config_releases ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Staff read sap_config_releases" ON public.sap_config_releases;
CREATE POLICY "Staff read sap_config_releases" ON public.sap_config_releases
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'user'::public.app_role));
DROP POLICY IF EXISTS "Admins insert sap_config_releases" ON public.sap_config_releases;
CREATE POLICY "Admins insert sap_config_releases" ON public.sap_config_releases
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) AND applied_by = auth.uid());
NOTIFY pgrst, 'reload schema';
COMMIT;

-- Read-only structural verification (run separately after setup).
-- A SQL-editor owner bypasses RLS: catalog output/dummy false alone does NOT
-- prove admin/user access. Verify access using actual authenticated sessions.
-- SELECT pg_get_functiondef('public.has_role(uuid, public.app_role)'::regprocedure);
-- SELECT relrowsecurity FROM pg_class WHERE oid = 'public.sap_config_releases'::regclass;
-- SELECT policyname, cmd, roles, qual, with_check FROM pg_policies
-- WHERE schemaname = 'public' AND tablename = 'sap_config_releases';
-- SELECT has_table_privilege('anon', 'public.sap_config_releases', 'SELECT') AS anon_read,
--        has_table_privilege('authenticated', 'public.sap_config_releases', 'SELECT') AS signed_in_read,
--        has_table_privilege('authenticated', 'public.sap_config_releases', 'INSERT') AS signed_in_insert;
-- In an authenticated session these read-only queries exercise the current role:
-- SELECT auth.uid() AS caller, public.has_role(auth.uid(), 'admin'::public.app_role) AS is_admin,
--        public.has_role(auth.uid(), 'user'::public.app_role) AS is_user,
--        public.has_role('00000000-0000-0000-0000-000000000000'::uuid, 'admin'::public.app_role) AS other_user_denied;
-- SELECT release_id, applied_at FROM public.sap_config_releases ORDER BY applied_at DESC LIMIT 10;

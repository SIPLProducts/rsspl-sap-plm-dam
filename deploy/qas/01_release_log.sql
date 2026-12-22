-- One-time setup on the QAS database (safe to run again).
-- Adds the applied-release log the app uses to apply each configuration release once.
-- It changes no API settings, SAP systems, middleware settings or users.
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
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
NOTIFY pgrst, 'reload schema';

CREATE TABLE public.sap_config_releases (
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
CREATE INDEX sap_config_releases_generated_at_idx ON public.sap_config_releases (generated_at DESC);
GRANT SELECT, INSERT ON public.sap_config_releases TO authenticated;
GRANT ALL ON public.sap_config_releases TO service_role;
ALTER TABLE public.sap_config_releases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read sap_config_releases" ON public.sap_config_releases
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'user'::public.app_role));
CREATE POLICY "Admins insert sap_config_releases" ON public.sap_config_releases
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
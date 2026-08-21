CREATE TABLE public.sap_systems (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  environment text NOT NULL DEFAULT 'DEV',
  base_url text NOT NULL DEFAULT '',
  sap_client text NOT NULL DEFAULT '',
  username text NOT NULL DEFAULT '',
  password text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sap_systems TO anon, authenticated;
GRANT ALL ON public.sap_systems TO service_role;
ALTER TABLE public.sap_systems ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can read sap_systems" ON public.sap_systems FOR SELECT USING (true);
CREATE POLICY "Public can insert sap_systems" ON public.sap_systems FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update sap_systems" ON public.sap_systems FOR UPDATE USING (true);
CREATE POLICY "Public can delete sap_systems" ON public.sap_systems FOR DELETE USING (true);
CREATE TRIGGER update_sap_systems_updated_at BEFORE UPDATE ON public.sap_systems FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.sap_middleware_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_mode text NOT NULL DEFAULT 'Via Proxy Server',
  deployment_mode text NOT NULL DEFAULT 'Local',
  middleware_port text NOT NULL DEFAULT '3008',
  middleware_url text NOT NULL DEFAULT '',
  proxy_secret text NOT NULL DEFAULT '',
  timeout text NOT NULL DEFAULT '30000',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sap_middleware_settings TO anon, authenticated;
GRANT ALL ON public.sap_middleware_settings TO service_role;
ALTER TABLE public.sap_middleware_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can read sap_middleware_settings" ON public.sap_middleware_settings FOR SELECT USING (true);
CREATE POLICY "Public can insert sap_middleware_settings" ON public.sap_middleware_settings FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update sap_middleware_settings" ON public.sap_middleware_settings FOR UPDATE USING (true);
CREATE POLICY "Public can delete sap_middleware_settings" ON public.sap_middleware_settings FOR DELETE USING (true);
CREATE TRIGGER update_sap_middleware_settings_updated_at BEFORE UPDATE ON public.sap_middleware_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
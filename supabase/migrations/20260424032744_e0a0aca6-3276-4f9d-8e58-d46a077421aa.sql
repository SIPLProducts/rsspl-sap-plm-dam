CREATE TABLE public.sap_api_configs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  base_url TEXT NOT NULL DEFAULT '',
  endpoint_path TEXT NOT NULL DEFAULT '',
  method TEXT NOT NULL DEFAULT 'GET',
  auth_type TEXT NOT NULL DEFAULT 'Basic Auth',
  sap_client TEXT NOT NULL DEFAULT '',
  timeout TEXT NOT NULL DEFAULT '30000',
  connection_mode TEXT NOT NULL DEFAULT '',
  connection_mode_url TEXT NOT NULL DEFAULT '',
  connection_mode_password TEXT NOT NULL DEFAULT '',
  username TEXT NOT NULL DEFAULT '',
  password TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Inactive',
  fields JSONB NOT NULL DEFAULT '[]'::jsonb,
  response_preview TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.sap_api_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read sap_api_configs"
  ON public.sap_api_configs FOR SELECT
  USING (true);

CREATE POLICY "Public can insert sap_api_configs"
  ON public.sap_api_configs FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public can update sap_api_configs"
  ON public.sap_api_configs FOR UPDATE
  USING (true);

CREATE POLICY "Public can delete sap_api_configs"
  ON public.sap_api_configs FOR DELETE
  USING (true);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_sap_api_configs_updated_at
  BEFORE UPDATE ON public.sap_api_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
ALTER TABLE public.sap_api_configs
  ADD COLUMN IF NOT EXISTS body_template text NOT NULL DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS body_root_key text NOT NULL DEFAULT ''::text;
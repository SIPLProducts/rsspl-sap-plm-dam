CREATE TABLE IF NOT EXISTS public.sap_api_configs_dedup_backup (LIKE public.sap_api_configs INCLUDING DEFAULTS);
ALTER TABLE public.sap_api_configs_dedup_backup ADD COLUMN IF NOT EXISTS kept_id uuid;
GRANT SELECT, INSERT, DELETE ON public.sap_api_configs_dedup_backup TO authenticated;
GRANT ALL ON public.sap_api_configs_dedup_backup TO service_role;
ALTER TABLE public.sap_api_configs_dedup_backup ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage dedup backup" ON public.sap_api_configs_dedup_backup FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

WITH ranked AS (
  SELECT id, first_value(id) OVER w AS kept, row_number() OVER w AS rn
  FROM public.sap_api_configs
  WINDOW w AS (PARTITION BY lower(name), method, endpoint_path, system, body_template, body_root_key, fields ORDER BY created_at, id)
)
INSERT INTO public.sap_api_configs_dedup_backup
SELECT c.*, r.kept FROM public.sap_api_configs c JOIN ranked r ON r.id = c.id WHERE r.rn > 1;

DELETE FROM public.sap_api_configs WHERE id IN (SELECT id FROM public.sap_api_configs_dedup_backup);

CREATE UNIQUE INDEX IF NOT EXISTS sap_api_configs_exact_unique
  ON public.sap_api_configs (lower(name), method, endpoint_path, system, md5(body_template), body_root_key, md5(fields::text));
UPDATE public.sap_api_configs
SET base_url = '',
    updated_at = now()
WHERE id = 'd6f5002c-0b81-4cb9-bf04-807e91946fe7'
  AND method = 'PUT'
  AND endpoint_path ILIKE '%/dam/workorder/order%'
  AND base_url = 'https://sap-server:8000';
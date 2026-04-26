UPDATE public.sap_api_configs
SET endpoint_path = '/analytics/workorder/order?sap-client=100',
    description = COALESCE(NULLIF(description, ''), 'Retrieve all PM work orders')
WHERE lower(name) = 'get work orders'
  AND endpoint_path = '/analytics/ie01/create?sap-client=100';
UPDATE public.sap_api_configs
SET base_url = '',
    endpoint_path = '/dam/orderlist/orderlist?sap-client=300',
    method = 'GET',
    sap_client = '300',
    fields = '[
      {"id":"wo-display-1","uiFieldName":"Order Number","sapParameter":"AUFNR","dataType":"String","required":false},
      {"id":"wo-display-2","uiFieldName":"Order Type","sapParameter":"AUFART","dataType":"String","required":false},
      {"id":"wo-display-3","uiFieldName":"Order Description / Short Text","sapParameter":"AUFTEXT","dataType":"String","required":false},
      {"id":"wo-display-4","uiFieldName":"Order Creation Date","sapParameter":"ERDAT","dataType":"Date","required":false},
      {"id":"wo-display-5","uiFieldName":"Work Center","sapParameter":"GEWRK","dataType":"String","required":false},
      {"id":"wo-display-6","uiFieldName":"Priority","sapParameter":"PRIOK","dataType":"String","required":false},
      {"id":"wo-display-7","uiFieldName":"Planner Group","sapParameter":"INGPR","dataType":"String","required":false},
      {"id":"wo-display-8","uiFieldName":"Equipment Number","sapParameter":"EQUNR","dataType":"String","required":false},
      {"id":"wo-display-9","uiFieldName":"Maintenance Planning Plant","sapParameter":"IWERK","dataType":"String","required":false},
      {"id":"wo-display-10","uiFieldName":"Functional Location","sapParameter":"TPLNR","dataType":"String","required":false},
      {"id":"wo-display-11","uiFieldName":"Material Number","sapParameter":"MATNR","dataType":"String","required":false},
      {"id":"wo-display-12","uiFieldName":"Order Quantity","sapParameter":"CO_MENGE","dataType":"Decimal","required":false},
      {"id":"wo-display-13","uiFieldName":"System Status","sapParameter":"STATUS","dataType":"String","required":false},
      {"id":"wo-display-14","uiFieldName":"Equipment Description","sapParameter":"EQ_DESC","dataType":"String","required":false}
    ]'::jsonb,
    updated_at = now()
WHERE id = '2d85fd49-f704-492b-a697-7fc73ebdb3a2';
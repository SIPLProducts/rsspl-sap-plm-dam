UPDATE public.sap_api_configs
SET name = 'Create Class Master',
    description = 'Create class master data and characteristics in SAP (DAM)',
    base_url = '',
    endpoint_path = '/dam/class/class?sap-client=300',
    method = 'POST',
    sap_client = '',
    body_root_key = '',
    body_template = '{"KLASSE_D":"zup5","KLASSENART":"002","KLSTATUS":"1","KLASSENGR":"PM","VALID_FROM":"","VALID_TO":"","DESC":"testing","char":[{"NAME_CHAR":"PRESSURE"}]}',
    fields = '[{"id":"class-master-create-1","uiFieldName":"Class number","sapParameter":"KLASSE_D","dataType":"String","required":false},{"id":"class-master-create-2","uiFieldName":"Class type","sapParameter":"KLASSENART","dataType":"String","required":false},{"id":"class-master-create-3","uiFieldName":"Class status","sapParameter":"KLSTATUS","dataType":"String","required":false},{"id":"class-master-create-4","uiFieldName":"Class group","sapParameter":"KLASSENGR","dataType":"String","required":false},{"id":"class-master-create-5","uiFieldName":"VALID FROM","sapParameter":"VALID_FROM","dataType":"String","required":false},{"id":"class-master-create-6","uiFieldName":"VALID TO","sapParameter":"VALID_TO","dataType":"String","required":false},{"id":"class-master-create-7","uiFieldName":"Description","sapParameter":"DESC","dataType":"String","required":false},{"id":"class-master-create-8","uiFieldName":"Characteristics","sapParameter":"char[].NAME_CHAR","dataType":"String","required":false}]'::jsonb,
    response_preview = '[{"MSGTXT":"Start of class processing: 002 ZUP5","NUMBER":"001","STATUS":""},{"MSGTXT":"Class type 002: Class ZUP5 already created","NUMBER":"001","STATUS":""}]',
    status = 'Active'
WHERE id = '3593686f-250b-4070-8ece-ac215950bb28';
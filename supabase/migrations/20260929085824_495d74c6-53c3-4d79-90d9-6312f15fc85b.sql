UPDATE public.sap_api_configs
SET body_template = $json${
  "CHANGE": {
    "QMNUM": "110000000034",
    "QMART": "R1",
    "QMTXT": "Compressor issue",
    "TPLNR": "",
    "EQUNR": "100000004",
    "INGRP": "",
    "IWERK": "",
    "GEWRK": "",
    "SWERK": "",
    "MSAUS": "",
    "DOWNTIME": "",
    "QMNAM": "USER01",
    "PRIOK": "2",
    "QMDAT": "20260925",
    "MZEIT": "103000",
    "STRMN": "20260925",
    "LTRMN": "20260926",
    "DESSTTIME": "080000",
    "DESENDTM": "170000",
    "AUSVN": "20260925",
    "ENDMLFNDATE": "20260925",
    "STRMLFNTIME": "080000",
    "ENDMLFNTIME": "170000",
    "ITEMS": [{"QLFDPOS":"0001","FETXT":"Air filter problem","OTGRP":"COMPRESR","OTEIL":"0001","FEGRP":"","FECOD":""}],
    "CAUSE": [{"CAUSETEXT":"Cause","CAUSE_CODEGRP":"","CAUSE_CODE":"","ITEM_SORT_NO":"0001"}],
    "TASK": [{"TASK_SORT_NO":"0001","TASK_TEXT":"Inspect compressor","TASK_CODEGRP":"","TASK_CODE":""}],
    "ACTIVITY": [{"ITEM_SORT_NO":"0001","ACTTEXT":"filter","ACT_CODEGRP":"","ACT_CODE":""}]
  }
}$json$,
body_root_key = '',
response_preview = $json$[{"MSGTXT":"Notification 110000000034 updated successfully.","NUMBER":"200","STATUS":"TRUE"}]$json$
WHERE id = 'b5642177-11c6-4e57-a116-f894d799b799'
  AND method = 'PUT'
  AND status = 'Active';
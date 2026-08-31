UPDATE public.sap_api_configs
SET module = 'Plant Maintenance',
    description = 'Display work centre and capacity details from SAP (DAM)',
    body_root_key = 'DISPLAY',
    body_template = '{
  "DISPLAY": {
    "ARBPL": "MECH02",
    "WERKS": "1083"
  }
}',
    response_preview = '[
  {
    "ARBPL": "MECH02",
    "WERKS": "1083",
    "VERWE": "0005",
    "PLANV": "004",
    "VGWTS": "SAP0",
    "STEUS": "PM01",
    "ITEMS": [
      { "FORKN": "SAP008", "KOSTL": "3104084003", "KTEXT": "TEST1" }
    ]
  }
]'
WHERE name = 'Display Work center';
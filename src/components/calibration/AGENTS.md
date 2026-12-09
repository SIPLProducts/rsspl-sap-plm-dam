# Calibration isolation
- Keep the dashboard subset/aggregation and printable form in this module, with separate lazy dashboard and certificate pages; reuse existing SAP transports unchanged to avoid affecting Work Orders or certificate contracts.
- Calibration certificate preview uses the same matching loaded-record gate as Print; failed lookups render a persistent destructive alert instead of an empty certificate, keeping error handling presentation-only.
- Results Recording and Usage Decision share typed presentation data and lot/detail controls; no sample records or invented SAP calls, and Save/Submit stay disabled until explicit handlers are connected.

# Fix "SAP target host is not allowed" on Create Work Order

## Why it happens
The Create Work Order card sends to `https://sap-server:8000/...`. That is the app's sample address, not your SAP server. Your middleware only forwards requests to your real SAP host (`10.150.1.21:8103`), so it blocks this one with error 403. Your other cards work because they already use the real address.

## Fix
1. Change the Create Work Order card's address to your SAP server: `http://10.150.1.21:8103/dam/workorder/order?sap-client=300`. Keep the method, request body and credentials as they are.
2. Scan the other saved cards for the same sample `sap-server:8000` address and point them at the active SAP System the same way.
3. When a card's address uses the sample host, show a warning in the API Settings test panel: "This API still uses the sample address — set the SAP host." The request itself doesn't change.

## Check
Send the request again from the Test API panel. The 403 error should go away and SAP's own reply should appear. I won't actually create anything in SAP unless you say so, because sending this request creates a real order.

## You can do it yourself now
Open API Settings → Create Work Order → API Details, replace `https://sap-server:8000` with `http://10.150.1.21:8103`, then Save.

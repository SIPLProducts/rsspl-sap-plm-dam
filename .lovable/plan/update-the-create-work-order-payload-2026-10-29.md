## Update the Create Work Order payload

Replace the Create Work Order API's request body with the uploaded payload, so the Create screen sends exactly these fields to SAP.

### What changes
- **Saved Create Work Order API (API Settings):** request body replaced with the uploaded JSON — header fields (AUART, KTEXT, PRIOK, TPLNR, EQUNR, INGPR, IWERK, GEWRK, VAPLZ, VAWRK, ILART, SWERK, GSTRP, GLTRP, KOSTL, BUKRS, GSUZP, AUFNR, QMNUM, ANLZU), one OPERATIONS row (LARNT, ARBPL, WERKS, STEUS, LTXA1, ANZZL, ARBEH, ACTIVITY, WORKHOURS, DAUNO, VSTTXT, RUECK, OFMNW) and one COMPONENTS row (ITEMNO, MATNR, LGORT, MENGE, PRODUCTTYPE, ITEM_CAT, MATXT, EINHEIT, BDTER).
- **Built-in default template** for Create Work Order updated to the same body, so a fresh setup starts from it.
- The Create screen keeps working as now: it starts from this body and overlays what the user types. Fields not shown on screen are sent with their configured values.

### Not changed
Edit, Display, Release, TECO, Business Complete, Cancel, lookups, endpoint URL, credentials, and all Notification/other APIs.

### Technical details
- Update the active `Create Work Order` POST row in the saved API configurations (request body / field list) via migration; if the write is blocked, apply it through the API Settings save path instead.
- Update the default Create Work Order template in `src/pages/SapIntegration.tsx` / its fields constant.
- Keep numeric types as uploaded (GEWRK, ANZZL, WORKHOURS, DAUNO, OFMNW, MENGE are numbers); existing free-text handling for GEWRK/ARBEH remains.
- Add a test asserting the built payload contains these keys, one operation and one component row.

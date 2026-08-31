# Clickable Work Center number opens Edit

Make the Work Centre ID in the Work Centres table act like the existing Edit action.

## Change

- In the Work Centres table, the Work Centre column value (e.g. MECH02) becomes a clickable link-styled button.
- Clicking it navigates to the same edit route the Edit button uses: `/work-centres/edit/<ARBPL>?werks=<plant>`.
- Underline-on-hover styling, keeps the existing mono/primary look; no layout or column changes.
- The Edit button in the Actions column stays as-is.

## Behaviour on the edit screen (already built)

- Details load live from SAP via the Display Work center endpoint using the ARBPL/plant from the URL.
- ARBPL and WERKS stay read-only; other header fields plus Language/Description are editable.
- Save sends the `CHANGE` payload to the Change Work Center PUT endpoint and shows the SAP message.

## Technical

- Only `src/pages/WorkCentres.tsx` changes. No API, helper, route, or middleware changes.

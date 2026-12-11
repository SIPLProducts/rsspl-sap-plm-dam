# Fix Display Document on Measuring Documents

## What is happening
The button does open the Display screen for the ticked record (your screenshot shows "Document 1"), and the app does call SAP. But SAP sends back nothing, so the screen shows "SAP returned an empty reply."

The likely cause: the Display request goes out marked as a security-token request. SAP answers that kind of request with an empty body, without looking up the document. The Measuring Documents list uses the same SAP address and works because its request is sent as a normal read. This diagnosis is not yet confirmed against live SAP.

## Fix
- Send the Display request as a normal read, like the list already does. The body `{"display":{"MEASDOC":"<doc>"}}` stays exactly the same.
- When SAP still replies with nothing, the message names the document number, for example "SAP returned no data for document 1". You can then tell an empty reply apart from a connection error.
- Check that the number passed from the ticked row is the row's Measuring Document number.

## Unchanged
The list, Create, Reverse Indicator Set and every other SAP request, plus the reply mapping and the DESIRI field rules, stay as they are.

## Technical details
- `src/lib/sapMeasuringDocumentDisplay.ts`: `callSapViaProxy(config, payload, { fetchCsrfOnRead: false })`, matching `sapMeasuringDocumentList.ts`. The empty-reply message includes the document number.
- Add a test asserting the display call uses `fetchCsrfOnRead: false` and the exact body.
- Browser check with a stubbed proxy: tick a row, press Display Document, and confirm one GET with the display body and that the data renders.

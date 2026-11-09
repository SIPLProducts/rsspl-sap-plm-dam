# Connect Create Measuring Document to SAP

## What changes for the user
- Save on the Measuring Document screen sends the document to SAP. The current sample "Document created (mock)" message goes away.
- A popup shows SAP's own message (for example "Measurement Document 167 created successfully"). The MeasDocument box then shows the new number (167).
- If SAP rejects the document, or the reply is empty or unclear, the popup shows SAP's text and says creation is not confirmed. Your values stay on screen and nothing is sent again automatically.
- Save is blocked until Measuring point and MeasRdg are filled in.

## Setup in API Settings
- Add a built-in "Create Measurement Document" card: POST `/dam/mes_document/doc?sap-client=300`, using the active SAP system and middleware like the other cards.
- Body template is exactly the one you provided: `POINT`, `PSORT`, `SHORT_TEXT`, `RECDC`, `READING_AFTER_ACTION`. Existing cards are not changed.

## Field mapping (screen to SAP)
```text
Measuring point          -> POINT
MeasPosition             -> PSORT
Text (short text)        -> SHORT_TEXT
MeasRdg                  -> RECDC
Documtd after task box   -> READING_AFTER_ACTION  ("X" if ticked, "" if not)
```
Other boxes (Characteristic, Counter reading, Valuation code, and so on) stay on screen as they are but are not sent, because this API does not accept them.

## Technical details
- New `src/lib/sapMeasuringDocumentCreate.ts`:
  - It picks the active POST config whose address contains `/mes_document/doc`, matching it by address rather than by name.
  - It puts the screen values onto the configured template. Every listed key is set from the screen, so saved sample values are never sent.
  - It sends through `callSapViaProxy`, which includes the existing CSRF pre-fetch.
  - It reads the reply as an array or an object. Success requires `STATUS` = TRUE, and the document number must come from `MSGTXT` ("Measurement Document (\d+)"). `NUMBER` is not used as the document ID. An HTTP 200 alone never counts as success.
- `CreateMeasuringDocument.tsx`: change the five mapped inputs to controlled inputs, add a save guard so a second click can't submit twice, and show the result in a plain-text SweetAlert. Layout stays the same.
- Add tests that check the payload mapping, that the reply is treated as success, and that an empty or FALSE reply is never treated as success.
- Add one AGENTS.md rule covering how the API is identified and the affirmative-result rule.
- I won't send a real SAP create unless you allow one test create.

# Hide Notification malfunction columns and transfer their values

## Scope
Hide the seven columns shown in the screenshot on Notification Actions: Breakdown, Strmlfndate, Endmlfndate, Strmlfntime, Endmlfntime, Downtime and Unit. Retain their original SAP response values and all existing mappings. Maint Act remains hidden and continues its existing transfer.

## Confirmed current behavior
- Notification Actions retains complete SAP rows in `SapResponse`, builds table columns dynamically and currently filters out Maint Act only.
- Both Convert to Work Order entry points use `workOrderPrefillFromNotification`.
- The prefill currently transfers notification header values and Maintenance Activity Type, but not the seven screenshot fields.
- Work Order already has corresponding malfunction controls, six existing malfunction write mappings and a Unit control using MAUEH/UNIT.

## Implementation
1. Extend the Notification Actions presentation filter to hide only these seven fields, matching their source keys and established aliases, including nested response paths. Leave all other columns, filtering, sorting, selection and permissions unchanged.
2. Extend the shared conversion prefill to extract these values directly from the selected notification’s retained SAP source fields, rather than table text or configured sample values. Support existing flat and nested response shapes. Do not introduce a new SAP call merely to recover values already loaded.
3. Populate Work Order Create’s existing Breakdown, malfunction start/end date and time, Breakdown duration and Unit controls through their current bindings. Apply the transfer during initial setup and settings hydration; preserve subsequent user edits. Keep false Breakdown and zero duration as real values, and keep missing or SAP zero dates blank rather than inventing dates or values.
4. Keep Unit within its existing configured/screen-only contract. Do not add Unit or other new keys to SAP write payloads. Preserve the six existing malfunction mappings, validation rules and current Maint Act/header transfers. Conversion must not automatically create or save a Work Order.
5. Leave Notification Create/Change/Display, Work Order Change/Display and all other screens unchanged.

## Technical mapping
| Hidden source field | Existing Work Order destination |
| --- | --- |
| Breakdown / MSAUS | Breakdown / MSAUS |
| Strmlfndate / AUSVN | Malf.Start / AUSVN, STRMLFNDATE |
| Endmlfndate / AUSBS | MalfEnd / AUSBS, ENDMLFNDATE |
| Strmlfntime / AUZTV | Start time / AUZTV, STRMLFNTIME |
| Endmlfntime / AUZTB | End time / AUZTB, ENDMLFNTIME |
| Downtime / AUSZT | Breakdown dur. / AUSZT, DOWNTIME |
| Unit / MAUEH | Unit / MAUEH, UNIT |

Use existing date/time handling for display and payload serialization. Source extraction distinguishes absent values from explicit blank, false and zero values so template/default values cannot replace an available SAP value.

## Verification
- Add focused tests for exact column hiding, unchanged retained response data, flat/nested source extraction, false Breakdown, zero duration, missing/zero dates and per-notification isolation.
- Test both conversion buttons, existing header/Maint Act transfer, settings hydration and preservation of user edits.
- Verify the existing Create payload structure and malfunction serialization remain unchanged, with no new Unit write key.
- Run relevant regression tests and check the latest platform build result.
- Check both conversion paths in the running browser using controlled SAP responses and confirm all seven destination controls show the corresponding values.

## Delivery boundary
This change does not include live SAP writes or deployment to QAS. Those require separate verification in the target environment.

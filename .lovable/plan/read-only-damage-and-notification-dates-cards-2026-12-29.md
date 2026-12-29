# Read-only Damage and Notification Dates cards

## Scope
In **Change Work Order → General Information**, disable editing in the **Damage** and **Notif. dates** cards shown in the screenshot. Keep their headings, layout, and displayed values.

- Damage: Damage group, Damage code, Text, Cause group, Cause code, Cause text.
- Notification Dates: Notif. date, Time, Required start, Required end, Reported by.

## Confirmed current behavior
Both cards are rendered by the shared SAP section renderer in `src/pages/CreateWorkOrder.tsx`. Their fields can come from configured inputs or fallback draft inputs. The enclosing fieldset currently disables controls only in Display mode, so these cards remain editable in Change mode.

## Changes
1. Apply a Change-only disabled fieldset to the contents of the `sap-damage` and `sap-notif-dates` sections. Cover configured fields and fallback inputs equally.
2. Disable typing, date/time picker opening, and any editing lookup buttons within those two cards. Ensure custom picker controls honor the disabled state and cannot open through keyboard shortcuts or existing open popups.
3. Retain loaded values and state bindings. Do not clear fields, remove them from request builders, add payload keys, or change SAP mappings, validations, or Save behavior.
4. Use readable disabled-field styling consistent with the existing theme. Keep the recent card-heading improvements and leave all other cards editable as before.
5. Leave Create Work Order and Display Work Order unchanged. No SAP configuration, database, or service changes are needed.

## Technical details
- Target section identities, not label text, so renamed labels cannot accidentally enable editing.
- Preserve existing rendering and handlers rather than substituting a new form or changing data extraction.
- Make only narrowly scoped disabled-state adjustments if custom controls require them.

## Verification
- Add focused tests proving both cards' inputs and picker buttons are disabled in Change mode, loaded values remain visible, and neighboring fields stay editable.
- Verify Create retains its existing enablement and Display remains read-only.
- Check representative Change request values remain unchanged with controlled fixtures; perform no live SAP write.
- Check desktop and phone layouts in Light, Dark, and Glass themes, including keyboard and picker interaction.
- Run focused regression tests and check compilation after implementation.

No publication or QAS deployment is included. The previous SweetAlert proposal is outside this request and will not be implemented.

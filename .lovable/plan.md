# Order Confirmation Unit F4 Search

## Scope
Add F4 search to the editable Unit fields in the Order Confirmation Actual Data window shown in the screenshot:
- Actual Work Unit
- Remaining Work Unit
- Actual Duration Unit

The window currently renders these as plain inputs. Its Work Center companion field is Plant, not a unit, and must remain unchanged. Total Confirmation Data fields are read-only and will remain read-only.

## Implementation
1. Add the existing unit F4 picker beside each of the three editable unit inputs. Support opening it through the search icon or the F4 key while the input has focus.
2. Reuse the existing unit lookup and searchable list used by other screens, including searching by code or description and showing the first matching results at the top.
3. Apply a selection only to the current line's existing unit field. Keep manual typing available and retain the current unit value until a selection is made.
4. Keep inputs and search buttons neatly aligned beside their corresponding quantity fields, including at narrower window widths.

## Preserve Existing Behavior
- Do not change API configurations, request shapes, field mappings, Save logic, validations or quantity values.
- Preserve existing unit aliases and update the exact field already present on the selected row.
- Leave Work Center/Plant, dates, times, line navigation and read-only totals unchanged.

## Technical Scope
Presentation changes in `src/components/order-confirmation/OrderConfirmationActualDataDialog.tsx`, using the existing `SapF4PickerButton` with `field="units"` and controlled opening. Identify unit slots explicitly rather than treating every `unitKeys` companion as a unit, since Work Center uses that companion for Plant.

## Verification
- Add focused tests for icon and keyboard opening on all three unit fields, manual entry, selection updating only the matching row/key, and Plant/read-only totals having no unit picker.
- Check the running Actual Data window at desktop and narrow widths with controlled unit lookup responses. Exercise search, selection and switching between lines.
- Verify selected codes remain under the existing request keys without extra fields.
- Review build checks after the change. Live SAP connectivity requires the configured SAP service and will be reported separately from controlled checks.

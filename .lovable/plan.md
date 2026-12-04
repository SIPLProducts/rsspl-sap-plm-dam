# Revision field: narrower box with search arrow beside it

Change only the layout of the Revision field on Notification Create/Change.

- Put the Revision box and its search arrow on one line, side by side (like Reported By).
- Make the Revision box narrower (about the same width as the Planner Group / Work Centre boxes, roughly 11rem), with the arrow button right next to it, both the same height and vertically aligned.
- Use a clear dropdown arrow icon on the button so it reads as an F4 search.
- In Display (read-only), only the narrower box shows; no arrow.

Unchanged: typing, F4 values from SAP, selection filling the field, payloads, validations, and all other fields.

## Technical details
- `src/pages/CreateNotification.tsx` (~line 1805): wrap the Revision Input and `SapF4PickerButton` in `flex items-center gap-2`, give the Input `max-w-44`, and remove the separate `justify-end` row. Other fields' rendering untouched.
- Button height matched to the input (pass a className or wrap) without changing the shared picker for other screens.

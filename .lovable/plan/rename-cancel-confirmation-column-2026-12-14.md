# Rename Cancel Confirmation column

- Change only the **Re.** column heading in the Cancel Confirmation table to **Record Type**.
- Keep its position and existing `l.type` data binding unchanged.
- Leave all other headings, SAP keys, response mappings, API requests, selection and cancellation behavior untouched.

## Verification
- Run the relevant existing Cancel Confirmation tests.
- Open a populated table with controlled SAP replies and confirm the new heading appears above the unchanged I40/I20 values.

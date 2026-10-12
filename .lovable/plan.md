# Sequential Notification item numbering

## Scope
- Show consecutive serial numbers (1, 2, 3…) in both the Items table and the Causes table’s Item Sort Number column.
- Apply this to Notification Create and Edit only. Keep the existing table layout, other fields, tabs, and controls unchanged.

## Changes
1. Order loaded Items numerically by their API item sort number, not alphabetically, with a stable order for missing or equal values. Order Causes by their API item sort number with the same rules.
2. Derive the displayed serial number from each row’s position. Newly added rows appear at the end; after a row is removed, displayed numbers remain consecutive without gaps.
3. Make displayed serial numbers read-only. Keep original API identifiers and cause-to-item references separately from these display numbers; do not renumber existing SAP records or send display-only serial numbers in requests.
4. Ensure editing, deleting, and selecting group/code values still act on the correct original row after sorting.

## Technical details
- The Items table currently displays editable `QLFDPOS` values directly; new items start with a blank value. Causes use configuration-driven columns, including `ITEM_SORT_NO`, and both collections feed existing request builders.
- Use a non-mutating ordered view with original row indices so sorting and numbering do not alter form state, metadata, API payloads, or parent-item associations.
- Recognize configured key casing when resolving cause sort numbers. Preserve configured columns and avoid adding unrelated fields.
- Leave Tasks, Activities, API settings, endpoints, CSRF handling, Create/Save verification, and Edit loading safeguards unchanged.

## Verification
- Test numeric ordering with unordered values such as 10, 2, and 1, including zero-padded values, blanks, and duplicates.
- Verify consecutive display numbering on load, add, and delete in both tables.
- Verify edits and group/code selections remain attached to the correct rows, and original API IDs, cause references, and hidden metadata survive unchanged.
- Run focused Notification regression tests and controlled Create/Edit browser checks, including request inspection and readback. Do not perform live SAP writes.
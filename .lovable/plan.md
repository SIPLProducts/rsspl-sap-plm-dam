## Move Effect to the Reference Object card

On the Notification tab (Create, Edit and Display), the **Effect** box moves from the "Planning & Responsibilities" card to the bottom of the **Reference Object** card, below Functional Location and Equipment.

Nothing else changes: same box, same choices, same values sent to SAP, same checks.

### Technical details
- `src/components/shared/NotificationWorkspace.tsx`, line ~81-83: move `{effectFields.map(...)}` from the Planning & Responsibilities `Section` into the Reference Object `Section` after `fields.equipment`.
- Update any existing test that asserts Effect's position next to Reported By.

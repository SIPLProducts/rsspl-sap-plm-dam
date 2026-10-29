## Planner Group and Planning Plant become text boxes

On the Create/Edit Work Order HeaderData tab, replace the two dropdowns (which list fixed sample values like 1710, 910, PG1–PG3) with plain text boxes so users can type any value.

- Same label, position, required marker and validation.
- Typed value goes to SAP through the same configured field as before; existing saved values still show.
- Nothing else changes.

### Technical
In `src/pages/CreateWorkOrder.tsx` (~lines 855, 857), swap the hardcoded `<Select>` blocks for `<Input id=... value={String(value ?? '')} onChange={e => onChange(e.target.value)} />`, matching neighbouring text fields.

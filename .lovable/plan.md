# Components tab: full Description field

## What changes
- The Description column in the Components table becomes a wide, multi-line box (about 320px wide) that wraps text and grows taller as you type, so the whole description is visible instead of being cut off.
- In Display mode, the full description text is shown wrapped in the cell.
- Hovering the UM, IC and SLoc column headers shows their full meaning: "Unit of Measure (EA, KG, M, etc.)", "Item Category (L/N)", "Storage Location".

## What stays the same
- The same SAP field is read and sent; no change to Create/Change payloads, lookups or other columns.

## Technical details
- `workOrderComponentColumns.ts`: Description width to 320, add `multiline: true`; update `title` text for UM/IC/SLoc.
- `CreateWorkOrder.tsx` component cell: when `col.multiline`, render a shadcn `Textarea` (rows=1, auto-resize, `whitespace-pre-wrap`) wired to the same value/onChange handlers as the current Input.

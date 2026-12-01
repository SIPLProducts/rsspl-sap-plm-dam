# Add a visible Close button to the Services popup

## What changes
- **Top-right corner:** a clear Close (X) icon in the green title bar of the Services popup, large enough to see and tap, with a "Close" tooltip.
- **Bottom bar:** a labelled "Close" button (X icon + text) so the popup can always be closed, also in Display.
- Both just close the popup. Nothing is saved or changed by closing.
- Pressing Esc and clicking outside still close it, as today.

## What stays the same
- In Create and Change, the OK (tick) button still saves the service lines; Close/Cancel discards as before.
- Display stays fully read-only; all service data and fields stay as they are.
- No changes to SAP data, payloads or other screens.

## Technical details
- File: `src/components/work-orders/OperationExternalDialog.tsx` only.
- The popup already has tiny header/footer X buttons that are hard to see (3.5px icon, no contrast). Replace the header one with a bigger icon button (`h-7 w-7`, `text-primary-foreground`, visible hover/focus ring), and change the footer Cancel into an outlined "Close" button with icon + text. Both call `onOpenChange(false)`.
- Keep `[&>button]:hidden` so the default shadcn X doesn't duplicate.

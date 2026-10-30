## Colorful gradient buttons, color picked by what the button does

Give action buttons a glossy gradient fill with white text and a soft glow, like the reference (blue Refresh, green Sync, teal PDF, orange Reset). Each color follows the button's meaning:

| Color | Used for |
|---|---|
| Blue | Refresh, Get from SAP, Load, Display, Search |
| Green | Create, Save, Submit, Release, Sync, Approve |
| Teal | PDF, Print, Download, Export, Technical Completion |
| Purple-violet | Business Completion, Edit |
| Orange | Reset, Postpone, Revoke, Cancel Business Completion |
| Red | Delete, Reject, Set Deletion Flag |
| Grey (plain) | Cancel / Close (stays quiet so it doesn't compete) |

Where:
- Work Orders list: Refresh, Create Work Order, Get from SAP, Reset.
- Work Order Create/Edit/Display header: Release, Technical Completion, Business Completion, Cancel Business Completion, Save, Cancel. The Create/Edit/Display switch keeps its current look.
- The same colors applied to matching buttons on Notifications, Equipment, Functional Location, Gate Pass and Material Reservation Slip screens.

Disabled buttons fade as today. The colors work in Light, Dark and Glass. Button actions don't change, and print forms aren't touched.

### Technical
- Add HSL tokens `--btn-info/-success/-teal/-violet/-warning/-danger` (+ `-2` gradient stop) in `src/index.css` for `:root` and `.dark, .glass`; expose them in `tailwind.config.ts`.
- Add cva variants `info`, `success`, `teal`, `violet`, `warning`, `danger` to `src/components/ui/button.tsx`: `bg-gradient-to-br from-X to-X-2 text-white shadow-[glow] hover:brightness-110`.
- Change `variant=` on the listed buttons in `WorkOrders.tsx`, `CreateWorkOrder.tsx` and the other pages; don't change any handler logic.

## Colorful Create / Edit / Display buttons

Give each Work Order mode button its own gradient color, using the same set as the other buttons:
- Create: green
- Edit: purple
- Display: blue

Each one is a separate glossy pill with white text and a soft glow. The tab for the current screen gets a ring and stronger glow so you can still see where you are. This applies on the Work Orders list and on the Create, Edit and Display screens, including the small header version. Navigation doesn't change.

### Technical
In `src/components/shared/WorkOrderModeTabs.tsx`, add a color per mode (`success`, `violet`, `info`). Each button gets `bg-gradient-to-br from-btn-X to-btn-X-2 text-white` plus a shadow. The active button adds `ring-2 ring-offset-1 ring-btn-X`; inactive ones use `opacity-85 hover:brightness-110`. The wrapper's border and background are removed and replaced with a gap.

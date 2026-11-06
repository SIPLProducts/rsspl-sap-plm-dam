# Replace logo with Pulse logo

## What changes
- **Sidebar:** the Renvion logo at the top is replaced by the new Pulse logo (gear icon + "Pulse" wordmark).
- **Login page:** the wrench icon and "SAP PM" text (desktop and mobile) are replaced by the Pulse logo.
- **Browser tab icon and installed app icon:** use the Pulse gear icon (the round mark only, so it stays readable when small).

## Not changed
- Printed Requisition Letters and Material Reservation Slips keep the Renvion logo.
- No other screens, behavior or SAP connections change.

## Technical details
- Convert the PDF to a transparent PNG at high resolution; upload as a CDN asset (`src/assets/pulse-logo.png.asset.json`) and use it in `AppSidebar.tsx` and `Login.tsx`.
- Crop the round mark, resize to `public/favicon.png` (64px), `public/pwa-icon-192.png` and `public/pwa-icon-512.png`; bump the favicon `?v=` in `index.html`.
- On dark/glass themes the dark teal wordmark may be low-contrast; place it on a light rounded backing where needed.

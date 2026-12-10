# Live camera QR scanning on Create Notification

The current "Scan QR" window only lets people paste text. Add a real camera scanner to it.

## What the user will see
- Opening "Scan QR" starts the device camera (back camera on phones) inside the window, with a live view and a scan frame.
- When a QR code is recognised, the window closes and Equipment, Functional Location and Plant fill in, exactly as Apply does today (same "auto-filled from QR code" banner).
- A camera switch button when the device has more than one camera.
- If camera permission is refused or no camera exists, a clear message explains how to allow it; the existing paste box and Apply button stay available as a fallback.
- Camera turns off whenever the window closes.

## Unchanged
- Same QR format already printed on Equipment (eq / fl / plant), same auto-fill logic, no change to any SAP request, Edit screen, or the URL-based auto-fill.

## Technical details
- Add `html5-qrcode` (or `@zxing/browser`) and a small `QrCameraScanner` component in `src/components/shared/` that starts on mount, stops/cleans up on unmount, and calls `onResult(text)`.
- In `CreateNotification.tsx`, refactor `handleQrScan` into `applyQrText(text)` used by both the camera result and the paste Apply.
- Camera requires HTTPS (works on the published domain and preview; plain http LAN addresses will show the permission message).
- Small test for `applyQrText` parsing: valid JSON fills values, invalid text shows the error.

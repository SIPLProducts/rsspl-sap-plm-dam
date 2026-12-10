# Remove System Date from Usage Decision

- Remove the "System Date" box from the Usage Decision Details section on the Usage Decision screen.
- Remove the screen's stored System Date value so it is no longer kept or shown anywhere on that screen.
- The SAP request and reply handling stay unchanged; nothing is sent differently.

## Technical details
- `CalibrationRecordingWorkspace.tsx`: drop the `systemDate` state, its setters, and the `field('System Date', ...)` cell.
- `CalibrationRecording.test.tsx`: replace the System Date assertion with one checking the label is absent.
- Leave `parseUdDetail` (sapCalibrationRecording.ts) as is to keep the reply contract.

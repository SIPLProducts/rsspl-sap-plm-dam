# Material row presentation
- Keep material-content detection and print-hidden Add Row controls here; loaded/printed Gate Pass and Requisition Letter tables do not add blank rows, and existing row identities and read-only/remarks-only SAP restrictions remain unchanged.
- Requisition Letter item Equipment No. uses the f4help equnr list (typing still allowed); Material Type is a fixed DEFECTIVE/REPAIRED/NEW dropdown so payload values stay upper-case.
- Camera QR scanning lives in shared/QrCameraScanner (html5-qrcode); it only hands text to the screen's existing QR auto-fill so no request shapes change.

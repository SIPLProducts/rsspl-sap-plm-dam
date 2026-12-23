/** Scoped to the document mounted by the current print screen. */
export const cleanDocumentPrintCss = (selector: string) => `@media print {
  @page { size: A4 portrait; margin: 0; }
  body *:not(${selector}):not(${selector} *):not(:has(${selector})) {
    display: none !important;
  }
  html, body, body *:has(${selector}) {
    display: block !important;
    position: static !important;
    width: auto !important;
    height: auto !important;
    min-height: 0 !important;
    max-height: none !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: visible !important;
    transform: none !important;
    background: white !important;
  }
  ${selector} {
    position: static !important;
    box-sizing: border-box !important;
    width: 100% !important;
    min-width: 0 !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 10mm !important;
    overflow: visible !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    background: white !important;
    color: black !important;
  }
  ${selector} thead { display: table-header-group; }
  ${selector} th { position: static !important; }
  ${selector} tr { break-inside: avoid; }
}`;

/** Used only inside the standalone Equipment QR print windows. */
export const QR_CLEAN_PRINT_CSS = `@media print {
  @page { size: A4 portrait; margin: 0; }
  html, body { margin: 0 !important; padding: 0 !important; }
  body { box-sizing: border-box; height: 297mm; min-height: 0; padding: 10mm !important; }
}`;
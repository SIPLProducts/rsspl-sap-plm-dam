/** Mounted only by the two Requisition Letter display/print screens. */
export const REQUISITION_LETTER_PRINT_CSS = `@media print {
  /* No page margin space for browser-generated date/title/URL footers. */
  @page { size: A4 portrait; margin: 0; }

  /* Visibility alone leaves the non-printing screen in the pagination flow. */
  body *:not(#rgp-letter):not(#rgp-letter *):not(:has(#rgp-letter)) {
    display: none !important;
  }
  html, body, body *:has(#rgp-letter) {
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
  #rgp-letter {
    position: static !important;
    box-sizing: border-box !important;
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 12mm !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    background: white !important;
    color: black !important;
  }
  #rgp-letter > div { padding: 0 !important; }
  #rgp-letter table { break-inside: auto; }
  #rgp-letter thead { display: table-header-group; }
  #rgp-letter th { position: static !important; }
  #rgp-letter tr { break-inside: avoid; }
}`;
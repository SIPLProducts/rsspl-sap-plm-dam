/** Mount SweetAlert inside an open popup (Radix dialogs block clicks outside themselves), else on the page. */
export const swalTarget = (): HTMLElement =>
  (Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]')).pop()) ?? document.body;

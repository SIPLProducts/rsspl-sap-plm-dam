/** Normalize user-entered document numbers only; never alter SAP response IDs. */
export const documentNumberInput = (value: string): string => value.replace(/\D/g, '').slice(0, 10);
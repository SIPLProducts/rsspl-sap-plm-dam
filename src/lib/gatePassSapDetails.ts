/** Response-only metadata; none of these fields are added to SAP write builders. */
export interface GatePassSapDetails {
  preparedBy?: string; hodUser?: string;
  gpLevel1Name?: string; gpLevel1Date?: string;
  gpLevel2Name?: string; gpLevel2Date?: string;
  gpLevel3Name?: string; gpLevel3Date?: string;
}

export function sapDocumentDate(value: unknown): string {
  const text = String(value ?? '').trim();
  const iso = /^\d{8}$/.test(text) ? `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6)}` : text;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match || +match[1] === 0) return '';
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : '';
}

export function formatSapDocumentDate(value: unknown): string {
  return sapDocumentDate(value).split('-').reverse().join('-');
}

export function sapHeaderDetails(get: (key: string) => unknown): GatePassSapDetails {
  const text = (key: string) => String(get(key) ?? '').trim();
  return {
    preparedBy: text('preparedBy'), hodUser: text('hodUser'),
    gpLevel1Name: text('gpLevel1Name'), gpLevel1Date: sapDocumentDate(get('gpLevel1Date')),
    gpLevel2Name: text('gpLevel2Name'), gpLevel2Date: sapDocumentDate(get('gpLevel2Date')),
    gpLevel3Name: text('gpLevel3Name'), gpLevel3Date: sapDocumentDate(get('gpLevel3Date')),
  };
}
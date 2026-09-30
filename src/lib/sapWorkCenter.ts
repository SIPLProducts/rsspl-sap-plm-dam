// Live SAP Work Center (display) — DAM endpoint.
// GET /dam/work_center/center?sap-client=300 (no request body).
// Host, credentials, proxy URL and secret are inherited from the active
// SAP System + Middleware Configuration via resolveConfig() (no hardcoding).

import {
  callSapViaProxy,
  fetchSapConfigs,
  fetchSapSystems,
  fetchMiddlewareSettings,
  findActiveConfig,
  type SapApiConfig,
  type SapFieldMapping,
} from '@/lib/sapConfig';

export type SapWorkCenterItem = Record<string, unknown>;

export type SapWorkCenter = {
  ARBPL: string;
  WERKS: string;
  VERWE: string;
  PLANV: string;
  VGWTS: string;
  STEUS: string;
  VERAN: string;
  KTEXT: string;
  extra: Record<string, string>;
  items: SapWorkCenterItem[];
  SapFields: Record<string, unknown>;
};

export const DISPLAY_WORK_CENTER_SAMPLE_RESPONSE = [{
  arbpl: 'AFRF', werks: '3601', verwe: '0001', planv: '001', veran: '003', vgwts: 'SAP1',
  steus: 'PP03', ktext: 'AFRF',
  items: [{
    kapart: '001', werks: '3601', planr: '001', meins: 'STD', ngrad: 100, aznor: 1,
    pause: 0, kalid: '', versa: 0, kapter: '', begda: '2018-12-31', endda: '9999-12-31',
    fork1: 'SAP001', fork2: 'SAP002', fork3: 'SAP003', forkn: '', ktext: 'Machine',
    kostl: '3601010207', kokrs: '1000', lstar: '',
  }],
}];

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const text = (...values: unknown[]) => {
  for (const value of values) {
    const normalized = String(value ?? '').trim();
    if (normalized) return normalized;
  }
  return '';
};

/** Case-insensitive key lookup so SAP casing differences don't break mapping. */
const pick = (row: Record<string, unknown>, ...keys: string[]) => {
  const lower: Record<string, unknown> = {};
  Object.entries(row).forEach(([k, v]) => { lower[k.toLowerCase()] = v; });
  return text(...keys.map(k => lower[k.toLowerCase()]));
};

const HEADER_KEYS = ['ARBPL', 'WERKS', 'VERWE', 'PLANV', 'VGWTS', 'STEUS', 'VERAN', 'KTEXT', 'ITEMS'];

const extractRows = (body: string): unknown[] => {
  let parsed: unknown;
  try { parsed = JSON.parse(body); } catch { throw new Error('SAP returned an invalid JSON response'); }
  if (Array.isArray(parsed)) return parsed;

  const root = asRecord(parsed);
  const d = asRecord(root.d);
  if (Array.isArray(d.results)) return d.results;
  if (Array.isArray(root.value)) return root.value;
  if (Array.isArray(root.results)) return root.results;
  if (Array.isArray(root.data)) return root.data;
  if (Array.isArray(root.DISPLAY)) return root.DISPLAY;
  return Object.keys(root).length ? [root] : [];
};

const normalizeItems = (raw: unknown): SapWorkCenterItem[] => {
  if (!Array.isArray(raw)) return [];
  return raw.map(item => {
    const record = asRecord(item);
    const flat: SapWorkCenterItem = {};
    Object.entries(record).forEach(([key, value]) => {
      if (value === null || value === undefined) return;
      if (typeof value === 'object') return;
      flat[key] = value;
    });
    return flat;
  });
};

export const normalizeWorkCenterRows = (body: string): SapWorkCenter[] => {
  return extractRows(body).map(row => {
    const s = asRecord(row);
    const itemsRaw = Object.entries(s).find(([k]) => k.toUpperCase() === 'ITEMS')?.[1];

    const extra: Record<string, string> = {};
    Object.entries(s).forEach(([key, value]) => {
      if (HEADER_KEYS.includes(key.toUpperCase())) return;
      if (value === null || value === undefined || typeof value === 'object') return;
      const stringValue = String(value).trim();
      if (stringValue) extra[key.toUpperCase()] = stringValue;
    });

    return {
      ARBPL: pick(s, 'ARBPL'),
      WERKS: pick(s, 'WERKS'),
      VERWE: pick(s, 'VERWE'),
      PLANV: pick(s, 'PLANV'),
      VGWTS: pick(s, 'VGWTS'),
      STEUS: pick(s, 'STEUS'),
      VERAN: pick(s, 'VERAN'),
      KTEXT: pick(s, 'KTEXT'),
      extra,
      items: normalizeItems(itemsRaw),
      SapFields: Object.fromEntries(Object.entries(s).filter(([key]) => key.toUpperCase() !== 'ITEMS')),
    } satisfies SapWorkCenter;
  }).filter(wc => wc.ARBPL || wc.WERKS);
};

export const getWorkCenterColumns = (rows: SapWorkCenter[]): string[] => {
  const columns = new Set<string>();
  rows.forEach(row => Object.keys(row.SapFields).forEach(key => columns.add(key)));
  return [...columns];
};

export const getWorkCenterItemColumns = (rows: SapWorkCenter[]): string[] => {
  const hidden = new Set(['LSTAR', 'FORML1', 'KALID', 'VERSA', 'FORK1', 'FORK2', 'FORK3']);
  const columns = new Set<string>();
  rows.forEach(row => row.items.forEach(item => Object.keys(item).forEach(key => {
    if (!hidden.has(key.toUpperCase())) columns.add(key);
  })));
  return [...columns];
};

export const formatWorkCenterFieldValue = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const readableLabel = (parameter: string) => parameter
  .replace(/^items\[\]\./i, '')
  .replace(/[_-]+/g, ' ')
  .trim()
  .toLowerCase()
  .replace(/\b\w/g, character => character.toUpperCase());

const HEADER_LABELS: Record<string, string> = {
  ARBPL: 'Work Center',
  WERKS: 'Plant',
  VERWE: 'Usage',
  PLANV: 'Plant Assignment / Usage',
  VERAN: 'Person Responsible',
  VGWTS: 'Standard Value Key',
  STEUS: 'Control Key',
  KTEXT: 'Work Center Description',
};

const ITEM_LABELS: Record<string, string> = {
  KAPART: 'Capacity Category',
  WERKS: 'Plant',
  PLANR: 'Capacity Planning Version',
  MEINS: 'Capacity Base Unit of Measurement',
  NGRAD: 'Capacity Utilization / Operating Rate',
  AZNOR: 'Number of Individual Capacities',
  PAUSE: 'Break / Pause Time',
  KALID: 'Factory Calendar ID',
  VERSA: 'Version',
  KAPTER: 'Capacity Relevant Indicator',
  BEGDA: 'Valid From Date',
  ENDDA: 'Valid To Date',
  FORK1: 'Formula / Standard Value Formula 1',
  FORK2: 'Formula / Standard Value Formula 2',
  FORK3: 'Formula / Standard Value Formula 3',
  FORKN: 'Formula / Standard Value Formula N',
  KTEXT: 'Capacity Category Description',
  KOSTL: 'Cost Center',
  KOKRS: 'Controlling Area',
  LSTAR: 'Activity Type',
};

export const getWorkCenterFieldLabels = (
  columns: string[],
  fields: SapFieldMapping[] = [],
  nested = false,
): Record<string, string> => {
  const configuredLabels = new Map(fields
    .filter(field => field.sapParameter && field.uiFieldName)
    .map(field => [field.sapParameter?.trim().toUpperCase(), field.uiFieldName?.trim()]));

  return Object.fromEntries(columns.map(column => {
    const parameter = nested ? `ITEMS[].${column}` : column;
    const suppliedLabel = (nested ? ITEM_LABELS : HEADER_LABELS)[column.toUpperCase()];
    return [column, configuredLabels.get(parameter.toUpperCase()) || suppliedLabel || readableLabel(column) || column];
  }));
};

export const getWorkCenterConfig = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return findActiveConfig('Display Work center', 'GET')
    || findActiveConfig('Work Center', 'GET')
    || findActiveConfig('Work Centre', 'GET');
};

export const fetchWorkCentersFromSap = async (
  arbpl: string,
  werks: string,
): Promise<SapWorkCenter[]> => {
  const result = await fetchWorkCentersDisplayFromSap(arbpl, werks);
  return result.rows;
};

export const fetchWorkCentersDisplayFromSap = async (
  arbpl = '',
  werks = '',
): Promise<{ rows: SapWorkCenter[]; fields: SapFieldMapping[] }> => {
  const config = await getWorkCenterConfig();
  if (!config) throw new Error('No active Display Work center API configured in API Settings');

  const result = await callSapViaProxy({ ...config, method: 'GET' });

  if (result.status < 200 || result.status >= 300) {
    let message = result.body || `Display Work center failed — ${result.status}`;
    try {
      const parsed = JSON.parse(message);
      if (parsed && typeof parsed === 'object' && 'error' in parsed) {
        message = String((parsed as { error?: unknown }).error || message);
      }
    } catch {
      // keep original middleware/SAP response text
    }
    throw new Error(message);
  }

  const rows = filterWorkCenterRows(normalizeWorkCenterRows(result.body), arbpl, werks);

  return { rows, fields: config.fields ?? [] };
};

export const filterWorkCenterRows = (
  rows: SapWorkCenter[],
  arbpl = '',
  werks = '',
): SapWorkCenter[] => {
  const requestedArbpl = arbpl.trim().toUpperCase();
  const requestedWerks = werks.trim().toUpperCase();
  return rows.filter(row => (
    (!requestedArbpl || row.ARBPL.toUpperCase() === requestedArbpl)
    && (!requestedWerks || row.WERKS.toUpperCase() === requestedWerks)
  ));
};

// Live SAP Work Center (display) — DAM endpoint.
// PUT /dam/work_center/center?sap-client=300 with { "DISPLAY": { ARBPL, WERKS } }.
// Host, credentials, proxy URL and secret are inherited from the active
// SAP System + Middleware Configuration via resolveConfig() (no hardcoding).

import {
  callSapViaProxy,
  fetchSapConfigs,
  fetchSapSystems,
  fetchMiddlewareSettings,
  findActiveConfig,
  type SapApiConfig,
} from '@/lib/sapConfig';

export type SapWorkCenterItem = Record<string, string>;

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
};

export const DISPLAY_WORK_CENTER_SAMPLE_PAYLOAD = {
  DISPLAY: { ARBPL: 'MECH02', WERKS: '1083' },
};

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
  try { parsed = JSON.parse(body); } catch { return []; }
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
      flat[key.toUpperCase()] = String(value).trim();
    });
    return flat;
  }).filter(item => Object.values(item).some(Boolean));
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
    } satisfies SapWorkCenter;
  }).filter(wc => wc.ARBPL || wc.WERKS);
};

export const getWorkCenterConfig = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return findActiveConfig('Display Work center', 'PUT')
    || findActiveConfig('Work Center', 'PUT')
    || findActiveConfig('Work Centre', 'PUT');
};

export const fetchWorkCentersFromSap = async (
  arbpl: string,
  werks: string,
): Promise<SapWorkCenter[]> => {
  const config = await getWorkCenterConfig();
  if (!config) throw new Error('No active Display Work center API configured in API Settings');

  const payload = { DISPLAY: { ARBPL: arbpl.trim().toUpperCase(), WERKS: werks.trim() } };
  const result = await callSapViaProxy({ ...config, method: 'PUT' }, payload);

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

  return normalizeWorkCenterRows(result.body);
};

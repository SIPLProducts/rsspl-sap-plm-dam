// Live SAP Work Center change — DAM endpoint.
// PUT /dam/work_center/center?sap-client=300 with { "CHANGE": { header..., items: [{ language, description }] } }.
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
import { getCreateWorkCenterResult } from '@/lib/sapWorkCenterCreate';

export const CHANGE_WORK_CENTER_SAMPLE_PAYLOAD = {
  CHANGE: {
    arbpl: 'MECH02',
    werks: '1083',
    verwe: '0005',
    ktext: 'TEST2',
    planv: '005',
    veran: 'TES',
    vgwts: 'SAP0',
    steus: 'PM02',
    items: [{ language: 'EN', description: 'TEST2' }],
  },
};

export const CHANGE_WORK_CENTER_HEADER_KEYS = [
  'arbpl', 'werks', 'verwe', 'ktext', 'planv', 'veran', 'vgwts', 'steus',
] as const;

export const CHANGE_WORK_CENTER_ITEM_KEYS = ['language', 'description'] as const;

export type ChangeWorkCenterHeader = Partial<Record<(typeof CHANGE_WORK_CENTER_HEADER_KEYS)[number], string>>;
export type ChangeWorkCenterItem = Partial<Record<(typeof CHANGE_WORK_CENTER_ITEM_KEYS)[number], string>>;

export const buildChangeWorkCenterPayload = (
  header: ChangeWorkCenterHeader,
  items: ChangeWorkCenterItem[],
) => {
  const head = CHANGE_WORK_CENTER_HEADER_KEYS.reduce<Record<string, string>>((acc, key) => {
    acc[key] = String(header[key] ?? '').trim();
    return acc;
  }, {});

  const rows = items
    .map(item =>
      CHANGE_WORK_CENTER_ITEM_KEYS.reduce<Record<string, string>>((acc, key) => {
        acc[key] = String(item[key] ?? '').trim();
        return acc;
      }, {}),
    )
    .filter(row => Object.values(row).some(Boolean));

  return { CHANGE: { ...head, items: rows } };
};

export const getChangeWorkCenterConfig = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return findActiveConfig('Change Work Center', 'PUT')
    || findActiveConfig('Change WorkCenter', 'PUT')
    || findActiveConfig('Change Work Centre', 'PUT')
    || findActiveConfig('Change Work Cenetr', 'PUT');
};

export const changeWorkCenterInSap = async (
  header: ChangeWorkCenterHeader,
  items: ChangeWorkCenterItem[],
) => {
  const config = await getChangeWorkCenterConfig();
  if (!config) throw new Error('No active Change Work Center API configured in API Settings');

  const payload = buildChangeWorkCenterPayload(header, items);
  const result = await callSapViaProxy({ ...config, method: 'PUT' } as SapApiConfig, payload);

  if (result.status < 200 || result.status >= 300) {
    let message = result.body || `Change Work Center failed — ${result.status}`;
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

  const parsed = getCreateWorkCenterResult(result.body);
  return {
    ...parsed,
    success: !parsed.failed && (parsed.number === '200' || /success|changed/i.test(parsed.message)),
  };
};

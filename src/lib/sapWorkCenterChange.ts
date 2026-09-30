// Live SAP Work Center change — DAM endpoint.
// PUT /dam/work_center/center?sap-client=300 with { "CHANGE": { header..., items: [capacity] } }.
// Host, credentials, proxy URL and secret are inherited from the active
// SAP System + Middleware Configuration via resolveConfig() (no hardcoding).

import {
  callSapViaProxy,
  buildRequestBody,
  fetchSapConfigs,
  fetchSapSystems,
  fetchMiddlewareSettings,
  findActiveConfig,
  type SapApiConfig,
} from '@/lib/sapConfig';
import { getCreateWorkCenterResult, toSapDate } from '@/lib/sapWorkCenterCreate';

export const CHANGE_WORK_CENTER_SAMPLE_PAYLOAD = {
  CHANGE: {
    arbpl: '3750EL21',
    werks: '3750',
    verwe: '0005',
    ktext: 'Electrical Depart',
    veran: '100',
    planv: '004',
    vgwts: 'SAP1',
    steus: '',
    items: [{
      kapart: '002', werks: '3750', ktext: 'Test', planr: '001', meins: 'D',
      ngrad: '100', aznor: '1', KAPTER: 'X', fork1: '', fork2: '', fork3: '',
      forkn: 'SAP008', KAPNAME: '', KALID: '', VERSA: '', FORML1: '', KOKRS: '',
      kostl: '3750302010', begda: '20260922', endda: '99991208', begzt: '010',
      endzt: '23:59:59', lstar: '', pause: '1:30:00',
    }],
  },
};

export const CHANGE_WORK_CENTER_SAMPLE_RESPONSE = [{
  MSGV1: '', MSGV2: '', MSGTXT: 'WORK CENTER 3750EL21 SUCCESSFULLY CHANGED', NUMBER: '200',
}];

export const CHANGE_WORK_CENTER_HEADER_KEYS = [
  'arbpl', 'werks', 'verwe', 'ktext', 'veran', 'planv', 'vgwts', 'steus',
] as const;

export const CHANGE_WORK_CENTER_ITEM_KEYS = [
  'kapart', 'werks', 'ktext', 'planr', 'meins', 'ngrad', 'aznor', 'KAPTER',
  'fork1', 'fork2', 'fork3', 'forkn', 'KAPNAME', 'KALID', 'VERSA', 'FORML1',
  'KOKRS', 'kostl', 'begda', 'endda', 'begzt', 'endzt', 'lstar', 'pause',
] as const;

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

  const rows = items.map(item =>
      CHANGE_WORK_CENTER_ITEM_KEYS.reduce<Record<string, string>>((acc, key) => {
        const value = String(item[key] ?? '').trim();
        acc[key] = key === 'begda' || key === 'endda' ? toSapDate(value) : value;
        return acc;
      }, {}),
    );

  return { CHANGE: { ...head, items: rows } };
};

const HIDDEN_ITEM_KEYS = new Set(['FORK1', 'FORK2', 'FORK3', 'KALID', 'VERSA', 'FORML1', 'LSTAR']);

export const buildConfiguredChangeWorkCenterPayload = (
  config: SapApiConfig,
  header: ChangeWorkCenterHeader,
  items: ChangeWorkCenterItem[],
) => {
  const configuredBody = buildRequestBody(config);
  const configuredRoot = configuredBody && typeof configuredBody === 'object' && !Array.isArray(configuredBody)
    ? configuredBody as Record<string, unknown>
    : {};
  const configuredChange = configuredRoot.CHANGE && typeof configuredRoot.CHANGE === 'object'
    ? configuredRoot.CHANGE as Record<string, unknown>
    : configuredRoot;
  const configuredItems = Array.isArray(configuredChange.items) ? configuredChange.items : [];
  const built = buildChangeWorkCenterPayload(header, items).CHANGE;
  const mergedItems = built.items.map((row, index) => {
    const configuredRow = configuredItems[index] && typeof configuredItems[index] === 'object'
      ? configuredItems[index] as Record<string, unknown>
      : {};
    const visibleRow = Object.fromEntries(Object.entries(row).filter(([key]) => !HIDDEN_ITEM_KEYS.has(key.toUpperCase())));
    const loadedHidden = Object.fromEntries(Object.entries(row).filter(([key, value]) => HIDDEN_ITEM_KEYS.has(key.toUpperCase()) && value !== ''));
    return { ...configuredRow, ...visibleRow, ...loadedHidden };
  });
  return { CHANGE: { ...configuredChange, ...built, items: mergedItems } };
};

export const getChangeWorkCenterConfig = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return findActiveConfig('Change Work Center', 'PUT')
    || findActiveConfig('Change WorkCenter', 'PUT')
    || findActiveConfig('Change Work Centre', 'PUT')
    || findActiveConfig('Change Work Cenetr', 'PUT');
};

export const getChangeWorkCenterResult = (body: unknown) => {
  const parsed = getCreateWorkCenterResult(body);
  return {
    ...parsed,
    success: !parsed.failed && (parsed.number === '200' || /successfully changed|changed successfully/i.test(parsed.message)),
  };
};

export const changeWorkCenterInSap = async (
  header: ChangeWorkCenterHeader,
  items: ChangeWorkCenterItem[],
) => {
  const config = await getChangeWorkCenterConfig();
  if (!config) throw new Error('No active Change Work Center API configured in API Settings');

  const payload = buildConfiguredChangeWorkCenterPayload(config, header, items);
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

  return getChangeWorkCenterResult(result.body);
};

// Live SAP Work Center create — DAM endpoint.
// POST /dam/work_center/center?sap-client=300 with header keys + items[].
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

export const CREATE_WORK_CENTER_SAMPLE_PAYLOAD = {
  arbpl: 'MECH03',
  werks: '1083',
  verwe: '0005',
  ktext: 'TEST1',
  planv: '004',
  veran: 'TES',
  vgwts: 'SAP0',
  steus: 'PM01',
  items: [
    {
      ktext: 'TEST1',
      werks: '1083',
      meins: 'H',
      ngrad: '100',
      aznor: '5',
      forkn: 'SAP008',
      kostl: '3104084003',
      begda: '20260827',
      endda: '99991208',
      kapart: '002',
      PLANR: '001',
      begzt: '010000',
      endzt: '23:59:59',
      lstar: '',
      pause: '1:30:00',
    },
  ],
};

export const CREATE_WORK_CENTER_SAMPLE_RESPONSE = [
  { MSGV1: 'MECH03', MSGV2: '', MSGTXT: 'Work Center MECH03 Created Successfully', NUMBER: '200' },
];

export const CREATE_WORK_CENTER_HEADER_KEYS = [
  'arbpl', 'werks', 'verwe', 'ktext', 'planv', 'veran', 'vgwts', 'steus',
] as const;

export const CREATE_WORK_CENTER_ITEM_KEYS = [
  'ktext', 'werks', 'meins', 'ngrad', 'aznor', 'forkn', 'kostl', 'begda', 'endda',
  'kapart', 'PLANR', 'begzt', 'endzt', 'lstar', 'pause',
] as const;

export type CreateWorkCenterHeader = Partial<Record<(typeof CREATE_WORK_CENTER_HEADER_KEYS)[number], string>>;
export type CreateWorkCenterItem = Partial<Record<(typeof CREATE_WORK_CENTER_ITEM_KEYS)[number], string>>;

/** Normalize a date-ish value (2026-08-27, 27/08/2026, 20260827) to YYYYMMDD. */
export const toSapDate = (value: unknown): string => {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (/^\d{8}$/.test(raw)) return raw;
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}${iso[2]}${iso[3]}`;
  const dmy = raw.match(/^(\d{2})[/.](\d{2})[/.](\d{4})$/);
  if (dmy) return `${dmy[3]}${dmy[2]}${dmy[1]}`;
  return raw.replace(/\D/g, '');
};

/** Normalize a time-ish value (01:00, 01:00:00, 010000) to HHMMSS. */
export const toSapTime = (value: unknown): string => {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (/^\d{6}$/.test(raw)) return raw;
  const m = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (m) return `${m[1].padStart(2, '0')}${m[2]}${m[3] ?? '00'}`;
  const digits = raw.replace(/\D/g, '');
  return digits ? digits.padEnd(6, '0').slice(0, 6) : '';
};

const DATE_ITEM_KEYS = ['begda', 'endda'];
const TIME_ITEM_KEYS = ['begzt', 'endzt'];

export const buildCreateWorkCenterPayload = (
  header: CreateWorkCenterHeader,
  items: CreateWorkCenterItem[],
) => {
  const head = CREATE_WORK_CENTER_HEADER_KEYS.reduce<Record<string, string>>((acc, key) => {
    acc[key] = String(header[key] ?? '').trim();
    return acc;
  }, {});

  const rows = items.map(item =>
    CREATE_WORK_CENTER_ITEM_KEYS.reduce<Record<string, string>>((acc, key) => {
      const value = String(item[key] ?? '').trim();
      acc[key] = DATE_ITEM_KEYS.includes(key)
        ? toSapDate(value)
        : TIME_ITEM_KEYS.includes(key)
          ? toSapTime(value)
          : value;
      return acc;
    }, {}),
  );

  return { ...head, items: rows };
};

export const getCreateWorkCenterResult = (body: unknown) => {
  let parsed: unknown = body;
  if (typeof body === 'string') {
    try { parsed = JSON.parse(body); } catch { parsed = body; }
  }
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  const obj = first && typeof first === 'object' ? (first as Record<string, unknown>) : {};
  const message = String(obj.MSGTXT ?? (typeof parsed === 'string' ? parsed : '')).replace(/^"|"$/g, '').trim();
  const number = String(obj.NUMBER ?? '').trim();
  const workCenter = String(obj.MSGV1 ?? '').trim() || (message.match(/Work\s*Center\s+(\S+)/i)?.[1] ?? '');
  const failed = /error|failed|cannot|invalid|not created|no data/i.test(message) || (!!number && number !== '200');

  return {
    message,
    number,
    workCenter,
    failed,
    success: !failed && (number === '200' || /created successfully/i.test(message)),
  };
};

export const getCreateWorkCenterConfig = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return findActiveConfig('Create WorkCenter', 'POST')
    || findActiveConfig('Create Work Center', 'POST')
    || findActiveConfig('Create Work Centre', 'POST')
    || findActiveConfig('work_center', 'POST')
    || findActiveConfig('Work Center', 'POST');
};

export const createWorkCenterInSap = async (
  header: CreateWorkCenterHeader,
  items: CreateWorkCenterItem[],
) => {
  const config = await getCreateWorkCenterConfig();
  if (!config) throw new Error('No active Create WorkCenter API configured in API Settings');

  const payload = buildCreateWorkCenterPayload(header, items);
  const result = await callSapViaProxy({ ...config, method: 'POST' } as SapApiConfig, payload);

  if (result.status < 200 || result.status >= 300) {
    let message = result.body || `Create Work Center failed — ${result.status}`;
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

  return getCreateWorkCenterResult(result.body);
};

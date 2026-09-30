// Live SAP Work Center create — DAM endpoint.
// POST /dam/work_center/center?sap-client=300 with header keys + items[].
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

export const CREATE_WORK_CENTER_SAMPLE_PAYLOAD = {
  arbpl: '3750EL22',
  werks: '3750',
  verwe: '',
  ktext: 'Electrical Department',
  veran: '100',
  planv: '004',
  vgwts: 'SAP0',
  steus: '',
  items: [
    {
      kapart: '002',
      werks: '3750',
      ktext: 'TEST1',
      planr: '001',
      meins: 'H',
      ngrad: '100',
      aznor: '1',
      KAPTER: 'X',
      fork1: '',
      fork2: '',
      fork3: '',
      forkn: 'SAP008',
      KAPNAME: '',
      KALID: '',
      VERSA: '',
      FORML1: '',
      KOKRS: '',
      kostl: '3750302010',
      begda: '20260827',
      endda: '99991208',
      begzt: '010',
      endzt: '23:59:59',
      lstar: '',
      pause: '1:30:00',
    },
  ],
};

export const CREATE_WORK_CENTER_SAMPLE_RESPONSE = [
  { MSGV1: '3750EL22', MSGV2: '', MSGTXT: 'Work Center 3750EL22 Created Successfully', NUMBER: '200' },
];

export const CREATE_WORK_CENTER_HEADER_KEYS = [
  'arbpl', 'werks', 'verwe', 'ktext', 'veran', 'planv', 'vgwts', 'steus',
] as const;

export const CREATE_WORK_CENTER_ITEM_KEYS = [
  'kapart', 'werks', 'ktext', 'planr', 'meins', 'ngrad', 'aznor', 'KAPTER',
  'fork1', 'fork2', 'fork3', 'forkn', 'KAPNAME', 'KALID', 'VERSA', 'FORML1',
  'KOKRS', 'kostl', 'begda', 'endda', 'begzt', 'endzt', 'lstar', 'pause',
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
        : value;
      return acc;
    }, {}),
  );

  return { ...head, items: rows };
};

const HIDDEN_ITEM_KEYS = new Set(['FORK1', 'FORK2', 'FORK3', 'KALID', 'VERSA', 'FORML1', 'LSTAR']);

export const buildConfiguredCreateWorkCenterPayload = (
  config: SapApiConfig,
  header: CreateWorkCenterHeader,
  items: CreateWorkCenterItem[],
) => {
  const configured = buildRequestBody(config);
  const template = configured && typeof configured === 'object' && !Array.isArray(configured)
    ? configured as Record<string, unknown>
    : {};
  const built = buildCreateWorkCenterPayload(header, items);
  const configuredItems = Array.isArray(template.items) ? template.items : [];
  const mergedItems = built.items.map((row, index) => {
    const configuredRow = configuredItems[index] && typeof configuredItems[index] === 'object'
      ? configuredItems[index] as Record<string, unknown>
      : {};
    const visibleRow = Object.fromEntries(Object.entries(row).filter(([key]) => !HIDDEN_ITEM_KEYS.has(key.toUpperCase())));
    return { ...configuredRow, ...visibleRow };
  });
  return { ...template, ...built, items: mergedItems };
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
  const messageVariable2 = String(obj.MSGV2 ?? '').trim();
  const workCenter = String(obj.MSGV1 ?? '').trim() || (message.match(/Work\s*Center\s+(\S+)/i)?.[1] ?? '');
  const failed = /error|failed|cannot|invalid|not created|no data/i.test(message) || (!!number && number !== '200');

  return {
    message,
    number,
    messageVariable2,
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

  const payload = buildConfiguredCreateWorkCenterPayload(config, header, items);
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

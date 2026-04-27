import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const CREATE_WORK_ORDER_SAMPLE_PAYLOAD = {
  AUFNR: '%00000000001',
  AUART: 'YBA1',
  KTEXT: 'TEST MAINTENANCE ORDER VIA API',
  PRIOK: '1',
  INGPR: '910',
  QMNUM: '10000438',
  EQUNR: '10000039',
  TPLNR: 'PLAN',
  IWERK: '1710',
  VAPLZ: 'RES-0100',
  VAWRK: '1710',
  ILART: 'YB1',
  OPERATIONS: [
    {
      STEUS: 'YBM1',
      ARBPL: 'RES-0100',
      WERKS: '1710',
      LTXA1: 'INSPECTION OPERATION',
      ANZZL: '1',
      ARBEH: 'H',
      WORKHOURS: '1',
      ACTIVITY: '10',
      LARNT: '11',
    },
  ],
  COMPONENTS: [
    {
      ITEMNO: '0010',
      MATNR: 'SP001',
      LGORT: '171A',
      PRODUCTTYPE: '',
      ITEM_CAT: 'L',
      MENGE: '1',
      EINHEIT: 'EA',
      MATXT: 'TEST COMPONENT',
    },
  ],
};

export const CREATE_WORK_ORDER_SAMPLE_RESPONSE = [
  {
    MSGTXT: 'Calculation executed',
    NUMBER: '200',
    STATUS: 'TRUE',
  },
  {
    MSGTXT: 'Order %00000000001 saved with number 4001184',
    NUMBER: '200',
    STATUS: 'TRUE',
  },
  {
    MSGTXT: 'BAPI control was ended',
    NUMBER: '200',
    STATUS: 'TRUE',
  },
];

export const CREATE_WORK_ORDER_TEMPLATE_KEY = 'sap_create_work_order_working_payload';
export const CREATE_WORK_ORDER_RESPONSE_KEY = 'sap_create_work_order_last_response';

const CREATE_WORK_ORDER_FIELDS = [
  'AUFNR', 'AUART', 'KTEXT', 'PRIOK', 'INGPR', 'IWERK',
  'EQUNR', 'TPLNR', 'QMNUM', 'VAPLZ', 'VAWRK', 'ILART',
] as const;

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const text = (value: unknown) => String(value ?? '').trim();

const cleanValue = (value: unknown): unknown => {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(cleanValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, cleanValue(item)]),
    );
  }
  return value;
};

const parseSapBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  try { return JSON.parse(body); } catch { return body; }
};

const getSapResponseRows = (body: unknown): Record<string, unknown>[] => {
  const parsed = parseSapBody(body);
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  return rows.filter((row): row is Record<string, unknown> => row !== null && typeof row === 'object');
};

export const normalizeCreateWorkOrderPayload = (payload: unknown) => {
  const source = asRecord(payload);
  const defaults = CREATE_WORK_ORDER_SAMPLE_PAYLOAD as Record<string, unknown>;
  const hasTypedPayload = Object.keys(source).length > 0;
  const normalized = cleanValue(hasTypedPayload ? source : defaults) as Record<string, unknown>;

  CREATE_WORK_ORDER_FIELDS.forEach((key) => {
    if (!hasTypedPayload || normalized[key] === undefined || normalized[key] === null) {
      normalized[key] = text(defaults[key]);
    } else if (typeof normalized[key] === 'string') {
      normalized[key] = text(normalized[key]);
    }
  });

  const operations = Array.isArray(source.OPERATIONS) ? source.OPERATIONS : CREATE_WORK_ORDER_SAMPLE_PAYLOAD.OPERATIONS;
  normalized.OPERATIONS = operations.map(item => cleanValue(asRecord(item)));

  const components = Array.isArray(source.COMPONENTS) ? source.COMPONENTS : CREATE_WORK_ORDER_SAMPLE_PAYLOAD.COMPONENTS;
  normalized.COMPONENTS = components.map(item => cleanValue(asRecord(item)));

  return normalized;
};

export const saveCreateWorkOrderTemplate = (payload: unknown, response?: unknown) => {
  localStorage.setItem(CREATE_WORK_ORDER_TEMPLATE_KEY, JSON.stringify(normalizeCreateWorkOrderPayload(payload)));
  if (response !== undefined) {
    localStorage.setItem(CREATE_WORK_ORDER_RESPONSE_KEY, typeof response === 'string' ? response : JSON.stringify(response));
  }
};

export const loadCreateWorkOrderTemplate = () => {
  try {
    const raw = localStorage.getItem(CREATE_WORK_ORDER_TEMPLATE_KEY);
    return raw ? normalizeCreateWorkOrderPayload(JSON.parse(raw)) : normalizeCreateWorkOrderPayload(CREATE_WORK_ORDER_SAMPLE_PAYLOAD);
  } catch {
    return normalizeCreateWorkOrderPayload(CREATE_WORK_ORDER_SAMPLE_PAYLOAD);
  }
};

export const loadCreateWorkOrderLastResponse = () => localStorage.getItem(CREATE_WORK_ORDER_RESPONSE_KEY) || JSON.stringify(CREATE_WORK_ORDER_SAMPLE_RESPONSE, null, 2);

export const getSapCreateWorkOrderBusinessResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  const rows = getSapResponseRows(body);
  const messages = rows.map(row => String(row.MSGTXT || '').trim()).filter(Boolean);
  const successRow = rows.find(row => String(row.STATUS || '').toUpperCase() === 'TRUE' || String(row.NUMBER || '').trim() === '200');
  const createdMessage = messages.find(message => /created successfully|saved with number/i.test(message));
  const errorMessage = messages.find(message => /data is not available|no data found|not available|internal error|error|failed/i.test(message));
  const first = rows[0] || {};
  const message = createdMessage || errorMessage || messages[0] || String(parsed || '').replace(/^"|"$/g, '').trim();
  const status = String(successRow?.STATUS || first.STATUS || '').toUpperCase();
  const number = String(successRow?.NUMBER || first.NUMBER || '').trim();

  return {
    message,
    number,
    failed: status === 'FALSE' || !!errorMessage,
    success: !errorMessage && (status === 'TRUE' || number === '200' || /created successfully|saved with number/i.test(message)),
  };
};

export const extractCreatedWorkOrderNumber = (body: unknown) => {
  const parsed = parseSapBody(body);
  const messages = getSapResponseRows(body).map(row => String(row.MSGTXT || '').trim()).filter(Boolean);
  const message = messages.find(item => /saved with number|created successfully/i.test(item)) || String(parsed || '').trim();
  return message.match(/saved\s+with\s+number\s+([^\s]+)/i)?.[1]
    || message.match(/order\s+number\s+([^\s]+)\s+created/i)?.[1]
    || '';
};

export const formatCreateWorkOrderSuccessMessage = (body: unknown, payload: unknown) => {
  const business = getSapCreateWorkOrderBusinessResult(body);
  if (business.message) return business.message;
  const normalized = normalizeCreateWorkOrderPayload(payload);
  return `Order number ${String(normalized.AUFNR || '').replace(/^%?0+/, '')} created successfully`;
};

export const callCreateWorkOrder = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapCreateWorkOrderBusinessResult>; displayMessage: string }> => {
  const writeConfig = { ...config, method: 'POST' } as SapApiConfig;
  const normalizedPayload = normalizeCreateWorkOrderPayload(payload);
  const result = await callSapViaProxy(writeConfig, normalizedPayload);
  return {
    ...result,
    business: getSapCreateWorkOrderBusinessResult(result.body),
    displayMessage: formatCreateWorkOrderSuccessMessage(result.body, normalizedPayload),
  };
};

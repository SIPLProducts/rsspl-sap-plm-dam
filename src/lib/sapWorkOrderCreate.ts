import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const CREATE_WORK_ORDER_SAMPLE_PAYLOAD = {
  AUFNR: '%00000000001',
  AUART: 'YBA1',
  KTEXT: 'TEST',
  PRIOK: '1',
  INGPR: '910',
  IWERK: '1710',
  EQUNR: '10000039',
  TPLNR: 'PLAN',
  QMNUM: '10000438',
  VAPLZ: 'RES-0100',
  VAWRK: '1710',
  ILART: 'YB1',
  OPERATIONS: [
    {
      LARNT: '0110',
      ARBPL: 'RES-0100',
      WERKS: '1710',
      STEUS: 'YBM1',
      LTXA1: 'testing',
    },
  ],
  COMPONENTS: [
    {
      MATNR: 'SP001',
      LGORT: '171A',
    },
  ],
};

export const CREATE_WORK_ORDER_SAMPLE_RESPONSE = [
  {
    MSGTXT: 'Order number 4000659 created successfully',
    NUMBER: '200',
    STATUS: 'TRUE',
  },
  {
    MSGTXT: 'BAPI control was ended',
    NUMBER: '002',
    STATUS: '',
  },
];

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

export const getSapCreateWorkOrderBusinessResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  const obj = first && typeof first === 'object' ? first as Record<string, unknown> : {};
  const message = String(obj.MSGTXT || parsed || '').replace(/^"|"$/g, '').trim();
  const status = String(obj.STATUS || '').toUpperCase();
  const number = String(obj.NUMBER || '').trim();

  return {
    message,
    number,
    failed: status === 'FALSE' || /data is not available|no data found|not available|internal error|error|failed/i.test(message),
    success: status === 'TRUE' || number === '200' || /created successfully/i.test(message),
  };
};

export const extractCreatedWorkOrderNumber = (body: unknown) => {
  const parsed = parseSapBody(body);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  const obj = first && typeof first === 'object' ? first as Record<string, unknown> : {};
  const message = String(obj.MSGTXT || parsed || '').trim();
  return message.match(/order\s+number\s+([^\s]+)\s+created/i)?.[1] || '';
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

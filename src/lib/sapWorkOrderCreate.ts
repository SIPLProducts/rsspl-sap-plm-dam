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

const parseSapBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  try { return JSON.parse(body); } catch { return body; }
};

export const normalizeCreateWorkOrderPayload = (payload: unknown) => {
  const source = asRecord(payload);
  const defaults = CREATE_WORK_ORDER_SAMPLE_PAYLOAD as Record<string, unknown>;
  const normalized = CREATE_WORK_ORDER_FIELDS.reduce<Record<string, unknown>>((acc, key) => {
    acc[key] = text(source[key] ?? defaults[key]);
    return acc;
  }, {});

  const operations = Array.isArray(source.OPERATIONS) ? source.OPERATIONS : CREATE_WORK_ORDER_SAMPLE_PAYLOAD.OPERATIONS;
  normalized.OPERATIONS = operations.map(item => {
    const op = asRecord(item);
    const fallback = CREATE_WORK_ORDER_SAMPLE_PAYLOAD.OPERATIONS[0];
    return {
      LARNT: text(op.LARNT ?? fallback.LARNT),
      ARBPL: text(op.ARBPL ?? fallback.ARBPL),
      WERKS: text(op.WERKS ?? fallback.WERKS),
      STEUS: text(op.STEUS ?? fallback.STEUS),
      LTXA1: text(op.LTXA1 ?? fallback.LTXA1),
    };
  });

  const components = Array.isArray(source.COMPONENTS) ? source.COMPONENTS : CREATE_WORK_ORDER_SAMPLE_PAYLOAD.COMPONENTS;
  normalized.COMPONENTS = components.map(item => {
    const component = asRecord(item);
    const fallback = CREATE_WORK_ORDER_SAMPLE_PAYLOAD.COMPONENTS[0];
    return {
      MATNR: text(component.MATNR ?? fallback.MATNR),
      LGORT: text(component.LGORT ?? fallback.LGORT),
    };
  });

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

import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const ORDER_CONFIRMATION_SAMPLE_PAYLOAD = {
  AUFNRD: '4000775',
  RUECK: '2256',
  VORNR: '0010',
  AUERU: 'X',
  LEKNW: '',
  BEMOT: '',
  AUSOR: '',
  OFMNW_2: '',
  OFMNU: 'H',
  IDAUR: '',
  IDAUE: 'H',
  PEDD: '',
  PEDZ: '',
  ISDD: '2025-04-13',
  IEDD: '2025-04-13',
  ISDZ: '',
  IEDZ: '',
  GRUND: '',
  LTXA1: 'Replaced pump seal',
};

export const ORDER_CONFIRMATION_FETCH_SAMPLE_PAYLOAD = {
  ORDER: '4000775',
};

export const ORDER_CONFIRMATION_FETCH_SAMPLE_RESPONSE = [
  {
    AUFNR: '4000775',
    AUART: 'YBA1',
    KTEXT: '',
    PRIOK: '',
    QMNUM: '',
    TPLNR: '1710-SPA-SAC-PLAR2-DSBA',
    EQUNR: '',
    INGPR: '920',
    IWERK: '1710',
    VAPLZ: 'RES-0100',
    VAWRK: '',
    ILART: 'YB1',
    LARNT: 'YB1',
    OPERATIONS: [
      {
        LARNT: '11',
        ARBPL: 'RES-0100',
        WERKS: '1710',
        STEUS: 'YBM1',
        LTXA1: 'TEST 123',
        ANZZL: 1,
        ARBEH: 'H',
        ACTIVITY: '0010',
        WORKHOURS: 2.0,
      },
    ],
    COMPONENTS: [
      {
        ITEMNO: '0010',
        MATNR: 'SP001',
        LGORT: '171B',
        MENGE: 2.000,
        PRODUCTTYPE: '1',
        ITEM_CAT: 'L',
      },
    ],
  },
];

const ORDER_CONFIRMATION_FIELDS = Object.keys(ORDER_CONFIRMATION_SAMPLE_PAYLOAD);

const parseSapBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  try { return JSON.parse(body); } catch { return body; }
};

const clonePayload = (payload: unknown): Record<string, unknown> => JSON.parse(JSON.stringify(payload || {}));

export const normalizeOrderConfirmationPayload = (payload: unknown) => {
  const source = clonePayload(payload);
  const defaults = ORDER_CONFIRMATION_SAMPLE_PAYLOAD as Record<string, unknown>;

  const normalized = ORDER_CONFIRMATION_FIELDS.reduce<Record<string, unknown>>((acc, key) => {
    acc[key] = source[key] ?? defaults[key] ?? '';
    return acc;
  }, {});

  if (String(normalized.AUERU || '').toUpperCase() === 'X') {
    normalized.OFMNW_2 = '';
  }

  return normalized;
};

export const getSapOrderConfirmationBusinessResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  const obj = first && typeof first === 'object' ? first as Record<string, unknown> : {};
  const message = String(obj.MSGTXT || parsed || '').replace(/^"|"$/g, '').trim();
  const status = String(obj.STATUS || '').toUpperCase();
  const number = String(obj.NUMBER || '').trim();

  return {
    message,
    number,
    failed: status === 'FALSE' || /data is not available|no data found|not available|error|failed/i.test(message),
    success: status === 'TRUE' || number === '200' || /saved successfully/i.test(message),
  };
};

export const formatOrderConfirmationSuccessMessage = (body: unknown, payload: unknown) => {
  const business = getSapOrderConfirmationBusinessResult(body);
  if (business.message) return business.message;

  const normalized = normalizeOrderConfirmationPayload(payload);
  const orderNumber = String(normalized.AUFNRD || '').trim();
  return `Confirmation of order ${orderNumber} saved successfully`;
};

export const normalizeOrderConfirmationFetchPayload = (payload: unknown) => {
  const source = clonePayload(payload);
  return { ORDER: String(source.ORDER || source.AUFNRD || ORDER_CONFIRMATION_FETCH_SAMPLE_PAYLOAD.ORDER).trim() };
};

export const parseOrderDetailsResponse = (body: unknown) => {
  const parsed = parseSapBody(body);
  return Array.isArray(parsed) ? parsed[0] : parsed;
};

export const callOrderConfirmationDetails = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { orderDetails: unknown }> => {
  const method = (config.method || 'POST').toUpperCase();
  const fetchConfig = { ...config, method } as SapApiConfig;
  const normalizedPayload = normalizeOrderConfirmationFetchPayload(payload);
  const result = await callSapViaProxy(fetchConfig, normalizedPayload);
  return { ...result, orderDetails: parseOrderDetailsResponse(result.body) };
};

export const callOrderConfirmation = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapOrderConfirmationBusinessResult>; displayMessage: string }> => {
  const method = (config.method || 'POST').toUpperCase();
  const writeConfig = { ...config, method } as SapApiConfig;
  const normalizedPayload = normalizeOrderConfirmationPayload(payload);
  const result = await callSapViaProxy(writeConfig, normalizedPayload);
  return {
    ...result,
    business: getSapOrderConfirmationBusinessResult(result.body),
    displayMessage: formatOrderConfirmationSuccessMessage(result.body, normalizedPayload),
  };
};
import { buildRequestBody, callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const ORDER_CONFIRMATION_SAMPLE_PAYLOAD = {
  AUFNRD: '250000000002',
  RUECK: '',
  VORNR: '0030',
  PLANT: '3750',
  WORK_CNTR: '3750OP',
  PERS_NO: '',
  POSTG_DATE: '20260927',
  ACT_WORK: 1.0,
  UN_WORK: 'HR',
  AUERU: 'X',
  LEKNW: 'X',
  BEMOT: '',
  AUSOR: '',
  OFMNW_2: '',
  OFMNU: 'HR',
  ISDD: '',
  ISDZ: '',
  IEDD: '',
  ISDZ: '',
  IEDZ: '',
  GRUND: '',
  LTXA1: 'Gearbox Oil Level Check',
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
  let parsed = body;
  for (let depth = 0; depth < 3; depth += 1) {
    if (typeof parsed === 'string') {
      try { parsed = JSON.parse(parsed); } catch { return parsed; }
      continue;
    }
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && 'body' in parsed) {
      parsed = (parsed as Record<string, unknown>).body;
      continue;
    }
    break;
  }
  return parsed;
};

const clonePayload = (payload: unknown): Record<string, unknown> => JSON.parse(JSON.stringify(payload || {}));

export const normalizeOrderConfirmationPayload = (payload: unknown) => {
  const source = clonePayload(payload);
  const defaults = ORDER_CONFIRMATION_SAMPLE_PAYLOAD as Record<string, unknown>;

  const normalized = ORDER_CONFIRMATION_FIELDS.reduce<Record<string, unknown>>((acc, key) => {
    acc[key] = source[key] ?? defaults[key] ?? '';
    return acc;
  }, {});

  const actualWork = normalized.ACT_WORK;
  if (typeof actualWork === 'string' && actualWork.trim() !== '') {
    const numericActualWork = Number(actualWork);
    if (Number.isFinite(numericActualWork)) normalized.ACT_WORK = numericActualWork;
  }

  ['POSTG_DATE', 'ISDD', 'IEDD'].forEach((key) => {
    if (typeof normalized[key] === 'string') normalized[key] = normalized[key].replaceAll('-', '');
  });

  return normalized;
};

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

/** Merge the current form values into the endpoint's configured SAP payload template. */
export const buildOrderConfirmationPayload = (config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>, form: unknown) => {
  const source = asRecord(form);
  const template = buildRequestBody(config) ?? ORDER_CONFIRMATION_SAMPLE_PAYLOAD;
  const templateRecord = asRecord(template);
  const rootKey = (config.bodyRootKey || '').trim();
  const configuredValues = rootKey ? asRecord(templateRecord[rootKey]) : templateRecord;
  const value = (primary: string, legacy?: string) => source[primary] ?? (legacy ? source[legacy] : undefined);

  const merged = {
    ...configuredValues,
    AUFNRD: value('AUFNRD'),
    RUECK: value('RUECK'),
    VORNR: value('VORNR'),
    PLANT: value('PLANT'),
    WORK_CNTR: value('WORK_CNTR'),
    PERS_NO: value('PERS_NO'),
    POSTG_DATE: value('POSTG_DATE'),
    ACT_WORK: value('ACT_WORK', 'OFMNW_2'),
    UN_WORK: value('UN_WORK'),
    AUERU: value('AUERU'),
    LEKNW: value('LEKNW'),
    BEMOT: value('BEMOT'),
    AUSOR: value('AUSOR'),
    OFMNW_2: value('OFMNW_2'),
    OFMNU: value('OFMNU', 'IDAUE'),
    ISDD: value('ISDD'),
    ISDZ: value('ISDZ'),
    IEDD: value('IEDD'),
    IEDZ: value('IEDZ'),
    GRUND: value('GRUND'),
    LTXA1: value('LTXA1'),
  };

  Object.keys(merged).forEach((key) => {
    if (merged[key] === undefined) delete merged[key];
  });
  const normalized = normalizeOrderConfirmationPayload(merged);
  return rootKey ? { ...templateRecord, [rootKey]: normalized } : normalized;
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
    status,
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
  const fetchConfig = { ...config, method: 'POST' } as SapApiConfig;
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
  const normalizedPayload = buildOrderConfirmationPayload(config, payload);
  const result = await callSapViaProxy(writeConfig, normalizedPayload);
  return {
    ...result,
    business: getSapOrderConfirmationBusinessResult(result.body),
    displayMessage: formatOrderConfirmationSuccessMessage(result.body, normalizedPayload),
  };
};
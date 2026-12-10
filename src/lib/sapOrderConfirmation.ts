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
    if (typeof normalized[key] === 'string') normalized[key] = normalized[key].replace(/-/g, '');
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
    ...source,
    AUFNRD: value('AUFNRD'),
    RUECK: value('RUECK'),
    VORNR: value('VORNR'),
    ACT_WORK: value('ACT_WORK', 'OFMNW_2'),
    UN_WORK: value('UN_WORK'),
    AUERU: value('AUERU'),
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
    success: status !== 'FALSE' && (status === 'TRUE' || number === '200' || /saved successfully/i.test(message)),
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
/* ---------- Mass Fetch (ACTION=MASS_FETCH on /dam/iw41/confirmation) ---------- */

const templateAction = (cfg: Pick<SapApiConfig, 'bodyTemplate'>) => {
  try {
    const t = typeof cfg.bodyTemplate === 'string' ? JSON.parse(cfg.bodyTemplate || '{}') : cfg.bodyTemplate;
    return String((t as any)?.ACTION || '').trim().toUpperCase();
  } catch { return ''; }
};

/** Identified by ACTION=MASS_FETCH in the body template, else a POST to /dam/iw41/confirmation named "mass fetch". */
export const pickMassFetchConfig = (configs: SapApiConfig[]): SapApiConfig | undefined => {
  const active = configs.filter(c => c.status === 'Active' && String(c.method).toUpperCase() === 'POST');
  return active.find(c => templateAction(c) === 'MASS_FETCH')
    || active.find(c => /\/dam\/iw41\/confirmation/i.test(c.endpointPath || '') && templateAction(c) === 'FETCH')
    || active.find(c => /\/dam\/iw41\/confirmation/i.test(c.endpointPath || '') && /mass\s*fetch/i.test(c.name || ''));
};

/** Display Order Confirmation: active PUT on /dam/iw41/confirmation with ACTION=FETCH_DISPLAY (fallback: that name). */
export const pickFetchDisplayConfig = (configs: SapApiConfig[]): SapApiConfig | undefined => {
  const active = configs.filter(c => c.status === 'Active' && String(c.method).toUpperCase() === 'PUT' && /\/dam\/iw41\/confirmation/i.test(c.endpointPath || ''));
  const plain = active.filter(c => !isCancelDisplay(c));
  return plain.find(c => templateAction(c) === 'FETCH_DISPLAY') || plain.find(c => /display\s*order\s*confirmation/i.test(c.name || ''));
};

const templateCancel = (c: SapApiConfig) => { try { const p = typeof c.bodyTemplate === 'string' ? JSON.parse(c.bodyTemplate || '{}') : c.bodyTemplate; return String((p as any)?.CANCEL ?? '').trim().toUpperCase(); } catch { return ''; } };
const isCancelDisplay = (c: SapApiConfig) => (templateAction(c) === 'FETCH_DISPLAY' && templateCancel(c) === 'X') || /cancel\s*display/i.test(c.name || '');

/** Cancel Confirmation read: active PUT on /dam/iw41/confirmation with ACTION=FETCH_DISPLAY and CANCEL=X (fallback: name "cancel display"). */
export const pickCancelDisplayConfig = (configs: SapApiConfig[]): SapApiConfig | undefined =>
  configs.filter(c => c.status === 'Active' && String(c.method).toUpperCase() === 'PUT' && /\/dam\/iw41\/confirmation/i.test(c.endpointPath || '')).find(isCancelDisplay);

export const buildCancelDisplayPayload = (cfg: Pick<SapApiConfig, 'bodyTemplate'>, order: string) => ({ ...buildFetchDisplayPayload(cfg, order), ACTION: 'FETCH_DISPLAY', CANCEL: 'X' });

export const callOrderConfirmationCancelDisplay = async (config: SapApiConfig, order: string) => {
  const result = await callSapViaProxy({ ...config, method: 'PUT' } as SapApiConfig, buildCancelDisplayPayload(config, order));
  const isHtml = typeof result.body === 'string' && /^\s*</.test(result.body);
  return { ...result, isHtml };
};

export const buildFetchDisplayPayload = (cfg: Pick<SapApiConfig, 'bodyTemplate'>, order: string) => {
  let t: Record<string, unknown> = {};
  try { const p = typeof cfg.bodyTemplate === 'string' ? JSON.parse(cfg.bodyTemplate || '{}') : cfg.bodyTemplate; if (p && typeof p === 'object' && !Array.isArray(p)) t = p as any; } catch { /* ignore */ }
  return { ACTION: 'FETCH_DISPLAY', CANCEL: '', ...t, ORDER: String(order).trim() };
};

export const callOrderConfirmationFetchDisplay = async (config: SapApiConfig, order: string) => {
  const result = await callSapViaProxy({ ...config, method: 'PUT' } as SapApiConfig, buildFetchDisplayPayload(config, order));
  const isHtml = typeof result.body === 'string' && /^\s*</.test(result.body);
  return { ...result, isHtml };
};

export const buildMassFetchPayload = (cfg: Pick<SapApiConfig, 'bodyTemplate'>, order: string) => {
  let t: Record<string, unknown> = {};
  try { const p = typeof cfg.bodyTemplate === 'string' ? JSON.parse(cfg.bodyTemplate || '{}') : cfg.bodyTemplate; if (p && typeof p === 'object' && !Array.isArray(p)) t = p as any; } catch { /* ignore */ }
  return { ...t, ORDER: String(order).trim() };
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Flatten SAP mass-fetch rows into the screen's order-details shape (OPERATIONS rows). */
export const parseMassFetchResponse = (body: unknown) => {
  let parsed = parseSapBody(body);
  if (isObj(parsed)) {
    const arr = Object.values(parsed).find(Array.isArray);
    parsed = arr ?? [parsed];
  }
  const rows = (Array.isArray(parsed) ? parsed : []).filter(isObj);
  const operations = rows.map(r => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(r)) if (!isObj(v) && !Array.isArray(v)) out[k] = v;
    if (isObj(r.CONFIRMATION_INPUT)) for (const [k, v] of Object.entries(r.CONFIRMATION_INPUT)) if (!isObj(v)) out[k] = v;
    if (isObj(r.TOTAL_CONFIRMATION_DATA)) for (const [k, v] of Object.entries(r.TOTAL_CONFIRMATION_DATA)) if (!isObj(v)) out[`TOTAL_${k}`] = v;
    out.ACTIVITY = out.OPERATION;
    if (isObj(r.HEADER_DATA) && String(r.HEADER_DATA.SYSTEM_STATUS ?? '').trim()) out.LINE_SYSTEM_STATUS = String(r.HEADER_DATA.SYSTEM_STATUS);
    return out;
  }).filter(r => Object.values(r).some(v => String(v ?? '').trim() !== '' && String(v) !== '0000-00-00'));
  const header = rows.map(r => r.HEADER_DATA).find(isObj) || {};
  if (!operations.length) return null;
  return {
    AUFNR: String(header.ORDER || operations[0].ORDER || ''),
    KTEXT: String(header.ORDER_DESCRIPTION || ''),
    SYSTEM_STATUS: String(header.SYSTEM_STATUS || ''),
    MASS_FETCH: true,
    OPERATIONS: operations,
  };
};

/** Mass-fetch keys -> existing Confirmation Data form keys (applied only when the form has the key). */
export const MASS_FETCH_FORM_ALIASES: Record<string, string[]> = {
  OPERATION: ['VORNR'], SUB_OPERATION: ['UVORN'], CONFIRMATION_NUMBER: ['RUECK'], CONFIRMATION_COUNTER: ['RMZHL'],
  WORK_CENTER: ['WORK_CNTR', 'ARBPL'], PLANT: ['PLANT', 'WERKS'], ACTUAL_WORK: ['ACT_WORK', 'ISMNW'], UNIT: ['UN_WORK', 'ARBEH'],
  FINAL_CONFIRMATION: ['AUERU'], NO_REMAINING_WORK: ['LEKNW'], CLEAR_OPEN_RESERVATIONS: ['AUSOR'], POSTING_DATE: ['BUDAT'],
  ACCOUNTING_INDICATOR: ['BEMOT'], REMAINING_WORK: ['OFMNW'], REMAINING_WORK_UNIT: ['OFMNU'], ACTUAL_DURATION: ['IDAUR'],
  ACTUAL_DURATION_UNIT: ['IDAUE'], WORK_START_DATE: ['ISDD'], WORK_START_TIME: ['ISDZ'], WORK_FINISH_DATE: ['IEDD'],
  WORK_FINISH_TIME: ['IEDZ'], FORECAST_END_DATE: ['PEDD'], FORECAST_END_TIME: ['PEDZ'], REASON: ['GRUND'],
  CONFIRMATION_TEXT: ['LTXA1_CONF', 'CONF_TEXT'], OPERATION_SHORT_TEXT: ['LTXA1'],
};

export const mapMassFetchRowToForm = <T extends Record<string, unknown>>(prev: T, row: Record<string, unknown>): T => {
  const next: Record<string, unknown> = { ...prev };
  for (const [src, targets] of Object.entries(MASS_FETCH_FORM_ALIASES)) {
    const v = row[src];
    if (v === undefined || v === null || String(v).trim() === '' || String(v) === '0000-00-00') continue;
    for (const t of targets) if (t in prev) next[t] = typeof prev[t] === 'number' ? Number(v) : String(v);
  }
  return next as T;
};

export const callOrderConfirmationMassFetch = async (config: SapApiConfig, order: string) => {
  const payload = buildMassFetchPayload(config, order);
  const result = await callSapViaProxy({ ...config, method: 'POST' } as SapApiConfig, payload);
  const isHtml = typeof result.body === 'string' && /^\s*</.test(result.body);
  return { ...result, isHtml, orderDetails: isHtml ? null : parseMassFetchResponse(result.body) };
};

/** True only for the flat single-line confirmation body; ACTION-based or row-list bodies (e.g. MASS_CREATE) must be sent as typed. */
export const isSingleLineOrderConfirmationBody = (payload: unknown): boolean => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;
  const obj = payload as Record<string, unknown>;
  if (Object.keys(obj).some(k => k.toUpperCase() === 'ACTION')) return false;
  return !Object.values(obj).some(v => Array.isArray(v));
};

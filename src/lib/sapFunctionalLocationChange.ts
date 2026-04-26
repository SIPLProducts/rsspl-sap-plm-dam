import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const CHANGE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD = {
  CHANGE: {
    FUNCLOC: 'PLAN-014',
    EQART: '9300',
    START_FROM: '2025-02-18',
    IWERK: '1710',
    KTX01: 'Sample TEST',
    SWERK: '1710',
    STORT: 'YB_1707',
    BEBER: 'YAG',
    LGWID: '',
    KOSTL: '17101101',
    BUKRS: '1710',
    TPLKZ: 'A',
    FLTYP: 'M',
    TPLMA: 'PLAN',
  },
};

export const CHANGE_FUNCTIONAL_LOCATION_SAMPLE_RESPONSE = {
  MSGTXT: 'Function Location PLAN-014 updated successfully.',
  NUMBER: '200',
};

const CHANGE_FUNCTIONAL_LOCATION_FIELDS = Object.keys(CHANGE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD.CHANGE);

const parseSapBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  try { return JSON.parse(body); } catch { return body; }
};

const clonePayload = (payload: unknown): Record<string, unknown> => JSON.parse(JSON.stringify(payload || {}));

export const normalizeChangeFunctionalLocationPayload = (payload: unknown) => {
  const next = clonePayload(payload);
  const source = { ...((next.CHANGE as Record<string, unknown>) || next) } as Record<string, unknown>;
  if (!source.FUNCLOC && source.TPLNR) source.FUNCLOC = source.TPLNR;
  if (!source.FUNCLOC) return clonePayload(CHANGE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD);

  const defaults = CHANGE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD.CHANGE as Record<string, unknown>;
  const change = CHANGE_FUNCTIONAL_LOCATION_FIELDS.reduce<Record<string, unknown>>((acc, key) => {
    acc[key] = source[key] ?? defaults[key] ?? '';
    return acc;
  }, {});
  return { CHANGE: change };
};

export const getSapFunctionalLocationChangeBusinessResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  const obj = first && typeof first === 'object' ? first as Record<string, unknown> : {};
  const message = String(obj.MSGTXT || parsed || '').replace(/^"|"$/g, '').trim();
  const number = String(obj.NUMBER || '').trim();
  const status = String(obj.STATUS || '').toUpperCase();

  return {
    message,
    failed: status === 'FALSE' || /data is not available|no data found|not available|internal error|error|failed/i.test(message),
    success: number === '200' || status === 'TRUE' || /function location .*updated successfully|updated successfully/i.test(message),
  };
};

export const callChangeFunctionalLocation = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapFunctionalLocationChangeBusinessResult> }> => {
  const method = (config.method || 'POST').toUpperCase();
  const writeConfig = { ...config, method } as SapApiConfig;
  const result = await callSapViaProxy(writeConfig, normalizeChangeFunctionalLocationPayload(payload));
  return { ...result, business: getSapFunctionalLocationChangeBusinessResult(result.body) };
};
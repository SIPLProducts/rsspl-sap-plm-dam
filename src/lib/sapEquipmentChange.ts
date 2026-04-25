import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const CHANGE_EQUIPMENT_SAMPLE_PAYLOAD = {
  CHANGE: {
    STTXT: 'AVLB',
    EQUNR: '217100093',
    EQTYP: 'M',
    EQART: '9500',
    IWERK: '1710',
    KTX01: 'TEST',
    HERST: '',
    BAUJJ: '2014',
    BAUMM: '11',
    WARRANTY_START: '',
    WARRANTY_END: '',
    SWERK: '1710',
    STORT: '',
    LGWID: '',
    KOSTL: '0017101701',
    ZEQ_FILE: '',
    ZEQ_PATH: '',
  },
};

const CHANGE_EQUIPMENT_FIELDS = Object.keys(CHANGE_EQUIPMENT_SAMPLE_PAYLOAD.CHANGE);

const parseSapBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  try { return JSON.parse(body); } catch { return body; }
};

export const getSapEquipmentBusinessResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  const obj = first && typeof first === 'object' ? first as Record<string, unknown> : {};
  const message = String(obj.MSGTXT || parsed || '').replace(/^"|"$/g, '').trim();
  const status = String(obj.STATUS || '').toUpperCase();
  const number = String(obj.NUMBER || '').trim();

  return {
    message,
    failed: status === 'FALSE' || /data is not available|no data found|not available|error|failed/i.test(message),
    success: status === 'TRUE' || status === 'S' || number === '200' || /updated successfully|equipment .*updated/i.test(message),
  };
};

const extractSapCookieHeader = (headers: Record<string, unknown> = {}): string => {
  const rawSetCookie = headers['set-cookie'] || headers['Set-Cookie'];
  if (!rawSetCookie) return '';
  return (Array.isArray(rawSetCookie) ? rawSetCookie : [String(rawSetCookie)])
    .map((cookie) => String(cookie).split(';')[0].trim())
    .filter(Boolean)
    .join('; ');
};

const clonePayload = (payload: unknown): Record<string, unknown> => JSON.parse(JSON.stringify(payload || {}));

export const normalizeChangeEquipmentPayload = (payload: unknown) => {
  const next = clonePayload(payload);
  const source = { ...((next.CHANGE as Record<string, unknown>) || next) } as Record<string, unknown>;
  if (!source.STORT && source.PMLOC) source.STORT = source.PMLOC;
  if (!source.EQUNR) return clonePayload(CHANGE_EQUIPMENT_SAMPLE_PAYLOAD);

  const defaults = CHANGE_EQUIPMENT_SAMPLE_PAYLOAD.CHANGE as Record<string, unknown>;
  const change = CHANGE_EQUIPMENT_FIELDS.reduce<Record<string, unknown>>((acc, key) => {
    acc[key] = source[key] ?? defaults[key] ?? '';
    return acc;
  }, {});
  return { CHANGE: change };
};

export const callChangeEquipment = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapEquipmentBusinessResult> }> => {
  const method = (config.method || 'POST').toUpperCase();
  const writeConfig = { ...config, method } as SapApiConfig;

  // This custom SAP endpoint accepts the same payload directly from API Settings.
  // Do not run a CSRF preflight here; it can create a different SAP session/flow
  // than the working test request and trigger server-side required-field errors.

  const result = await callSapViaProxy(writeConfig, normalizeChangeEquipmentPayload(payload));
  return { ...result, business: getSapEquipmentBusinessResult(result.body) };
};
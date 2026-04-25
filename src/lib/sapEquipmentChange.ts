import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const CHANGE_EQUIPMENT_SAMPLE_PAYLOAD = {
  CHANGE: {
    EQUNR: '10000065',
    EQTYP: 'M',
    EQART: '9300',
    IWERK: '1710',
    KTX01: 'Sample Equipment Description1',
    SWERK: '1710',
    PMLOC: 'YB_1707',
    KOSTL: '17101101',
    BUKRS: '1710',
  },
};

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
  const change = { ...((next.CHANGE as Record<string, unknown>) || next) } as Record<string, unknown>;
  if (!change.EQUNR) return clonePayload(CHANGE_EQUIPMENT_SAMPLE_PAYLOAD);
  next.CHANGE = change;
  return next;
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
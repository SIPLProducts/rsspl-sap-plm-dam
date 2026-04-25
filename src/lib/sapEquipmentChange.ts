import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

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
  next.CHANGE = change;
  return next;
};

export const callChangeEquipment = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapEquipmentBusinessResult> }> => {
  const method = (config.method || 'POST').toUpperCase();
  const writeConfig = { ...config, method } as SapApiConfig;

  try {
    const csrfResult = await callSapViaProxy({ ...writeConfig, method: 'GET' });
    const csrfToken = csrfResult.headers?.['x-csrf-token'] || csrfResult.headers?.['X-CSRF-Token'] || '';
    const csrfCookie = extractSapCookieHeader(csrfResult.headers as Record<string, unknown>);
    if (csrfToken) (writeConfig as any)._csrfToken = csrfToken;
    if (csrfCookie) (writeConfig as any)._csrfCookie = csrfCookie;
  } catch (error) {
    console.warn('Could not fetch SAP CSRF token for Change Equipment:', error);
  }

  const result = await callSapViaProxy(writeConfig, normalizeChangeEquipmentPayload(payload));
  return { ...result, business: getSapEquipmentBusinessResult(result.body) };
};
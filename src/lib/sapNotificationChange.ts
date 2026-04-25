import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const stripSapLeadingZeros = (value: unknown): string => {
  const raw = String(value ?? '').trim();
  return raw.replace(/^0+/, '') || raw;
};

export const extractSapRows = (payload: unknown): Record<string, unknown>[] => {
  if (Array.isArray(payload)) return payload as Record<string, unknown>[];
  if (!payload || typeof payload !== 'object') return [];
  const obj = payload as Record<string, unknown>;
  const dObj = obj.d as Record<string, unknown> | undefined;
  if (dObj && Array.isArray(dObj.results)) return dObj.results as Record<string, unknown>[];
  if (Array.isArray(obj.results)) return obj.results as Record<string, unknown>[];
  if (Array.isArray(obj.value)) return obj.value as Record<string, unknown>[];
  if (Array.isArray(obj.data)) return obj.data as Record<string, unknown>[];
  if (dObj && typeof dObj === 'object') return [dObj];
  return [];
};

export const parseSapBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  try { return JSON.parse(body); } catch { return body; }
};

export const getSapBusinessResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  const obj = first && typeof first === 'object' ? first as Record<string, unknown> : {};
  const message = String(obj.MSGTXT || parsed || '').replace(/^"|"$/g, '').trim();
  const status = String(obj.STATUS || '').toUpperCase();

  return {
    message,
    failed: status === 'FALSE' || /data is not available|no data found|not available|error|failed/i.test(message),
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

const withQmnumVariant = (payload: unknown, qmnum: string, includeRoot: boolean) => {
  const next = clonePayload(payload);
  const change = { ...((next.CHANGE as Record<string, unknown>) || {}), QMNUM: qmnum };
  next.CHANGE = change;
  if (includeRoot) next.QMNUM = qmnum;
  else delete next.QMNUM;
  return next;
};

const buildChangeAttempts = (payload: unknown) => {
  const base = clonePayload(payload);
  const change = (base.CHANGE as Record<string, unknown>) || {};
  const qmnum = String(change.QMNUM || base.QMNUM || '').trim();
  const rawQmnum = stripSapLeadingZeros(qmnum);
  const paddedQmnum = rawQmnum ? rawQmnum.padStart(12, '0') : qmnum;

  const variants = [
    { label: 'configured payload', body: base },
    ...(paddedQmnum && paddedQmnum !== qmnum ? [{ label: '12-digit QMNUM', body: withQmnumVariant(base, paddedQmnum, false) }] : []),
    ...(rawQmnum && rawQmnum !== qmnum ? [{ label: 'raw QMNUM', body: withQmnumVariant(base, rawQmnum, false) }] : []),
    ...(paddedQmnum ? [{ label: 'root + 12-digit QMNUM', body: withQmnumVariant(base, paddedQmnum, true) }] : []),
    ...(rawQmnum ? [{ label: 'root + raw QMNUM', body: withQmnumVariant(base, rawQmnum, true) }] : []),
  ];

  const seen = new Set<string>();
  return variants.filter((attempt) => {
    const key = JSON.stringify(attempt.body);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const callChangeNotification = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapBusinessResult>; attemptLabel: string; attempts: string[] }> => {
  const method = (config.method || 'PUT').toUpperCase();
  const writeConfig = { ...config, method } as SapApiConfig;

  try {
    const csrfResult = await callSapViaProxy({ ...writeConfig, method: 'GET' });
    const csrfToken = csrfResult.headers?.['x-csrf-token'] || csrfResult.headers?.['X-CSRF-Token'] || '';
    const csrfCookie = extractSapCookieHeader(csrfResult.headers as Record<string, unknown>);
    if (csrfToken) (writeConfig as any)._csrfToken = csrfToken;
    if (csrfCookie) (writeConfig as any)._csrfCookie = csrfCookie;
  } catch (error) {
    console.warn('Could not fetch SAP CSRF token for Change Notification:', error);
  }

  let lastResult: SapProxyResult | null = null;
  let lastBusiness = getSapBusinessResult('');
  const attempts: string[] = [];

  for (const attempt of buildChangeAttempts(payload)) {
    attempts.push(attempt.label);
    const result = await callSapViaProxy(writeConfig, attempt.body);
    const business = getSapBusinessResult(result.body);
    lastResult = result;
    lastBusiness = business;
    if (result.status >= 200 && result.status < 300 && !business.failed) {
      return { ...result, business, attemptLabel: attempt.label, attempts };
    }
    if (!/data is not available|no data found|not available/i.test(business.message)) {
      return { ...result, business, attemptLabel: attempt.label, attempts };
    }
  }

  return {
    ...(lastResult || { status: 500, headers: {}, body: 'Change Notification failed' }),
    business: lastBusiness,
    attemptLabel: attempts[attempts.length - 1] || 'configured payload',
    attempts,
  };
};

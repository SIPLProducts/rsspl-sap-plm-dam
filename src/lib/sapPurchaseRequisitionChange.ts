import { callSapViaProxy, findActiveConfig, type SapApiConfig } from '@/lib/sapConfig';
import { extractSapRows, parseSapBody } from '@/lib/sapNotificationChange';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export interface PRChangeItem {
  EBELP: number | string;
  MATNR: string;
  TXZ01: string;
  MENGE: number | string;
  MEINS: string;
  LFDAT: string;   // YYYY-MM-DD
  WERKS: string;
  EKGRP: string;
  PREIS: number | string;
  WAERS: string;
}

export interface PRChangeDetail {
  HEADER: { BANFN: string; BSART: string };
  ITEM: PRChangeItem[];
}

const fmtDate = (v: unknown): string => {
  const s = String(v ?? '').trim();
  if (!s) return '';
  if (/^\d{8}$/.test(s)) return `${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}`;
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (m) return m[1];
  const epoch = s.match(/\/Date\((-?\d+)\)\//);
  if (epoch) {
    const d = new Date(parseInt(epoch[1], 10));
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  return s;
};

const extractSapCookieHeader = (headers: Record<string, unknown> = {}): string => {
  const raw = headers['set-cookie'] || headers['Set-Cookie'];
  if (!raw) return '';
  return (Array.isArray(raw) ? raw : [String(raw)])
    .map((c) => String(c).split(';')[0].trim())
    .filter(Boolean)
    .join('; ');
};

export const findPRChangeConfig = (): SapApiConfig | undefined =>
  findActiveConfig('PR Changes', 'POST') ||
  findActiveConfig('PR Change', 'POST') ||
  findActiveConfig('Change PR', 'POST');

export const parsePRChangeDetail = (body: unknown, fallbackBanfn = ''): PRChangeDetail | null => {
  const parsed = parseSapBody(body);
  const arr = Array.isArray(parsed) ? parsed : [parsed];
  const first = arr.find((r) => r && typeof r === 'object') as Record<string, unknown> | undefined;
  if (!first) return null;
  const headerRaw = (first.HEADER || {}) as Record<string, unknown>;
  const itemsRaw = Array.isArray(first.ITEM) ? first.ITEM : extractSapRows(first.ITEM);
  const items: PRChangeItem[] = (itemsRaw as Record<string, unknown>[]).map((it, idx) => ({
    EBELP: (it.EBELP as number) ?? (idx + 1) * 10,
    MATNR: String(it.MATNR ?? ''),
    TXZ01: String(it.TXZ01 ?? ''),
    MENGE: typeof it.MENGE === 'number' ? it.MENGE : Number(it.MENGE ?? 0),
    MEINS: String(it.MEINS ?? 'EA'),
    LFDAT: fmtDate(it.LFDAT),
    WERKS: String(it.WERKS ?? ''),
    EKGRP: String(it.EKGRP ?? ''),
    PREIS: typeof it.PREIS === 'number' ? it.PREIS : Number(it.PREIS ?? 0),
    WAERS: String(it.WAERS ?? 'USD'),
  }));
  return {
    HEADER: {
      BANFN: String(headerRaw.BANFN ?? fallbackBanfn),
      BSART: String(headerRaw.BSART ?? ''),
    },
    ITEM: items,
  };
};

export const fetchPRDetail = async (banfn: string): Promise<{ ok: boolean; detail?: PRChangeDetail; error?: string; configMissing?: boolean }> => {
  const config = findPRChangeConfig();
  if (!config) return { ok: false, configMissing: true, error: 'PR Changes API is not configured in API Settings.' };
  const writeConfig = { ...config, method: 'POST' } as SapApiConfig;
  const res = await callSapViaProxy(writeConfig, { BANFN: banfn });
  if (res.status < 200 || res.status >= 300) {
    return { ok: false, error: `HTTP ${res.status}: ${typeof res.body === 'string' ? res.body.slice(0, 200) : ''}` };
  }
  const detail = parsePRChangeDetail(res.body, banfn);
  if (!detail) return { ok: false, error: 'Empty response from SAP.' };
  return { ok: true, detail };
};

export const buildSavePayload = (detail: PRChangeDetail) => ([{
  HEADER: {
    BANFN: String(detail.HEADER.BANFN || '').trim(),
    BSART: String(detail.HEADER.BSART || '').trim(),
  },
  ITEM: detail.ITEM.map((it, idx) => ({
    EBELP: typeof it.EBELP === 'number' ? it.EBELP : Number(it.EBELP) || (idx + 1) * 10,
    MATNR: String(it.MATNR || '').trim(),
    TXZ01: String(it.TXZ01 || '').trim(),
    MENGE: typeof it.MENGE === 'number' ? it.MENGE : Number(it.MENGE) || 0,
    MEINS: String(it.MEINS || 'EA').trim(),
    LFDAT: String(it.LFDAT || '').trim(),
    WERKS: String(it.WERKS || '').trim(),
    EKGRP: String(it.EKGRP || '').trim(),
    PREIS: typeof it.PREIS === 'number' ? it.PREIS : Number(it.PREIS) || 0,
    WAERS: String(it.WAERS || 'USD').trim(),
  })),
}]);

export const getPRChangeBusinessResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  // SAP can return: array of objects, single object, or a bare string.
  if (typeof parsed === 'string') {
    const msg = parsed.trim();
    return { success: false, message: msg, messages: [msg] };
  }
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  const objs = rows.filter((r): r is Record<string, unknown> => !!r && typeof r === 'object');
  const messages = objs.map((r) => String(r.MSGTXT || '').trim()).filter(Boolean);
  const success = objs.some((r) =>
    String(r.NUMBER || '').trim() === '200' ||
    /saved successfully|has been changed/i.test(String(r.MSGTXT || ''))
  );
  const errorMsg = messages.find((m) => /error|failed|not available|invalid|rejected/i.test(m));
  return { success, message: messages[0] || errorMsg || '', messages };
};

const isNotAvailable = (msg: string) => /data is not available|no data found|not available/i.test(msg);

export const savePRChanges = async (
  detail: PRChangeDetail,
): Promise<{ ok: boolean; message: string; messages: string[]; status: number; raw: string; attemptLabel?: string }> => {
  const config = findPRChangeConfig();
  if (!config) return { ok: false, message: 'PR Changes API is not configured.', messages: [], status: 0, raw: '' };
  const writeConfig = { ...config, method: 'POST' } as SapApiConfig;

  // CSRF prefetch (best-effort; endpoint may not support GET)
  try {
    const csrfRes = await callSapViaProxy({ ...writeConfig, method: 'GET' });
    const token = csrfRes.headers?.['x-csrf-token'] || csrfRes.headers?.['X-CSRF-Token'] || '';
    const cookie = extractSapCookieHeader(csrfRes.headers as Record<string, unknown>);
    if (token) (writeConfig as any)._csrfToken = token;
    if (cookie) (writeConfig as any)._csrfCookie = cookie;
  } catch (e) {
    console.warn('CSRF prefetch failed for PR Changes:', e);
  }

  const arrayPayload = buildSavePayload(detail);
  const singlePayload = arrayPayload[0];

  const attempts: Array<{ label: string; body: unknown }> = [
    { label: 'array', body: arrayPayload },
    { label: 'single object', body: singlePayload },
  ];

  let last: { res: SapProxyResult; business: ReturnType<typeof getPRChangeBusinessResult>; label: string } | null = null;

  for (const attempt of attempts) {
    console.log(`💾 PR Save attempt (${attempt.label}):`, JSON.stringify(attempt.body));
    const res = await callSapViaProxy(writeConfig, attempt.body);
    const business = getPRChangeBusinessResult(res.body);
    last = { res, business, label: attempt.label };
    const httpOk = res.status >= 200 && res.status < 300;
    if (httpOk && business.success) {
      return {
        ok: true,
        message: business.message || 'PR saved.',
        messages: business.messages,
        status: res.status,
        raw: typeof res.body === 'string' ? res.body : JSON.stringify(res.body),
        attemptLabel: attempt.label,
      };
    }
    // If SAP didn't say "data is not available", stop trying — it's a real error.
    if (!isNotAvailable(business.message)) break;
  }

  const { res, business, label } = last!;
  return {
    ok: false,
    message: business.message
      ? `SAP: ${business.message}`
      : `Save failed (HTTP ${res.status})`,
    messages: business.messages,
    status: res.status,
    raw: typeof res.body === 'string' ? res.body : JSON.stringify(res.body),
    attemptLabel: label,
  };
};


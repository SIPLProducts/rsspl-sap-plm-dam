import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type PriorityTimingResult =
  | { ok: true; message: string; reqStartDate?: string; reqStartTime?: string; reqEndDate?: string; reqEndTime?: string; malfStartDate?: string; malfStartTime?: string }
  | { ok: false; message: string };

const parseTemplate = (cfg?: SapApiConfig): Record<string, unknown> => {
  try { const v = JSON.parse(cfg?.bodyTemplate || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; }
};
const get = (o: Record<string, unknown>, k: string) => o[Object.keys(o).find(x => x.toUpperCase() === k) ?? k];

export const isPriorityTimingConfig = (cfg: SapApiConfig) => {
  const t = parseTemplate(cfg);
  return String(get(t, 'ACTION') ?? '').toUpperCase() === 'FETCH' && String(get(t, 'FETCH_TYPE') ?? '').toUpperCase() === 'PRIORITY_TIMING';
};
export const selectPriorityTimingConfig = (configs: SapApiConfig[]) =>
  configs.find(c => c.status === 'Active' && c.method.toUpperCase() === 'POST' && isPriorityTimingConfig(c));

export const buildPriorityTimingPayload = (cfg: SapApiConfig, qmart: string, priok: string) => {
  const out = { ...parseTemplate(cfg) };
  const set = (k: string, v: string) => { out[Object.keys(out).find(x => x.toUpperCase() === k) ?? k] = v; };
  set('QMART', qmart.trim());
  set('PRIOK', priok.trim());
  return out;
};

const date = (v: unknown) => {
  const d = String(v ?? '').replace(/\D/g, '');
  return d.length === 8 && !/^0+$/.test(d) ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : undefined;
};
const time = (v: unknown) => {
  const d = String(v ?? '').replace(/\D/g, '');
  return d.length === 6 && !/^0+$/.test(d) ? `${d.slice(0, 2)}:${d.slice(2, 4)}:${d.slice(4, 6)}` : undefined;
};

export const parsePriorityTimingResult = (body: unknown): PriorityTimingResult => {
  let o: unknown = body;
  if (typeof o === 'string') { try { o = JSON.parse(o); } catch { return { ok: false, message: String(o).trim() || 'SAP returned an empty response.' }; } }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, message: 'SAP returned an unexpected response.' };
  const r = o as Record<string, unknown>;
  const message = String(get(r, 'MESSAGE') ?? get(r, 'MSGTXT') ?? '');
  if (String(get(r, 'STATUS') ?? '').trim().toUpperCase() !== 'TRUE') return { ok: false, message: message || 'SAP did not return priority timing.' };
  return {
    ok: true, message,
    reqStartDate: date(get(r, 'REQUIRED_START_DATE')), reqStartTime: time(get(r, 'REQUIRED_START_TIME')),
    reqEndDate: date(get(r, 'REQUIRED_END_DATE')), reqEndTime: time(get(r, 'REQUIRED_END_TIME')),
    malfStartDate: date(get(r, 'MALFUNCTION_START_DATE')), malfStartTime: time(get(r, 'MALFUNCTION_START_TIME')),
  };
};

export const fetchPriorityTiming = async (cfg: SapApiConfig, qmart: string, priok: string): Promise<PriorityTimingResult> => {
  const res = await callSapViaProxy({ ...cfg, method: 'POST' }, buildPriorityTimingPayload(cfg, qmart, priok));
  if (res.status < 200 || res.status >= 300) return { ok: false, message: res.body?.trim() || `SAP returned HTTP ${res.status}` };
  return parsePriorityTimingResult(res.body);
};

/** Writes SAP's required times into the configured DESSTTIME/DESENDTM boxes, even when they start empty. */
export function applyPriorityTimes(prev: Record<string, unknown>, configuredKeys: string[], start?: string, end?: string): Record<string, unknown> {
  const next = { ...prev };
  const candidates = [...Object.keys(prev), ...configuredKeys];
  const put = (keys: string[], v?: string) => { const k = v && candidates.find(x => keys.includes(x.toUpperCase())); if (k && v) next[k] = v; };
  put(['DESSTTIME'], start);
  put(['DESENDTM', 'DESSENDTM'], end);
  return next;
}

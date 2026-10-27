import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export interface DowntimeInputs { startDate: string; startTime: string; endDate: string; endTime: string }
export type DowntimeResult = { ok: true; downtime: number; unit: string; message: string } | { ok: false; message: string };

const parseTemplate = (cfg?: SapApiConfig): Record<string, unknown> => {
  try { const v = JSON.parse(cfg?.bodyTemplate || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; }
};
const get = (o: Record<string, unknown>, k: string) => o[Object.keys(o).find(x => x.toUpperCase() === k) ?? k];

export const isDowntimeConfig = (cfg: SapApiConfig) => {
  const t = parseTemplate(cfg);
  return String(get(t, 'ACTION') ?? '').toUpperCase() === 'FETCH' && String(get(t, 'FETCH_TYPE') ?? '').toUpperCase() === 'CALCULATE_DOWNTIME';
};
export const selectDowntimeConfig = (configs: SapApiConfig[]) =>
  configs.find(c => c.status === 'Active' && c.method.toUpperCase() === 'POST' && isDowntimeConfig(c));

export const toSapDate = (v: string) => v.replace(/\D/g, '').slice(0, 8);
export const toSapTime = (v: string) => { const d = v.replace(/\D/g, ''); return (d.length === 4 ? `${d}00` : d).slice(0, 6); };
export const downtimeInputsComplete = (i: DowntimeInputs) =>
  toSapDate(i.startDate).length === 8 && toSapDate(i.endDate).length === 8 && toSapTime(i.startTime).length === 6 && toSapTime(i.endTime).length === 6;

export const buildDowntimePayload = (cfg: SapApiConfig, i: DowntimeInputs): Record<string, unknown> => {
  const out = { ...parseTemplate(cfg) };
  const set = (k: string, v: string) => { out[Object.keys(out).find(x => x.toUpperCase() === k) ?? k] = v; };
  set('MSAUS', 'X');
  set('AUSVN', toSapDate(i.startDate));
  set('STRMLFNTIME', toSapTime(i.startTime));
  set('ENDMLFNDATE', toSapDate(i.endDate));
  set('ENDMLFNTIME', toSapTime(i.endTime));
  return out;
};

export const parseDowntimeResult = (body: unknown): DowntimeResult => {
  let o: unknown = body;
  if (typeof o === 'string') { try { o = JSON.parse(o); } catch { return { ok: false, message: String(o).trim() || 'SAP returned an empty response.' }; } }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, message: 'SAP returned an unexpected response.' };
  const r = o as Record<string, unknown>;
  const message = String(get(r, 'MESSAGE') ?? get(r, 'MSGTXT') ?? '');
  const status = String(get(r, 'STATUS') ?? '').trim().toUpperCase();
  const downtime = Number(get(r, 'DOWNTIME'));
  if (status === 'TRUE' && Number.isFinite(downtime)) return { ok: true, downtime, unit: String(get(r, 'UNIT') ?? ''), message };
  return { ok: false, message: message || 'SAP did not return a downtime.' };
};

export const fetchDowntime = async (cfg: SapApiConfig, i: DowntimeInputs): Promise<DowntimeResult> => {
  const res = await callSapViaProxy({ ...cfg, method: 'POST' }, buildDowntimePayload(cfg, i));
  if (res.status < 200 || res.status >= 300) return { ok: false, message: res.body?.trim() || `SAP returned HTTP ${res.status}` };
  return parseDowntimeResult(res.body);
};

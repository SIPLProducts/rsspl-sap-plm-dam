import { callSapViaProxy, loadSapConfigs, type SapApiConfig } from '@/lib/sapConfig';
import { parseSapBody } from '@/lib/sapNotificationChange';
import { matchesGatePassType, normalizeRgpRecord, type GatePassType, type RgpRecord } from '@/lib/sapRgpChange';

type Rec = Record<string, unknown>;
const isObj = (v: unknown): v is Rec => !!v && typeof v === 'object' && !Array.isArray(v);

export interface RgpReportFilters {
  plantLow: string; plantHigh: string; dateLow: string; dateHigh: string;
  department: string; orderLow: string; orderHigh: string; poLow: string; poHigh: string;
}
export const EMPTY_REPORT_FILTERS: RgpReportFilters = { plantLow: '', plantHigh: '', dateLow: '', dateHigh: '', department: '', orderLow: '', orderHigh: '', poLow: '', poHigh: '' };

const isReport = (c: SapApiConfig) => (c.method || '').toUpperCase() === 'POST' && c.status === 'Active' && /rl_report/i.test(c.endpointPath);
export const findRlReportConfig = (configs: SapApiConfig[] = loadSapConfigs()) =>
  configs.find(c => c.name.trim().toLowerCase() === 'rl report' && isReport(c)) || configs.find(isReport);

const range = (low: string, high: string) => (low.trim() || high.trim() ? [{ LOW: low.trim(), HIGH: high.trim() }] : []);

/** Compares SAP CHAR values: equal-length digit strings compare numerically via padding, others as text. */
const cmp = (a: string, b: string) => {
  if (/^\d+$/.test(a) && /^\d+$/.test(b)) { const n = Math.max(a.length, b.length); return a.padStart(n, '0').localeCompare(b.padStart(n, '0')); }
  return a.localeCompare(b);
};

/** Returns a message for the first invalid filter, or '' when all filters are valid. Plant is mandatory. */
export const validateRgpReportFilters = (f: RgpReportFilters) => {
  if (!f.plantLow.trim()) return 'Plant is required.';
  const checks: Array<[string, string, string]> = [
    ['Plant', f.plantLow, f.plantHigh], ['Date', f.dateLow, f.dateHigh],
    ['Maintenance Order', f.orderLow, f.orderHigh], ['Purchase Order', f.poLow, f.poHigh],
  ];
  for (const [label, lo, hi] of checks) {
    const l = lo.trim(), h = hi.trim();
    if (h && !l) return `${label}: enter a "From" value when "To" is filled.`;
    if (l && h && cmp(h, l) < 0) return `${label}: "To" cannot be lower than "From".`;
  }
  return '';
};

/** Uses the configured template's keys (case preserved) and replaces each range with the user's filters; empty filters send []. */
export const buildRgpReportPayload = (config: Pick<SapApiConfig, 'bodyTemplate'>, f: RgpReportFilters, want: GatePassType = 'RGP') => {
  let tpl: Rec = {};
  try { const p = JSON.parse(config.bodyTemplate || '{}'); if (isObj(p)) tpl = p; } catch { /* empty template */ }
  const values: Record<string, unknown[]> = {
    PLANT: range(f.plantLow, f.plantHigh),
    PASS_DATE: range(f.dateLow, f.dateHigh),
    DEPARTMENT: range(f.department, ''),
    MNTNCE_ORDER: range(f.orderLow, f.orderHigh),
    PURCHASE_ORDER: range(f.poLow, f.poHigh),
  };
  const out: Rec = { ...tpl };
  for (const [k, v] of Object.entries(values)) {
    const key = Object.keys(out).find(x => x.toLowerCase() === k.toLowerCase()) || k;
    out[key] = v;
  }
  const gpKey = Object.keys(out).find(x => x.toLowerCase() === 'gp_type');
  if (gpKey) out[gpKey] = Array.isArray(out[gpKey]) ? [{ LOW: want, HIGH: '' }] : want;
  return out;
};

export const parseRgpReport = (body: unknown, want: GatePassType = 'RGP'): RgpRecord[] => {
  const parsed = parseSapBody(body);
  let list: unknown[] = [];
  if (Array.isArray(parsed)) list = parsed;
  else if (isObj(parsed)) {
    const k = Object.keys(parsed).find(x => x.toLowerCase() === 'records');
    list = k && Array.isArray(parsed[k]) ? parsed[k] as unknown[] : [];
  }
  return list.filter(isObj).map(normalizeRgpRecord).filter(r => r.rlNo && matchesGatePassType(r.gpType, want));
};

const message = (body: unknown) => {
  const p = parseSapBody(body);
  if (!isObj(p)) return typeof p === 'string' ? p : '';
  const k = Object.keys(p).find(x => /^(msgtxt|message|msg)$/i.test(x));
  return k ? String(p[k]) : '';
};

export const fetchRgpReport = async (config: SapApiConfig, f: RgpReportFilters, want: GatePassType = 'RGP') => {
  const res = await callSapViaProxy({ ...config, method: 'POST' }, buildRgpReportPayload(config, f, want));
  if (res.status < 200 || res.status >= 300) throw new Error(message(res.body) || `SAP returned HTTP ${res.status}.`);
  return parseRgpReport(res.body, want);
};

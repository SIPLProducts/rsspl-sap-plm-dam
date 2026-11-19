import type { SapApiConfig } from './sapConfig';

type Row = Record<string, unknown>;
const isObj = (v: unknown): v is Row => !!v && typeof v === 'object' && !Array.isArray(v);
const parse = (t: unknown): Row => {
  try { const p = typeof t === 'string' ? JSON.parse(t || '{}') : t; return isObj(p) ? p : {}; } catch { return {}; }
};
const get = (r: Row, k: string) => { const f = Object.keys(r).find(x => x.toUpperCase() === k); return f === undefined ? undefined : r[f]; };

/** Identified by ACTION=MASS_CREATE in the body template (not by name). */
export const pickMassCreateConfig = (configs: SapApiConfig[]) =>
  configs.find(c => c.status === 'Active' && String(c.method).toUpperCase() === 'POST'
    && String(get(parse(c.bodyTemplate), 'ACTION') ?? '').toUpperCase() === 'MASS_CREATE');

const sapDate = (v: unknown) => {
  const s = String(v ?? '').trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[1] + m[2] + m[3];
  m = s.match(/^(\d{2})\.(\d{2})\.(\d{4})$/); if (m) return m[3] + m[2] + m[1];
  const d = s.replace(/\D/g, ''); return /^0+$/.test(d) ? '' : d;
};
const sapTime = (v: unknown) => { const d = String(v ?? '').replace(/\D/g, ''); return d.length === 4 ? d + '00' : d; };
const flag = (v: unknown) => (v === true || /^(x|true|yes)$/i.test(String(v ?? '').trim()) ? 'X' : '');
const DATE = /DATE$/; const TIME = /TIME$/;
const FLAGS = new Set(['FINAL_CONFIRMATION', 'NO_REMAINING_WORK', 'CLEAR_OPEN_RESERVATIONS']);
const DEFAULT_INPUT_KEYS = ['CONFIRMATION_NUMBER', 'CONFIRMATION_COUNTER', 'WORK_CENTER', 'ACTUAL_WORK', 'UNIT', 'FINAL_CONFIRMATION', 'NO_REMAINING_WORK', 'CLEAR_OPEN_RESERVATIONS', 'POSTING_DATE', 'ACCOUNTING_INDICATOR', 'REMAINING_WORK', 'REMAINING_WORK_UNIT', 'ACTUAL_DURATION', 'ACTUAL_DURATION_UNIT', 'WORK_START_DATE', 'WORK_START_TIME', 'WORK_FINISH_DATE', 'WORK_FINISH_TIME', 'FORECAST_END_DATE', 'FORECAST_END_TIME', 'REASON', 'CONFIRMATION_TEXT'];

/** Builds the MASS_CREATE body: template scalars + ORDER + one CONFIRMATIONS entry per screen line. */
export const buildMassCreatePayload = (bodyTemplate: unknown, order: string, lines: Row[]) => {
  const t = parse(bodyTemplate);
  const tplEntry = (Array.isArray(get(t, 'CONFIRMATIONS')) ? (get(t, 'CONFIRMATIONS') as Row[])[0] : undefined) || {};
  const tplInput = isObj(get(tplEntry, 'CONFIRMATION_INPUT')) ? get(tplEntry, 'CONFIRMATION_INPUT') as Row : {};
  const inputKeys = Object.keys(tplInput).length ? Object.keys(tplInput) : DEFAULT_INPUT_KEYS;
  const CONFIRMATIONS = lines.map(line => {
    const pick = (k: string, fb: unknown) => { const v = get(line, k); return v === undefined || v === null ? fb : v; };
    const input: Row = {};
    for (const k of inputKeys) {
      const K = k.toUpperCase();
      if (K === 'CONFIRMATION_NUMBER' || K === 'CONFIRMATION_COUNTER') { input[k] = ''; continue; }
      let v = pick(K, K === 'ACTUAL_WORK' ? get(line, 'WORK') ?? tplInput[k] : K === 'CONFIRMATION_TEXT' ? get(line, 'OPERATION_SHORT_TEXT') ?? tplInput[k] : tplInput[k]);
      if (FLAGS.has(K)) v = flag(v); else if (DATE.test(K)) v = sapDate(v); else if (TIME.test(K)) v = sapTime(v);
      input[k] = v === undefined || v === null ? '' : String(v);
    }
    return {
      OPERATION: String(pick('OPERATION', get(line, 'ACTIVITY') ?? '')),
      SUB_OPERATION: String(pick('SUB_OPERATION', '')),
      PLANT: String(pick('PLANT', get(line, 'WERKS') ?? get(tplEntry, 'PLANT') ?? '')),
      CONFIRMATION_INPUT: input,
    };
  });
  return { ...t, ORDER: String(order).trim(), CONFIRMATIONS };
};

/** Success only when every reply row has STATUS=TRUE. */
export const parseMassCreateResponse = (body: unknown) => {
  let p: unknown = body;
  if (typeof p === 'string') { try { p = JSON.parse(p); } catch { return { ok: false, messages: [String(body || '').slice(0, 300)] }; } }
  const rows = (Array.isArray(p) ? p : isObj(p) ? [p] : []).filter(isObj);
  const messages = rows.map(r => String(get(r, 'MSGTXT') ?? get(r, 'MESSAGE') ?? '')).filter(Boolean);
  const ok = rows.length > 0 && rows.every(r => String(get(r, 'STATUS') ?? '').toUpperCase() === 'TRUE');
  return { ok, messages };
};

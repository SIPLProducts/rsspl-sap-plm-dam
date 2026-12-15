// IW43-style display: groups Mass Fetch reply rows by operation; each row's CONFIRMATION_INPUT is one sub-line.
import { parseSapBody } from '@/lib/sapNotificationChange';

type Rec = Record<string, unknown>;
const isObj = (v: unknown): v is Rec => !!v && typeof v === 'object' && !Array.isArray(v);
const s = (v: unknown) => (v === undefined || v === null ? '' : String(v).trim());

/** SAP dates (YYYYMMDD or YYYY-MM-DD) as DD.MM.YYYY; zero/blank dates are empty. */
export const displayDate = (v: unknown) => {
  const t = s(v);
  const m = /^(\d{4})-?(\d{2})-?(\d{2})$/.exec(t);
  if (!m || /^0+$/.test(m[1] + m[2] + m[3])) return m ? '' : t;
  return `${m[3]}.${m[2]}.${m[1]}`;
};
const num = (v: unknown) => { const t = s(v); return t && !isNaN(Number(t)) ? Number(t).toFixed(1) : t; };

export interface ConfirmationLine { postingDate: string; workCenter: string; actualWork: string; unit: string; type: string; counter?: string; finalConf?: boolean; clearRes?: boolean; forecastWork?: string; work?: string; rueck?: string; rmzhl?: string; activityType?: string; cancellationCounter?: string; typeText?: string; description?: string }
const flag = (v: unknown) => ['X', 'TRUE', '1', 'Y'].includes(s(v).toUpperCase());
export interface OperationGroup {
  op: string; description: string; execStart: string; execEnd: string; forecastWork: string; work: string;
  earliestStart: string; latestStart: string; earliestEnd: string; latestEnd: string; lines: ConfirmationLine[];
}
export interface ConfirmationOverview { order: string; orderText: string; operations: OperationGroup[] }

export const buildConfirmationOverview = (body: unknown): ConfirmationOverview | null => {
  let p = parseSapBody(body);
  if (isObj(p)) p = Object.values(p).find(Array.isArray) ?? [p];
  const rows = (Array.isArray(p) ? p : []).filter(isObj);
  if (!rows.length) return null;
  const header = (rows.map(r => r.HEADER_DATA).find(isObj) || {}) as Rec;
  const groups = new Map<string, OperationGroup>();
  for (const r of rows) {
    const op = [s(r.OPERATION), s(r.SUB_OPERATION)].filter(Boolean).join(' / ');
    if (!op) continue;
    let g = groups.get(op);
    if (!g) {
      g = { op, description: s(r.OPERATION_SHORT_TEXT), execStart: displayDate(r.EXECUTION_START_DATE), execEnd: displayDate(r.EXECUTION_END_DATE),
        forecastWork: num(r.FORECAST_WORK), work: num(r.WORK), earliestStart: displayDate(r.EARLIEST_START_DATE), latestStart: displayDate(r.LATEST_START_DATE),
        earliestEnd: displayDate(r.EARLIEST_END_DATE), latestEnd: displayDate(r.LATEST_END_DATE), lines: [] };
      groups.set(op, g);
    }
    const c = isObj(r.CONFIRMATION_INPUT) ? r.CONFIRMATION_INPUT : null;
    if (c && Object.values(c).some(v => s(v) && s(v) !== '0000-00-00' && s(v) !== '0')) {
      g.lines.push({ postingDate: displayDate(c.POSTING_DATE), workCenter: s(c.WORK_CENTER), actualWork: num(c.ACTUAL_WORK), unit: s(c.UNIT), type: s(c.ACCOUNTING_INDICATOR),
        counter: String(g.lines.length + 1), finalConf: flag(c.FINAL_CONFIRMATION ?? c.FIN_CONF), clearRes: flag(c.CLEAR_RESERVATION ?? c.CLEAR_RES),
        forecastWork: num(c.FORECAST_WORK), work: num(c.WORK),
        rueck: s(c.RUECK ?? c.CONFIRMATION_NUMBER ?? r.RUECK ?? r.CONFIRMATION_NUMBER), rmzhl: s(c.RMZHL ?? c.CONFIRMATION_COUNTER ?? r.RMZHL ?? r.CONFIRMATION_COUNTER) });
    }
  }
  if (!groups.size) return null;
  return { order: s(header.ORDER) || s(rows[0].ORDER), orderText: s(header.ORDER_DESCRIPTION), operations: [...groups.values()] };
};

/* ---------- FETCH_DISPLAY reply (camelCase `confirmations` list) ---------- */
const norm = (k: string) => k.replace(/[_\s]/g, '').toLowerCase();
const pick = (r: Rec, ...keys: string[]) => {
  const wanted = keys.map(norm);
  for (const [k, v] of Object.entries(r)) if (wanted.includes(norm(k))) return v;
  return undefined;
};
const zeroBlank = (v: unknown) => { const t = s(v); return /^0+(\.0+)?$/.test(t) ? '' : num(t); };

/** Operation rows (with an operation number) start a group; following rows without one are its confirmation lines. */
export const buildFetchDisplayOverview = (body: unknown): ConfirmationOverview | null => {
  const p = parseSapBody(body);
  if (!isObj(p)) return null;
  const list = pick(p, 'confirmations');
  const rows = (Array.isArray(list) ? list : []).filter(isObj);
  const operations: OperationGroup[] = [];
  let current: OperationGroup | null = null;
  for (const r of rows) {
    const op = [s(pick(r, 'operation')), s(pick(r, 'suboperation', 'sub_operation'))].filter(Boolean).join(' / ');
    if (op) {
      current = { op, description: s(pick(r, 'description') ?? pick(r, 'operationDescription', 'operation_short_text')),
        execStart: displayDate(pick(r, 'executionStartDate')), execEnd: displayDate(pick(r, 'executionEndDate')),
        forecastWork: zeroBlank(pick(r, 'forecastWork')), work: zeroBlank(pick(r, 'work')),
        earliestStart: displayDate(pick(r, 'earliestStartDate')), latestStart: displayDate(pick(r, 'latestStartDate')),
        earliestEnd: displayDate(pick(r, 'earliestEndDate')), latestEnd: displayDate(pick(r, 'latestEndDate')), lines: [] };
      operations.push(current);
      continue;
    }
    if (!current || !s(pick(r, 'confirmationNo', 'rueck'))) continue;
    const rueck = s(pick(r, 'confirmationNo', 'rueck'));
    const rmzhl = s(pick(r, 'confirmationCounter', 'rmzhl'));
    current.lines.push({ postingDate: displayDate(pick(r, 'postingDate')), workCenter: s(pick(r, 'workCenter')),
      actualWork: zeroBlank(pick(r, 'actualWork')), unit: s(pick(r, 'unit')), type: s(pick(r, 'recordType')),
      counter: rmzhl ? `${rueck} / ${rmzhl}` : rueck, finalConf: flag(pick(r, 'finalConfirmation')), clearRes: flag(pick(r, 'reversed')),
      forecastWork: zeroBlank(pick(r, 'forecastWork')), work: zeroBlank(pick(r, 'work')), rueck, rmzhl,
      activityType: s(pick(r, 'activityType')), cancellationCounter: zeroBlank(pick(r, 'cancellationCounter')), typeText: s(pick(r, 'recordTypeText', 'recordTypeDescription')), description: s(pick(r, 'description')) });
  }
  if (!operations.length) return null;
  return { order: s(pick(p, 'order')), orderText: s(pick(p, 'orderDescription', 'order_description')), operations };
};

const RECORD_TYPE_TEXT: Record<string, string> = { I20: 'Partial Confirmation', I40: 'Final Confirmation' };
/** Display-only wording; retain unrelated SAP text and the original response values. */
export const recordTypeText = (code?: string, sapText?: string) => {
  const text = (sapText || '').trim();
  if (/^time\s+ticket\s+pm\s+partial\s+confirmation$/i.test(text)) return 'Partial Confirmation';
  if (/^time\s+ticket\s+pm\s+final\s+confirmation$/i.test(text)) return 'Final Confirmation';
  return text || RECORD_TYPE_TEXT[(code || '').trim().toUpperCase()] || '';
};

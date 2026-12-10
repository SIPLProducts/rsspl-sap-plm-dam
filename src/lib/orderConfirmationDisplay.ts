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

export interface ConfirmationLine { postingDate: string; workCenter: string; actualWork: string; unit: string; type: string; counter?: string; finalConf?: boolean; clearRes?: boolean; forecastWork?: string; work?: string; rueck?: string; rmzhl?: string }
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

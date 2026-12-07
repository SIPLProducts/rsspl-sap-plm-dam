export type LineColumn = { key: string; label: string; kind: 'text' | 'date' | 'flag' };

const KNOWN: Array<[string, string, LineColumn['kind']?]> = [
  ['RUECK', 'Confirmation'], ['ACTIVITY', 'Activity'], ['VORNR', 'Activity'], ['UVORN', 'SubO'],
  ['ISMNW', 'Act. Work'], ['WORKHOURS', 'Act. Work'], ['ARBEH', 'Unit'],
  ['AUERU', 'Final', 'flag'], ['AUSOR', 'Clear Res.', 'flag'], ['LEKNW', 'No Rem. Work', 'flag'],
  ['ARBPL', 'Work Ctr'], ['WERKS', 'Plant'], ['LARNT', 'Activity Type'], ['BUDAT', 'Postg Date', 'date'],
  ['PERNR', 'Pers. No.'], ['OFMNW', 'Rem. Work'], ['OFMNU', 'Unit'], ['ISDD', 'Work Start Date', 'date'],
  ['ISDZ', 'Work Start Time'], ['IEDD', 'Work Finish Date', 'date'], ['IEDZ', 'Work Finish Time'],
  ['GRUND', 'Cause'], ['CONF_TEXT', 'Confirmation text'], ['LTXA1', 'Operation short text'],
  // Mass Fetch (IW41/IW42) keys, labelled per SAP field descriptions
  ['CONFIRMATION_NUMBER', 'Confirmation Number'], ['CONFIRMATION_COUNTER', 'Confirmation Counter'],
  ['OPERATION', 'Operation Number'], ['SUB_OPERATION', 'Sub-operation Number'],
  ['WORK_CENTER', 'Work Center'], ['PLANT', 'Plant'], ['WORK', 'Planned Work for the Operation'], ['UNIT', 'Unit of Measure for Work'],
  ['ACTUAL_WORK', 'Actual Work Confirmed'], ['FINAL_CONFIRMATION', 'Final Confirmation Indicator', 'flag'],
  ['NO_REMAINING_WORK', 'Indicator that No Remaining Work Exists', 'flag'], ['CLEAR_OPEN_RESERVATIONS', 'Indicator to Clear Open Reservations', 'flag'],
  ['POSTING_DATE', 'Posting Date', 'date'], ['ACCOUNTING_INDICATOR', 'Accounting Indicator'],
  ['REMAINING_WORK', 'Remaining Work Quantity'], ['REMAINING_WORK_UNIT', 'Unit of Remaining Work'],
  ['ACTUAL_DURATION', 'Actual Duration'], ['ACTUAL_DURATION_UNIT', 'Unit of Actual Duration'],
  ['WORK_START_DATE', 'Actual Work Start Date', 'date'], ['WORK_START_TIME', 'Actual Work Start Time'],
  ['WORK_FINISH_DATE', 'Actual Work Finish Date', 'date'], ['WORK_FINISH_TIME', 'Actual Work Finish Time'],
  ['FORECAST_END_DATE', 'Forecast End Date', 'date'], ['FORECAST_END_TIME', 'Forecast End Time'],
  ['REASON', 'Reason for Confirmation'], ['CONFIRMATION_TEXT', 'Confirmation Remarks/Text'],
  ['OPERATION_SHORT_TEXT', 'Short Text of the Operation'],
  ['EXECUTION_START_DATE', 'Scheduled Execution Start Date', 'date'], ['EXECUTION_END_DATE', 'Scheduled Execution End Date', 'date'],
  ['FORECAST_WORK', 'Forecast Work'],
  ['EARLIEST_START_DATE', 'Earliest Scheduled Start Date', 'date'], ['LATEST_START_DATE', 'Latest Scheduled Start Date', 'date'],
  ['EARLIEST_END_DATE', 'Earliest Scheduled End Date', 'date'], ['LATEST_END_DATE', 'Latest Scheduled End Date', 'date'],
  ['TOTAL_CUMULATIVE_ACTUAL_WORK', 'Cumulative Actual Work Confirmed'], ['TOTAL_CUMULATIVE_ACTUAL_WORK_UNIT', 'Unit of Cumulative Actual Work'],
  ['TOTAL_ACTUAL_DURATION', 'Total Actual Duration'], ['TOTAL_ACTUAL_DURATION_UNIT', 'Unit of Total Actual Duration'],
  ['TOTAL_FORECAST_WORK', 'Total Forecast Work'], ['TOTAL_FORECAST_WORK_UNIT', 'Unit of Forecast Work'],
  ['TOTAL_PLANNED_DURATION', 'Planned Duration'], ['TOTAL_PLANNED_DURATION_UNIT', 'Unit of Planned Duration'],
  ['TOTAL_ACTUAL_START_DATE', 'Actual Start Date of Operation', 'date'], ['TOTAL_ACTUAL_START_TIME', 'Actual Start Time of Operation'],
  ['TOTAL_ACTUAL_END_DATE', 'Actual End Date of Operation', 'date'], ['TOTAL_ACTUAL_END_TIME', 'Actual End Time of Operation'],
];
const HIDDEN = new Set(['ORDER', 'ACTIVITY_ALIAS']);

/** Only these SAP keys are shown as Time confirmation columns (display only; line data and payloads keep every key). */
export const TIME_CONFIRMATION_KEYS = new Set([
  'CONFIRMATION_NUMBER', 'RUECK', 'CONFIRMATION_COUNTER', 'OPERATION', 'VORNR', 'ACTIVITY', 'OPERATION_SHORT_TEXT', 'LTXA1', 'SYSTEM_STATUS',
  'PLANT', 'WERKS', 'WORK_CENTER', 'ARBPL', 'ACTUAL_WORK', 'ISMNW', 'WORKHOURS', 'UNIT', 'ARBEH', 'REMAINING_WORK', 'OFMNW', 'REMAINING_WORK_UNIT', 'OFMNU',
  'ACTUAL_DURATION', 'ACTUAL_DURATION_UNIT', 'FINAL_CONFIRMATION', 'AUERU', 'NO_REMAINING_WORK', 'LEKNW', 'CLEAR_OPEN_RESERVATIONS', 'AUSOR',
  'POSTING_DATE', 'BUDAT', 'WORK_START_DATE', 'WORK_START_TIME', 'ISDD', 'ISDZ', 'WORK_FINISH_DATE', 'WORK_FINISH_TIME', 'IEDD', 'IEDZ',
  'REASON', 'GRUND', 'CONFIRMATION_TEXT', 'CONF_TEXT',
]);

const isScalar = (v: unknown) => v === null || ['string', 'number', 'boolean'].includes(typeof v);
const hasValue = (v: unknown) => v !== undefined && v !== null && String(v).trim() !== '' && String(v) !== '0000-00-00';

/** Columns in SAP IW42 order for keys SAP actually returned with a value; unknown scalar keys appended. */
export const buildLineColumns = (lines: Array<Record<string, unknown>>): LineColumn[] => {
  const present = (key: string) => lines.some(l => !!l && typeof l === "object" && key in l);
  const cols: LineColumn[] = [];
  const used = new Set<string>();
  let activityShown = false;
  for (const [key, label, kind = 'text'] of KNOWN) {
    used.add(key);
    if (!present(key) || !TIME_CONFIRMATION_KEYS.has(key)) continue;
    if (label === 'Activity') { if (activityShown || lines.some(l => hasValue(l?.OPERATION))) continue; activityShown = true; }
    if (key === 'WORKHOURS' && cols.some(c => c.key === 'ISMNW')) continue;
    cols.push({ key, label, kind });
  }
  const extra: string[] = [];
  for (const l of lines) for (const [k, v] of Object.entries(l || {})) {
    if (!used.has(k) && !HIDDEN.has(k) && TIME_CONFIRMATION_KEYS.has(k) && !extra.includes(k) && isScalar(v) && present(k)) extra.push(k);
  }
  const all = [...cols, ...extra.map(key => ({ key, label: key, kind: 'text' as const }))];
  const ti = all.findIndex(c => c.key === 'OPERATION_SHORT_TEXT' || c.key === 'LTXA1');
  const oi = all.findIndex(c => c.key === 'OPERATION' || c.key === 'VORNR' || c.key === 'ACTIVITY');
  if (ti < 0 || oi < 0) return all;
  const [text] = all.splice(ti, 1);
  all.splice(all.indexOf(all.find(c => c.key === 'OPERATION' || c.key === 'VORNR' || c.key === 'ACTIVITY')!) + 1, 0, text);
  return all;
};

export const formatLineCell = (value: unknown, kind: LineColumn['kind']) => {
  const s = String(value ?? '').trim();
  if (kind === 'date') {
    if (/^0+-?0+-?0+$/.test(s)) return '';
    const c = s.replace(/-/g, '');
    if (/^\d{8}$/.test(c)) return `${c.slice(6, 8)}.${c.slice(4, 6)}.${c.slice(0, 4)}`;
  }
  return s;
};

/** Keys that identify the SAP confirmation record; never editable in the lines table. */
export const READ_ONLY_LINE_KEYS = new Set(['CONFIRMATION_NUMBER', 'CONFIRMATION_COUNTER', 'RUECK']);

/** SAP date (YYYYMMDD or YYYY-MM-DD) -> date input value (YYYY-MM-DD); blank/zero -> ''. */
export const lineDateToInput = (value: unknown) => {
  const c = String(value ?? '').trim().replace(/-/g, '');
  if (!/^\d{8}$/.test(c) || /^0+$/.test(c)) return '';
  return `${c.slice(0, 4)}-${c.slice(4, 6)}-${c.slice(6, 8)}`;
};

/** Date input value -> the same format the original SAP value used (dashed or compact). */
export const inputToLineDate = (input: string, original: unknown) => {
  if (!input) return '';
  return String(original ?? '').includes('-') ? input : input.replace(/-/g, '');
};

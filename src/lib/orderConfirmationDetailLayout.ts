// IW41 "Actual Data" slots for one Time confirmation line (presentation only).
export type DetailKind = 'text' | 'date' | 'flag';
export type DetailSlot = { id: string; label: string; keys: string[]; kind?: DetailKind; unitKeys?: string[]; timeKeys?: string[]; readOnly?: boolean };

export const CONFIRMATION_SLOTS: DetailSlot[] = [
  { id: 'conf', label: 'Confirmation', keys: ['CONFIRMATION_NUMBER', 'RUECK'], readOnly: true },
  { id: 'counter', label: 'Confirmation Counter', keys: ['CONFIRMATION_COUNTER', 'RMZHL'], readOnly: true },
  { id: 'wc', label: 'Work Center', keys: ['WORK_CENTER', 'ARBPL'], unitKeys: ['PLANT', 'WERKS'] },
  { id: 'pers', label: 'Personnel no.', keys: ['PERSONNEL_NUMBER', 'PERNR'] },
  { id: 'wage', label: 'Wage type', keys: ['WAGE_TYPE', 'LOGRP'] },
  { id: 'work', label: 'Actual Work', keys: ['ACTUAL_WORK', 'ISMNW', 'WORKHOURS'], unitKeys: ['UNIT', 'ISMNE', 'ARBEH'] },
  { id: 'atype', label: 'Activity Type', keys: ['ACTIVITY_TYPE', 'LARNT'] },
  { id: 'post', label: 'Posting Date', keys: ['POSTING_DATE', 'BUDAT'], kind: 'date' },
  { id: 'final', label: 'Final Confirmation', keys: ['FINAL_CONFIRMATION', 'AUERU'], kind: 'flag' },
  { id: 'norem', label: 'No Remaining Work', keys: ['NO_REMAINING_WORK', 'LEKNW'], kind: 'flag' },
  { id: 'clear', label: 'Clear Open Reservations', keys: ['CLEAR_OPEN_RESERVATIONS', 'AUSOR'], kind: 'flag' },
  { id: 'acct', label: 'Accounting Indicator', keys: ['ACCOUNTING_INDICATOR', 'BEMOT'] },
  { id: 'rem', label: 'Remaining Work', keys: ['REMAINING_WORK', 'OFMNW'], unitKeys: ['REMAINING_WORK_UNIT', 'OFMNU'] },
  { id: 'dur', label: 'Actual Duration', keys: ['ACTUAL_DURATION', 'IDAUR'], unitKeys: ['ACTUAL_DURATION_UNIT', 'IDAUE'] },
  { id: 'start', label: 'Work Start', keys: ['WORK_START_DATE', 'ISDD'], kind: 'date', timeKeys: ['WORK_START_TIME', 'ISDZ'] },
  { id: 'finish', label: 'Work Finish', keys: ['WORK_FINISH_DATE', 'IEDD'], kind: 'date', timeKeys: ['WORK_FINISH_TIME', 'IEDZ'] },
  { id: 'fcend', label: 'Forecast End', keys: ['FORECAST_END_DATE'], kind: 'date', timeKeys: ['FORECAST_END_TIME'] },
  { id: 'reason', label: 'Reason', keys: ['REASON', 'GRUND'] },
  { id: 'text', label: 'Confirm. text', keys: ['CONFIRMATION_TEXT', 'CONF_TEXT'] },
];

export const TOTAL_SLOTS: DetailSlot[] = [
  { id: 'cum', label: 'Cum. Actual Work', keys: ['TOTAL_CUMULATIVE_ACTUAL_WORK'], unitKeys: ['TOTAL_CUMULATIVE_ACTUAL_WORK_UNIT'], readOnly: true },
  { id: 'tdur', label: 'Actual Duration', keys: ['TOTAL_ACTUAL_DURATION'], unitKeys: ['TOTAL_ACTUAL_DURATION_UNIT'], readOnly: true },
  { id: 'fwork', label: 'Forecast Work', keys: ['TOTAL_FORECAST_WORK', 'FORECAST_WORK'], unitKeys: ['TOTAL_FORECAST_WORK_UNIT'], readOnly: true },
  { id: 'pdur', label: 'Planned Duration', keys: ['TOTAL_PLANNED_DURATION'], unitKeys: ['TOTAL_PLANNED_DURATION_UNIT'], readOnly: true },
  { id: 'astart', label: 'Actual Start', keys: ['TOTAL_ACTUAL_START_DATE'], kind: 'date', timeKeys: ['TOTAL_ACTUAL_START_TIME'], readOnly: true },
  { id: 'aend', label: 'Actual End', keys: ['TOTAL_ACTUAL_END_DATE'], kind: 'date', timeKeys: ['TOTAL_ACTUAL_END_TIME'], readOnly: true },
];

const HEADER_KEYS = ['ORDER', 'OPERATION', 'ACTIVITY', 'VORNR', 'OPERATION_SHORT_TEXT', 'LTXA1', 'SYSTEM_STATUS', 'ACTIVITY_ALIAS'];

/** First key from `keys` that exists on the row (value may be blank). */
export const resolveKey = (row: Record<string, unknown> | undefined, keys: string[] = []) =>
  row ? keys.find(k => k in row) : undefined;

/** Slots whose value key the row actually carries. */
export const presentSlots = (row: Record<string, unknown> | undefined, slots: DetailSlot[]) =>
  slots.filter(s => resolveKey(row, s.keys));

/** Scalar keys not used by any slot or header, in reply order. */
export const additionalKeys = (row: Record<string, unknown> | undefined) => {
  if (!row) return [];
  const used = new Set<string>(HEADER_KEYS);
  [...CONFIRMATION_SLOTS, ...TOTAL_SLOTS].forEach(s => [...s.keys, ...(s.unitKeys || []), ...(s.timeKeys || [])].forEach(k => used.add(k)));
  return Object.entries(row).filter(([k, v]) => !used.has(k) && (v === null || ['string', 'number', 'boolean'].includes(typeof v))).map(([k]) => k);
};

/** Display string; null/undefined -> blank, never a default. */
export const slotText = (row: Record<string, unknown> | undefined, key?: string) =>
  key && row && row[key] !== null && row[key] !== undefined ? String(row[key]) : '';

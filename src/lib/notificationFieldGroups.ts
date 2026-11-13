import type { ReactNode } from 'react';

/** A configured notification header field with the control the screen renders for it. */
export type NotificationField = { key: string; label: string; node: ReactNode };

const hiddenHeaderFields = new Set([
  'assembly', 'departmentresponsible', 'departmentresp', 'userresponsible', 'userresponsibl', 'defecttype',
  'malfunctiontplnr', 'malfunctionequipment', 'malfunctionfunctionallocation', 'strmlfntime', 'startofmalfunctiontime',
]);

const normalize = (value: string) => value.replace(/[^a-z0-9]/gi, '').toLowerCase();

/** Presentation-only removals: the value stays in the request, only the box is not shown. */
export const isHiddenHeaderField = (field: NotificationField) =>
  [field.key, field.label].some(value => hiddenHeaderFields.has(normalize(value)));

/** Which section a configured field belongs to, from its SAP key and mapped label. */
export const groupFor = (field: NotificationField) => {
  if (normalize(field.key) === 'longtext') return 'longText';
  const name = `${field.key} ${field.label}`.toLowerCase();
  if (/effect|affected|availability|avail\.|condition|cond\.|malfunctiontplnr|malfunctionequipment/.test(name)) return 'effect';
  if (/malfunction|malfn|endmlf|strmlf|downtime|breakdown/.test(name)) return 'malfunction';
  if (/date|time|dessttime|desendtm|dessendtm/.test(name)) return 'dates';
  if (/location|address|company|cost.?cent|plant.?section/.test(name)) return 'location';
  if (/responsib|assembly|revision|defect/.test(name)) return 'notification';
  return 'additional';
};

export const visibleFields = (fields: NotificationField[], group: string) =>
  fields.filter(field => !isHiddenHeaderField(field) && groupFor(field) === group);

const END_OF_MALFUNCTION_DATE = /^(endmlfendate|endmlfndate|endofmalfunctiondate|malfunctionenddate)$/;

/** The End of Malfunction Date box, whichever configured key backs it. */
export const isMalfunctionEndDate = (field: NotificationField) =>
  END_OF_MALFUNCTION_DATE.test(normalize(field.key)) || END_OF_MALFUNCTION_DATE.test(normalize(field.label));

/** Match only duration, not its separate unit control. */
export const isBreakdownDuration = (field: NotificationField) =>
  [field.key, field.label].some(value => /^(downtime|breakdownduration)$/.test(normalize(value)));

/**
 * Start/End field order: effect fields (SAP "Effect") sit directly after the
 * End of Malfunction Date box they belong beside.
 */
export const orderedMalfunctionFields = (fields: NotificationField[]) => {
  const malfunction = visibleFields(fields, 'malfunction');
  const effects = visibleFields(fields, 'effect');
  const anchor = [...malfunction].reverse().find(isMalfunctionEndDate);
  if (!anchor) return [...malfunction, ...effects];
  const index = malfunction.indexOf(anchor);
  return [...malfunction.slice(0, index + 1), ...effects, ...malfunction.slice(index + 1)];
};

/** Screen values for the fields actually shown, so an empty box never falls back to a saved template sample. */
export const screenValues = (fields: NotificationField[], values: Record<string, unknown>) =>
  Object.fromEntries(fields.map(field => [field.key, String(values[field.key] ?? '')]));

const START_FIELD = /^(ausvn|auztv|strmlfndate|strmlfntime|strmlfdate|strmlftime|malfunctionstartdate|malfunctionstarttime|startofmalfunctiondate|startofmalfunctiontime)$/;
const END_TIME_FIELD = /^(endmlfntime|endmlftime|ausbs|auztb|endofmalfunctiontime|malfunctionendtime)$/;
const START_FIXED = /^(ausvn|auztv|malfunctionstartdate|malfunctionstarttime)$/;

/**
 * Splits malfunction fields into SAP's Start date / End boxes and drops repeats
 * (same key or same label), plus start fields already rendered by the screen.
 */
export const splitMalfunctionFields = (fields: NotificationField[]) => {
  // Keep the last field for a repeated key/label (the live mapping), in original order.
  const seen = new Set<string>();
  const unique = [...fields].reverse().filter(field => {
    const ids = [normalize(field.key), normalize(field.label)];
    if (ids.some(id => START_FIXED.test(id) || seen.has(id))) return false;
    ids.forEach(id => seen.add(id));
    return true;
  }).reverse();
  const matches = (field: NotificationField, re: RegExp) => re.test(normalize(field.key)) || re.test(normalize(field.label));
  const start = unique.filter(field => matches(field, START_FIELD));
  const endDate = unique.filter(field => !start.includes(field) && isMalfunctionEndDate(field));
  const endTime = unique.filter(field => !start.includes(field) && matches(field, END_TIME_FIELD));
  const other = unique.filter(field => !start.includes(field) && !endDate.includes(field) && !endTime.includes(field));
  return { start, endDate, endTime, other };
};

const END_DATE_VALUE_KEY = /^(endmlfendate|endmlfndate|endofmalfunctiondate|malfunctionenddate|ausbs)$/;
const END_TIME_VALUE_KEY = /^(endmlfntime|endmlftime|auztb|endofmalfunctiontime|malfunctionendtime)$/;
/** End-of-malfunction date/time as held on screen, whichever configured SAP key backs each box. */
export const malfunctionEndValues = (values: Record<string, unknown>) => {
  const pick = (re: RegExp) => Object.keys(values).filter(k => re.test(normalize(k))).map(k => String(values[k] ?? '').trim()).find(Boolean) ?? '';
  return { endDate: pick(END_DATE_VALUE_KEY), endTime: pick(END_TIME_VALUE_KEY) };
};

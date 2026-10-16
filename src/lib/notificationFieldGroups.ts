import type { ReactNode } from 'react';

/** A configured notification header field with the control the screen renders for it. */
export type NotificationField = { key: string; label: string; node: ReactNode };

const hiddenHeaderFields = new Set([
  'assembly', 'departmentresponsible', 'departmentresp', 'userresponsible', 'userresponsibl', 'defecttype',
  'malfunctiontplnr', 'malfunctionequipment', 'malfunctionfunctionallocation',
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

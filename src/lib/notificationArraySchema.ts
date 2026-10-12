import type { SapFieldMapping } from '@/lib/sapConfig';

type Row = Record<string, unknown>;
const normalize = (key: string) => key.replace(/[_\s-]/g, '').toLowerCase();
const mappingPath = (path: string) => path.replace(/^CHANGE\./i, '');
const record = (value: unknown): Row => value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {};
const sectionRows = (payload: Row, section: string): Row[] => {
  const key = Object.keys(payload).find(key => normalize(key) === normalize(section));
  const value = key ? payload[key] : undefined;
  return Array.isArray(value) ? value.map(record) : [];
};

/** Display recovery never extends the active write contract or copies row values. */
export function notificationArraySchema(
  payload: Row, section: string, fields: SapFieldMapping[] = [], liveRows: Row[] = [],
  fallbackPayload: Row = {}, fallbackFields: SapFieldMapping[] = [], labels: Record<string, string> = {},
) {
  const templates = sectionRows(payload, section);
  const writableKeys = Object.keys(templates[0] || {});
  const keys: string[] = [];
  const add = (key: string) => { if (!keys.some(existing => normalize(existing) === normalize(key))) keys.push(key); };
  templates.forEach(row => Object.keys(row).forEach(add));
  const mapped = (mappings: SapFieldMapping[]) => mappings.forEach(field => {
    const match = mappingPath(String(field.sapParameter || '')).match(/^([^.[\]]+)\[\]\.(.+)$/);
    if (match && normalize(match[1]) === normalize(section)) add(match[2]);
  });
  // A populated contract remains authoritative; recover presentation only when absent.
  if (!keys.length) {
    mapped(fields);
    liveRows.forEach(row => Object.keys(row).forEach(add));
    sectionRows(fallbackPayload, section).forEach(row => Object.keys(row).forEach(add));
    mapped(fallbackFields);
  }
  const columns = keys.map(key => {
    const mapping = [...fields, ...fallbackFields].find(field => normalize(mappingPath(String(field.sapParameter))) === normalize(`${section}[].${key}`));
    const label = mapping?.uiFieldName;
    return { key, label: label && !label.includes('[]') ? label : labels[key.toUpperCase()] || key,
      writable: writableKeys.some(writable => normalize(writable) === normalize(key)) };
  });
  return { columns, blankRow: Object.fromEntries(writableKeys.map(key => [key, ''])) as Record<string, string> };
}
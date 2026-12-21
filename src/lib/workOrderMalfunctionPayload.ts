/** Only these six screen-owned fields extend older Work Order write templates. */
export const WORK_ORDER_MALFUNCTION_FIELDS = [
  { key: 'MSAUS', aliases: ['MSAUS', 'BREAKDOWN'] },
  { key: 'STRMLFNDATE', aliases: ['AUSVN', 'STRMLFNDATE'] },
  { key: 'ENDMLFNDATE', aliases: ['AUSBS', 'ENDMLFNDATE'] },
  { key: 'STRMLFNTIME', aliases: ['AUZTV', 'STRMLFNTIME'] },
  { key: 'ENDMLFNTIME', aliases: ['AUZTB', 'ENDMLFNTIME'] },
  { key: 'DOWNTIME', aliases: ['AUSZT', 'DOWNTIME'] },
] as const;

export type WorkOrderMalfunctionValues = Partial<Record<typeof WORK_ORDER_MALFUNCTION_FIELDS[number]['key'], unknown>>;

export function normalizeWorkOrderMalfunction(key: string, value: unknown): unknown {
  const text = String(value ?? '').trim();
  if (key === 'MSAUS') return /^(x|true|1)$/i.test(text) ? 'X' : '';
  if (key.endsWith('DATE')) return /^0{4}-?0{2}-?0{2}$/.test(text) ? '' : text.replace(/-/g, '');
  if (key === 'STRMLFNTIME' || key === 'ENDMLFNTIME') {
    const time = text.replace(/^(\d{2})(\d{2})(\d{2})$/, '$1:$2:$3');
    return /^\d{2}:\d{2}$/.test(time) ? `${time}:00` : time;
  }
  return typeof value === 'number' ? value : text;
}

export function applyWorkOrderMalfunction(target: Record<string, unknown>, values?: WorkOrderMalfunctionValues) {
  if (!values) return;
  WORK_ORDER_MALFUNCTION_FIELDS.forEach(({ key, aliases }) => {
    if (!Object.prototype.hasOwnProperty.call(values, key)) return;
    const value = normalizeWorkOrderMalfunction(key, values[key]);
    // Keep already-configured aliases consistent, but add only the requested canonical key.
    Object.keys(target).filter(candidate => aliases.some(alias => alias === candidate.toUpperCase()))
      .forEach(candidate => { target[candidate] = value; });
    target[key] = value;
  });
}

export function verifyWorkOrderMalfunction(edits: Record<string, unknown>, sent: Record<string, unknown>, live: Record<string, unknown>) {
  const mismatched: string[] = [];
  WORK_ORDER_MALFUNCTION_FIELDS.forEach(({ key, aliases }) => {
    if (!Object.keys(edits).some(candidate => aliases.some(alias => alias === candidate.toUpperCase()))) return;
    if (!(key in sent)) return;
    const liveKey = [key, ...aliases].map(alias => Object.keys(live).find(candidate => candidate.toUpperCase() === alias)).find(Boolean);
    const expected = normalizeWorkOrderMalfunction(key, sent[key]);
    const actual = normalizeWorkOrderMalfunction(key, liveKey ? live[liveKey] : '');
    if (String(expected) !== String(actual) && !(key === 'DOWNTIME' && String(expected) !== '' && String(actual) !== '' && Number(expected) === Number(actual))) mismatched.push(key);
  });
  return mismatched;
}
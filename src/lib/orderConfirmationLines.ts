export type LineColumn = { key: string; label: string; kind: 'text' | 'date' | 'flag' };

const KNOWN: Array<[string, string, LineColumn['kind']?]> = [
  ['RUECK', 'Confirmation'], ['ACTIVITY', 'Activity'], ['VORNR', 'Activity'], ['UVORN', 'SubO'],
  ['ISMNW', 'Act. Work'], ['WORKHOURS', 'Act. Work'], ['ARBEH', 'Unit'],
  ['AUERU', 'Final', 'flag'], ['AUSOR', 'Clear Res.', 'flag'], ['LEKNW', 'No Rem. Work', 'flag'],
  ['ARBPL', 'Work Ctr'], ['WERKS', 'Plant'], ['LARNT', 'Activity Type'], ['BUDAT', 'Postg Date', 'date'],
  ['PERNR', 'Pers. No.'], ['OFMNW', 'Rem. Work'], ['OFMNU', 'Unit'], ['ISDD', 'Work Start Date', 'date'],
  ['ISDZ', 'Work Start Time'], ['IEDD', 'Work Finish Date', 'date'], ['IEDZ', 'Work Finish Time'],
  ['GRUND', 'Cause'], ['CONF_TEXT', 'Confirmation text'], ['LTXA1', 'Operation short text'],
];

const isScalar = (v: unknown) => v === null || ['string', 'number', 'boolean'].includes(typeof v);
const hasValue = (v: unknown) => v !== undefined && v !== null && String(v).trim() !== '';

/** Columns in SAP IW42 order for keys SAP actually returned with a value; unknown scalar keys appended. */
export const buildLineColumns = (lines: Array<Record<string, unknown>>): LineColumn[] => {
  const present = (key: string) => lines.some(l => hasValue(l?.[key]));
  const cols: LineColumn[] = [];
  const used = new Set<string>();
  let activityShown = false;
  for (const [key, label, kind = 'text'] of KNOWN) {
    used.add(key);
    if (!present(key)) continue;
    if (label === 'Activity') { if (activityShown) continue; activityShown = true; }
    if (key === 'WORKHOURS' && cols.some(c => c.key === 'ISMNW')) continue;
    cols.push({ key, label, kind });
  }
  const extra: string[] = [];
  for (const l of lines) for (const [k, v] of Object.entries(l || {})) {
    if (!used.has(k) && !extra.includes(k) && isScalar(v) && present(k)) extra.push(k);
  }
  return [...cols, ...extra.map(key => ({ key, label: key, kind: 'text' as const }))];
};

export const formatLineCell = (value: unknown, kind: LineColumn['kind']) => {
  const s = String(value ?? '').trim();
  if (kind === 'date') {
    const c = s.replace(/-/g, '');
    if (/^\d{8}$/.test(c)) return `${c.slice(6, 8)}.${c.slice(4, 6)}.${c.slice(0, 4)}`;
  }
  return s;
};

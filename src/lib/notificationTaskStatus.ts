type Row = Record<string, unknown>;
const normalize = (key: string) => key.replace(/[_\s-]/g, '').toLowerCase();

/** Status keys SAP may use for a task row, in priority order. Display only. */
export const TASK_STATUS_ALIASES = [
  'TASK_STATUS', 'TASKSTATUS_TEXT', 'TASK_STATUS_TEXT', 'TASK_STAT', 'TSK_STATUS', 'TASK_STTXT',
  'STTXT', 'STATUS_TEXT', 'STATUS_TXT', 'SYS_STATUS', 'SYSTEM_STATUS', 'USER_STATUS', 'TXT04', 'TXT30', 'STAT', 'STATUS',
];

const text = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.map(text).filter(Boolean).join(', ');
  if (typeof value === 'object') {
    const nested = value as Row;
    return taskStatusText(nested) || text(nested.TEXT ?? nested.text ?? nested.VALUE ?? nested.value);
  }
  return String(value).trim();
};

export const isTaskStatusKey = (key: string) => normalize(key) === normalize('TASK_STATUS');

/** Find a readable status for a task row without mutating it. */
export function taskStatusText(row: Row): string {
  for (const alias of TASK_STATUS_ALIASES) {
    const key = Object.keys(row).find(candidate => normalize(candidate) === normalize(alias));
    if (!key) continue;
    const value = text(row[key]);
    if (value) return value;
  }
  return '';
}

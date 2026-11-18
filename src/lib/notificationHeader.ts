import type { SapFieldMapping } from '@/lib/sapConfig';

const normalized = (value: string) => value.replace(/[^a-z0-9]/gi, '').toLowerCase();
const scalar = (value: unknown): string => typeof value === 'string' || typeof value === 'number' ? String(value) : '';

/** Read-only resolution, independent of request defaults and list-derived statuses. */
export function notificationHeaderValues(row: Record<string, unknown>, mappings: SapFieldMapping[] = []) {
  const read = (keys: string[]) => {
    for (const key of keys) {
      const match = Object.keys(row).find(candidate => normalized(candidate) === normalized(key));
      const value = match ? scalar(row[match]) : '';
      if (value.trim()) return value;
    }
    return '';
  };
  const statusText = (value: string) => /^(true|false|0|1|s|e|success|error)$/i.test(value.trim()) ? '' : value;
  const mapped = mappings.filter(field => ['notificationstatus', 'notificstatus', 'notificationstatustext'].includes(normalized(field.uiFieldName || ''))).map(field => field.sapParameter || '').filter(Boolean);
  let status = '';
  for (const key of [...mapped, 'NOTIFICATIONSTATUS', 'STTXT', 'TXT04', 'STATUS_TEXT']) {
    status = statusText(read([key]));
    if (status) break;
  }
  if (!status) status = ['SYSTEM_STATUS', 'USER_STATUS'].map(key => statusText(read([key]))).filter(Boolean).join(' ');
  if (!status) status = statusText(read(['STATUS']));
  return { number: read(['QMNUM', 'NOTIFICATIONNUMBER']), status, order: read(['AUFNR', 'ORDERNUMBER']), companyCode: read(['BUKRS', 'COMPANYCODE']) };
}

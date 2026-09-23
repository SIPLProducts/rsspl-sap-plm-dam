import {
  callSapViaProxy,
  fetchMiddlewareSettings,
  fetchSapConfigs,
  fetchSapSystems,
  findActiveConfig,
  type SapApiConfig,
} from '@/lib/sapConfig';

export const CREATE_CLASS_MASTER_SAMPLE_PAYLOAD = {
  KLASSE_D: 'zup5',
  KLASSENART: '002',
  KLSTATUS: '1',
  KLASSENGR: 'PM',
  VALID_FROM: '',
  VALID_TO: '',
  DESC: 'testing',
  char: [{ NAME_CHAR: 'PRESSURE' }],
};

export const CREATE_CLASS_MASTER_SAMPLE_RESPONSE = [
  { MSGTXT: 'Start of class processing: 002 ZUP5', NUMBER: '001', STATUS: '' },
  { MSGTXT: 'Class type 002: Class ZUP5 already created', NUMBER: '001', STATUS: '' },
];

export type CreateClassMasterInput = {
  KLASSE_D?: string;
  KLASSENART?: string;
  KLSTATUS?: string;
  KLASSENGR?: string;
  VALID_FROM?: string;
  VALID_TO?: string;
  DESC?: string;
  char?: Array<{ NAME_CHAR?: string }>;
};

export type ClassMasterCreateResponseRow = Record<string, unknown>;

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const text = (value: unknown): string => String(value ?? '').trim();

export const buildCreateClassMasterPayload = (input: CreateClassMasterInput) => ({
  KLASSE_D: text(input.KLASSE_D),
  KLASSENART: text(input.KLASSENART),
  KLSTATUS: text(input.KLSTATUS),
  KLASSENGR: text(input.KLASSENGR),
  VALID_FROM: text(input.VALID_FROM),
  VALID_TO: text(input.VALID_TO),
  DESC: text(input.DESC),
  char: (input.char ?? []).map(item => ({ NAME_CHAR: text(item.NAME_CHAR) })),
});

export const normalizeCreateClassMasterResponse = (body: unknown): ClassMasterCreateResponseRow[] => {
  let parsed: unknown = body;
  if (typeof body === 'string') {
    try {
      parsed = JSON.parse(body);
    } catch {
      throw new Error('SAP returned an invalid JSON response');
    }
  }

  if (Array.isArray(parsed)) return parsed.map(asRecord).filter(row => Object.keys(row).length > 0);
  const root = asRecord(parsed);
  const d = asRecord(root.d);
  const candidates = [d.results, root.value, root.results, root.data];
  const wrapped = candidates.find(Array.isArray);
  if (Array.isArray(wrapped)) return wrapped.map(asRecord).filter(row => Object.keys(row).length > 0);
  return Object.keys(root).length > 0 ? [root] : [];
};

export const getCreateClassMasterResponseColumns = (rows: ClassMasterCreateResponseRow[]): string[] => {
  const columns = new Set<string>();
  rows.forEach(row => Object.keys(row).forEach(column => columns.add(column)));
  return [...columns];
};

const RESPONSE_LABELS: Record<string, string> = {
  MSGTXT: 'Message Text',
  NUMBER: 'Message Number',
  STATUS: 'Status',
};

const readableLabel = (key: string): string => key
  .replace(/[_-]+/g, ' ')
  .trim()
  .toLowerCase()
  .replace(/\b\w/g, character => character.toUpperCase());

export const getCreateClassMasterResponseLabels = (columns: string[]): Record<string, string> =>
  Object.fromEntries(columns.map(column => [column, RESPONSE_LABELS[column.toUpperCase()] || readableLabel(column) || column]));

export const formatCreateClassMasterResponseValue = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

export const getCreateClassMasterBusinessResult = (rows: ClassMasterCreateResponseRow[]) => {
  const messages = rows.map(row => text(row.MSGTXT)).filter(Boolean);
  const message = messages.join('\n');
  const explicitFailure = rows.some(row => {
    const status = text(row.STATUS).toUpperCase();
    const number = text(row.NUMBER);
    const rowMessage = text(row.MSGTXT);
    return status === 'FALSE'
      || /already created|error|failed|cannot|invalid|not created/i.test(rowMessage)
      || (!!number && number !== '200' && !['TRUE', 'SUCCESS', 'SUCCE'].includes(status));
  });
  const explicitSuccess = rows.some(row => {
    const status = text(row.STATUS).toUpperCase();
    return text(row.NUMBER) === '200'
      || ['TRUE', 'SUCCESS', 'SUCCE'].includes(status)
      || /created successfully/i.test(text(row.MSGTXT));
  });
  return { message, failed: explicitFailure || !explicitSuccess, success: explicitSuccess && !explicitFailure };
};

export const getCreateClassMasterConfig = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return findActiveConfig('Create Class Master', 'POST')
    || findActiveConfig('Class Master Create', 'POST')
    || findActiveConfig('Create Class', 'POST')
    || findActiveConfig('Class Master', 'POST');
};

export const createClassMasterInSap = async (input: CreateClassMasterInput) => {
  const config = await getCreateClassMasterConfig();
  if (!config) throw new Error('No active Create Class Master API configured in API Settings');

  const payload = buildCreateClassMasterPayload(input);
  const result = await callSapViaProxy({ ...config, method: 'POST', bodyRootKey: '' }, payload);
  if (result.status < 200 || result.status >= 300) {
    let message = result.body || `Create Class Master failed — ${result.status}`;
    try {
      const parsed = asRecord(JSON.parse(message));
      message = text(parsed.error) || text(parsed.message) || message;
    } catch {
      // Preserve the SAP or middleware response text.
    }
    throw new Error(message);
  }

  const rows = normalizeCreateClassMasterResponse(result.body);
  return { rows, business: getCreateClassMasterBusinessResult(rows) };
};
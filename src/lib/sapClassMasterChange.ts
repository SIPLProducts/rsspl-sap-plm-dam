import {
  callSapViaProxy,
  fetchMiddlewareSettings,
  fetchSapConfigs,
  fetchSapSystems,
  findActiveConfig,
  type SapApiConfig,
} from '@/lib/sapConfig';
import {
  formatCreateClassMasterResponseValue,
  getCreateClassMasterResponseColumns,
  getCreateClassMasterResponseLabels,
  normalizeCreateClassMasterResponse,
  type ClassMasterCreateResponseRow,
} from '@/lib/sapClassMasterCreate';

export const CHANGE_CLASS_MASTER_SAMPLE_PAYLOAD = {
  change: {
    KLASSE_D: 'ZUP3',
    KLASSENART: '002',
    KLSTATUS: '1',
    KLASSENGR: '',
    VALID_FROM: '2022-09-22',
    VALID_TO: '9999-12-31',
    DESC: 'testing5',
    CHAR: [{ NAME_CHAR: 'MVLMVTW' }],
  },
};

export const CHANGE_CLASS_MASTER_SAMPLE_RESPONSE = [
  { MSGTXT: 'Start of class processing: 002 ZUP3', NUMBER: '001' },
  { MSGTXT: 'Class ZUP3  updated successfully.', NUMBER: '200' },
];

export type ChangeClassMasterInput = {
  KLASSE_D?: string;
  KLASSENART?: string;
  KLSTATUS?: string;
  KLASSENGR?: string;
  VALID_FROM?: string;
  VALID_TO?: string;
  DESC?: string;
  CHAR?: Array<{ NAME_CHAR?: string }>;
};

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const text = (value: unknown): string => String(value ?? '').trim();

export const buildChangeClassMasterPayload = (input: ChangeClassMasterInput) => ({
  change: {
    KLASSE_D: text(input.KLASSE_D),
    KLASSENART: text(input.KLASSENART),
    KLSTATUS: text(input.KLSTATUS),
    KLASSENGR: text(input.KLASSENGR),
    VALID_FROM: text(input.VALID_FROM),
    VALID_TO: text(input.VALID_TO),
    DESC: text(input.DESC),
    CHAR: (input.CHAR ?? []).map(item => ({ NAME_CHAR: text(item.NAME_CHAR) })),
  },
});

export const getChangeClassMasterBusinessResult = (rows: ClassMasterCreateResponseRow[]) => {
  const messages = rows.map(row => text(row.MSGTXT)).filter(Boolean);
  const message = messages.join('\n');
  const explicitFailure = rows.some(row => {
    const status = text(row.STATUS).toUpperCase();
    return ['FALSE', 'ERROR', 'FAILED', 'FAILURE'].includes(status)
      || /\berror\b|\bfailed\b|\bcannot\b|\binvalid\b|not updated|not changed/i.test(text(row.MSGTXT));
  });
  const explicitSuccess = rows.some(row => {
    const status = text(row.STATUS).toUpperCase();
    return text(row.NUMBER) === '200'
      || ['TRUE', 'SUCCESS', 'SUCCE'].includes(status)
      || /updated successfully|successfully updated|changed successfully|successfully changed/i.test(text(row.MSGTXT));
  });
  return { message, failed: explicitFailure || !explicitSuccess, success: explicitSuccess && !explicitFailure };
};

export const getChangeClassMasterConfig = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return findActiveConfig('Change Class Master', 'PUT')
    || findActiveConfig('Class Master Change', 'PUT')
    || findActiveConfig('Update Class Master', 'PUT');
};

export const changeClassMasterInSap = async (input: ChangeClassMasterInput) => {
  const config = await getChangeClassMasterConfig();
  if (!config) throw new Error('No active Change Class Master API configured in API Settings');

  const payload = buildChangeClassMasterPayload(input);
  const result = await callSapViaProxy({ ...config, method: 'PUT', bodyRootKey: 'change' }, payload);
  if (result.status < 200 || result.status >= 300) {
    let message = result.body || `Change Class Master failed — ${result.status}`;
    try {
      const parsed = asRecord(JSON.parse(message));
      message = text(parsed.error) || text(parsed.message) || message;
    } catch {
      // Preserve the SAP or middleware response text.
    }
    throw new Error(message);
  }

  const rows = normalizeCreateClassMasterResponse(result.body);
  return { rows, business: getChangeClassMasterBusinessResult(rows) };
};

export {
  formatCreateClassMasterResponseValue as formatChangeClassMasterResponseValue,
  getCreateClassMasterResponseColumns as getChangeClassMasterResponseColumns,
  getCreateClassMasterResponseLabels as getChangeClassMasterResponseLabels,
};

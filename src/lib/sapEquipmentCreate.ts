import { buildRequestBody, callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

/** Sample payload for the DAM SAP endpoint POST /dam/ie01/create?sap-client=300 */
export const CREATE_EQUIPMENT_SAMPLE_PAYLOAD = {
  EQART: 'CRANE',
  KTX01: 'TEST',
  EQTYP: '0',
  START_FROM: '20260515',
  WARRANTY_START: '20260826',
  WARRANTY_END: '99990626',
  ACQDATE: '20240501',
  ACQUISVAL: '',
  HERST: '',
  MANMODEL: '',
  MANSERNO: '',
  BAUJJ: '2024',
  BAUMM: '03',
  SWERK: '1083',
  STORT: '',
  ABCINDIC: 'A',
  SORTFIELD: 'PUMP-GROUP-1',
  COMP_CODE: '3140',
  KOSTL: '',
  IWERK: '',
  PLANGROUP: '',
  CATPROFILE: '',
  ASSET_NO: '',
  TPLNR: '',
  READ_SUPEQ: '',
  INST_POS: '',
};

export const CREATE_EQUIPMENT_KEYS = Object.keys(CREATE_EQUIPMENT_SAMPLE_PAYLOAD);

export const CREATE_EQUIPMENT_SAMPLE_RESPONSE = [
  { MSGTXT: 'Equipment 20000658 created successfully.', NUMBER: '200', MSG_TYPE: 'S' },
];

export const CREATE_EQUIPMENT_FIELDS = [
  { id: 'ce-1', uiFieldName: 'Object Type', sapParameter: 'EQART', dataType: 'String', required: true },
  { id: 'ce-2', uiFieldName: 'Description', sapParameter: 'KTX01', dataType: 'String', required: true },
  { id: 'ce-3', uiFieldName: 'Equipment Category', sapParameter: 'EQTYP', dataType: 'String', required: true },
  { id: 'ce-4', uiFieldName: 'Start-up Date', sapParameter: 'START_FROM', dataType: 'String', required: false },
  { id: 'ce-5', uiFieldName: 'Warranty Start', sapParameter: 'WARRANTY_START', dataType: 'String', required: false },
  { id: 'ce-6', uiFieldName: 'Warranty End', sapParameter: 'WARRANTY_END', dataType: 'String', required: false },
  { id: 'ce-7', uiFieldName: 'Acquisition Date', sapParameter: 'ACQDATE', dataType: 'String', required: false },
  { id: 'ce-8', uiFieldName: 'Acquisition Value', sapParameter: 'ACQUISVAL', dataType: 'String', required: false },
  { id: 'ce-9', uiFieldName: 'Manufacturer', sapParameter: 'HERST', dataType: 'String', required: false },
  { id: 'ce-10', uiFieldName: 'Model Number', sapParameter: 'MANMODEL', dataType: 'String', required: false },
  { id: 'ce-11', uiFieldName: 'Manufact. Serial Number', sapParameter: 'MANSERNO', dataType: 'String', required: false },
  { id: 'ce-12', uiFieldName: 'Construction Year', sapParameter: 'BAUJJ', dataType: 'String', required: false },
  { id: 'ce-13', uiFieldName: 'Construction Month', sapParameter: 'BAUMM', dataType: 'String', required: false },
  { id: 'ce-14', uiFieldName: 'Maintenance Plant', sapParameter: 'SWERK', dataType: 'String', required: true },
  { id: 'ce-15', uiFieldName: 'Location', sapParameter: 'STORT', dataType: 'String', required: false },
  { id: 'ce-16', uiFieldName: 'ABC Indicator', sapParameter: 'ABCINDIC', dataType: 'String', required: false },
  { id: 'ce-17', uiFieldName: 'Sort Field', sapParameter: 'SORTFIELD', dataType: 'String', required: false },
  { id: 'ce-18', uiFieldName: 'Company Code', sapParameter: 'COMP_CODE', dataType: 'String', required: false },
  { id: 'ce-19', uiFieldName: 'Cost Center', sapParameter: 'KOSTL', dataType: 'String', required: false },
  { id: 'ce-20', uiFieldName: 'Planning Plant', sapParameter: 'IWERK', dataType: 'String', required: false },
  { id: 'ce-21', uiFieldName: 'Planner Group', sapParameter: 'PLANGROUP', dataType: 'String', required: false },
  { id: 'ce-22', uiFieldName: 'Catalog Profile', sapParameter: 'CATPROFILE', dataType: 'String', required: false },
  { id: 'ce-23', uiFieldName: 'Asset', sapParameter: 'ASSET_NO', dataType: 'String', required: false },
  { id: 'ce-24', uiFieldName: 'Functional Location', sapParameter: 'TPLNR', dataType: 'String', required: false },
  { id: 'ce-25', uiFieldName: 'Superior Equipment', sapParameter: 'READ_SUPEQ', dataType: 'String', required: false },
  { id: 'ce-26', uiFieldName: 'Position', sapParameter: 'INST_POS', dataType: 'String', required: false },
];

const DATE_KEYS = ['START_FROM', 'WARRANTY_START', 'WARRANTY_END', 'ACQDATE'];

/** Normalize any date-ish value (2026-05-15, 15/05/2026, 20260515) to YYYYMMDD. */
export const toSapDate = (value: unknown): string => {
  const raw = String(value ?? '').trim();
  if (!raw || /^0+(-0+)*$/.test(raw.replace(/-/g, ''))) return '';
  if (/^\d{8}$/.test(raw)) return raw;
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}${iso[2]}${iso[3]}`;
  const dmy = raw.match(/^(\d{2})[/.](\d{2})[/.](\d{4})$/);
  if (dmy) return `${dmy[3]}${dmy[2]}${dmy[1]}`;
  return raw.replace(/\D/g, '');
};

/** Flat create body with every SAP key present (blank when unknown). */
export const normalizeCreateEquipmentPayload = (payload: unknown): Record<string, string> => {
  const source = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  return CREATE_EQUIPMENT_KEYS.reduce<Record<string, string>>((acc, key) => {
    const value = source[key];
    const str = value === undefined || value === null ? '' : String(value).trim();
    acc[key] = DATE_KEYS.includes(key) ? toSapDate(str) : str;
    return acc;
  }, {});
};

export const buildCreateEquipmentPayload = (config: SapApiConfig, payload: unknown): Record<string, string> => {
  const configured = buildRequestBody(config);
  const template = configured && typeof configured === 'object' && !Array.isArray(configured)
    ? configured as Record<string, unknown>
    : {};
  const supplied = payload && typeof payload === 'object' && !Array.isArray(payload)
    ? payload as Record<string, unknown>
    : {};
  const hidden = new Set(['WARRANTY_START', 'WARRANTY_END', 'STORT', 'SORTFIELD', 'ASSET_NO']);
  const merged = { ...template, ...supplied };
  hidden.forEach(key => {
    const configuredKey = Object.keys(template).find(candidate => candidate.toUpperCase() === key);
    const suppliedKey = Object.keys(supplied).find(candidate => candidate.toUpperCase() === key);
    if (configuredKey) merged[configuredKey] = template[configuredKey];
    if (suppliedKey && suppliedKey !== configuredKey) delete merged[suppliedKey];
  });
  return normalizeCreateEquipmentPayload(merged);
};

const parseSapBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  try { return JSON.parse(body); } catch { return body; }
};

export const getCreateEquipmentResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  const obj = first && typeof first === 'object' ? (first as Record<string, unknown>) : {};
  const message = String(obj.MSGTXT ?? (typeof parsed === 'string' ? parsed : '')).replace(/^"|"$/g, '').trim();
  const msgType = String(obj.MSG_TYPE ?? obj.STATUS ?? '').toUpperCase();
  const number = String(obj.NUMBER ?? '').trim();
  const match = message.match(/Equipment\s+(\d+)/i);

  const failed = msgType === 'E' || msgType === 'A' || msgType === 'FALSE'
    || /not available|no data found|error|failed|cannot|invalid/i.test(message);

  return {
    message,
    msgType,
    equipmentNumber: match ? match[1] : '',
    failed,
    success: !failed && (msgType === 'S' || msgType === 'TRUE' || number === '200' || /created successfully/i.test(message)),
  };
};

export const callCreateEquipment = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getCreateEquipmentResult> }> => {
  const writeConfig = { ...config, method: (config.method || 'POST').toUpperCase() } as SapApiConfig;
  // No CSRF preflight: this custom DAM endpoint accepts the payload directly,
  // and a preflight creates a different SAP session than the working request.
  const result = await callSapViaProxy(writeConfig, buildCreateEquipmentPayload(writeConfig, payload));
  return { ...result, business: getCreateEquipmentResult(result.body) };
};

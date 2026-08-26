import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';
import { toSapDate } from '@/lib/sapEquipmentCreate';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

/** Sample payload for the DAM SAP endpoint PUT /dam/ie01/create?sap-client=300 */
export const CHANGE_EQUIPMENT_SAMPLE_PAYLOAD = {
  CHANGE: {
    EQUNR: '20000646',
    EQTYP: '0',
    KTX01: 'pump-1',
    EQART: '',
    START_FROM: '20260825',
    ACQDATE: '',
    ACQUISVAL: '',
    HERST: '',
    MANMODEL: '',
    MANSERNO: '',
    BAUJJ: '',
    BAUMM: '',
    WARRANTY_START: '20260825',
    WARRANTY_END: '99991231',
    SWERK: '1083',
    STORT: '',
    ABCINDIC: '',
    SORTFIELD: '',
    COMP_CODE: '3140',
    ASSET_NO: '',
    LGWID: '',
    KOSTL: '',
    IWERK: '',
    TPLNR: '',
    PLANGROUP: '',
    CATPROFILE: '',
    READ_SUPEQ: '',
    TECHID: '',
    INST_POS: '',
  },
};

export const CHANGE_EQUIPMENT_FIELD_KEYS = Object.keys(CHANGE_EQUIPMENT_SAMPLE_PAYLOAD.CHANGE);

export const CHANGE_EQUIPMENT_SAMPLE_RESPONSE = [
  { MSGTXT: 'Equpiment 20000646 updated successfully.', NUMBER: '200', MSG_TYPE: '' },
];

export const CHANGE_EQUIPMENT_FIELDS = [
  { id: 'che-1', uiFieldName: 'Equipment Number', sapParameter: 'EQUNR', dataType: 'String', required: true },
  { id: 'che-2', uiFieldName: 'Equipment Category', sapParameter: 'EQTYP', dataType: 'String', required: false },
  { id: 'che-3', uiFieldName: 'Description', sapParameter: 'KTX01', dataType: 'String', required: true },
  { id: 'che-4', uiFieldName: 'Object Type', sapParameter: 'EQART', dataType: 'String', required: false },
  { id: 'che-5', uiFieldName: 'Start-up Date', sapParameter: 'START_FROM', dataType: 'String', required: false },
  { id: 'che-6', uiFieldName: 'Acquisition Date', sapParameter: 'ACQDATE', dataType: 'String', required: false },
  { id: 'che-7', uiFieldName: 'Acquisition Value', sapParameter: 'ACQUISVAL', dataType: 'String', required: false },
  { id: 'che-8', uiFieldName: 'Manufacturer', sapParameter: 'HERST', dataType: 'String', required: false },
  { id: 'che-9', uiFieldName: 'Model Number', sapParameter: 'MANMODEL', dataType: 'String', required: false },
  { id: 'che-10', uiFieldName: 'Manufact. Serial Number', sapParameter: 'MANSERNO', dataType: 'String', required: false },
  { id: 'che-11', uiFieldName: 'Construction Year', sapParameter: 'BAUJJ', dataType: 'String', required: false },
  { id: 'che-12', uiFieldName: 'Construction Month', sapParameter: 'BAUMM', dataType: 'String', required: false },
  { id: 'che-13', uiFieldName: 'Warranty Start', sapParameter: 'WARRANTY_START', dataType: 'String', required: false },
  { id: 'che-14', uiFieldName: 'Warranty End', sapParameter: 'WARRANTY_END', dataType: 'String', required: false },
  { id: 'che-15', uiFieldName: 'Maintenance Plant', sapParameter: 'SWERK', dataType: 'String', required: true },
  { id: 'che-16', uiFieldName: 'Location', sapParameter: 'STORT', dataType: 'String', required: false },
  { id: 'che-17', uiFieldName: 'ABC Indicator', sapParameter: 'ABCINDIC', dataType: 'String', required: false },
  { id: 'che-18', uiFieldName: 'Sort Field', sapParameter: 'SORTFIELD', dataType: 'String', required: false },
  { id: 'che-19', uiFieldName: 'Company Code', sapParameter: 'COMP_CODE', dataType: 'String', required: false },
  { id: 'che-20', uiFieldName: 'Asset', sapParameter: 'ASSET_NO', dataType: 'String', required: false },
  { id: 'che-21', uiFieldName: 'Main Work Center', sapParameter: 'LGWID', dataType: 'String', required: false },
  { id: 'che-22', uiFieldName: 'Cost Center', sapParameter: 'KOSTL', dataType: 'String', required: false },
  { id: 'che-23', uiFieldName: 'Planning Plant', sapParameter: 'IWERK', dataType: 'String', required: false },
  { id: 'che-24', uiFieldName: 'Functional Location', sapParameter: 'TPLNR', dataType: 'String', required: false },
  { id: 'che-25', uiFieldName: 'Planner Group', sapParameter: 'PLANGROUP', dataType: 'String', required: false },
  { id: 'che-26', uiFieldName: 'Catalog Profile', sapParameter: 'CATPROFILE', dataType: 'String', required: false },
  { id: 'che-27', uiFieldName: 'Superior Equipment', sapParameter: 'READ_SUPEQ', dataType: 'String', required: false },
  { id: 'che-28', uiFieldName: 'Technical Ident. Number', sapParameter: 'TECHID', dataType: 'String', required: false },
  { id: 'che-29', uiFieldName: 'Position', sapParameter: 'INST_POS', dataType: 'String', required: false },
];

const DATE_KEYS = ['START_FROM', 'ACQDATE', 'WARRANTY_START', 'WARRANTY_END'];

const parseSapBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  try { return JSON.parse(body); } catch { return body; }
};

export const getSapEquipmentBusinessResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  const obj = first && typeof first === 'object' ? first as Record<string, unknown> : {};
  const message = String(obj.MSGTXT ?? (typeof parsed === 'string' ? parsed : '')).replace(/^"|"$/g, '').trim();
  const msgType = String(obj.MSG_TYPE ?? obj.STATUS ?? '').toUpperCase();
  const number = String(obj.NUMBER ?? '').trim();
  const match = message.match(/(?:Equipment|Equpiment)\s+(\d+)/i);

  const failed = msgType === 'E' || msgType === 'A' || msgType === 'FALSE'
    || /data is not available|no data found|not available|error|failed|cannot|invalid/i.test(message);

  return {
    message,
    msgType,
    equipmentNumber: match ? match[1] : '',
    failed,
    success: !failed && (
      msgType === 'S' || msgType === 'TRUE' || number === '200'
      || /updated successfully|equipment .*updated/i.test(message)
    ),
  };
};

/** Build the { CHANGE: { ... } } body with every SAP key present (blank when unknown). */
export const normalizeChangeEquipmentPayload = (payload: unknown) => {
  const root = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  const source = { ...((root.CHANGE as Record<string, unknown>) || root) };

  // Common aliases coming from the form / SAP display response.
  if (!source.STORT && source.PMLOC) source.STORT = source.PMLOC;
  if (!source.COMP_CODE && source.BUKRS) source.COMP_CODE = source.BUKRS;
  if (!source.ABCINDIC && source.ABCKZ) source.ABCINDIC = source.ABCKZ;
  if (!source.SORTFIELD && source.EQFNR) source.SORTFIELD = source.EQFNR;
  if (!source.ASSET_NO && source.ANLNR) source.ASSET_NO = source.ANLNR;
  if (!source.PLANGROUP && source.INGRP) source.PLANGROUP = source.INGRP;
  if (!source.CATPROFILE && source.RBNR) source.CATPROFILE = source.RBNR;
  if (!source.READ_SUPEQ && source.HEQUI) source.READ_SUPEQ = source.HEQUI;
  if (!source.TECHID && source.TIDNR) source.TECHID = source.TIDNR;
  if (!source.INST_POS && source.POSNR) source.INST_POS = source.POSNR;
  if (!source.MANMODEL && source.TYPBZ) source.MANMODEL = source.TYPBZ;
  if (!source.MANSERNO && source.SERGE) source.MANSERNO = source.SERGE;

  const change = CHANGE_EQUIPMENT_FIELD_KEYS.reduce<Record<string, string>>((acc, key) => {
    const value = source[key];
    const str = value === undefined || value === null ? '' : String(value).trim();
    acc[key] = DATE_KEYS.includes(key) ? toSapDate(str) : str;
    return acc;
  }, {});

  return { CHANGE: change };
};

export const callChangeEquipment = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapEquipmentBusinessResult> }> => {
  const method = (config.method || 'PUT').toUpperCase();
  const writeConfig = { ...config, method } as SapApiConfig;

  // This custom SAP endpoint accepts the payload directly; no CSRF preflight
  // (same approach that works for Create Equipment).
  const result = await callSapViaProxy(writeConfig, normalizeChangeEquipmentPayload(payload));
  return { ...result, business: getSapEquipmentBusinessResult(result.body) };
};

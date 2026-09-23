import {
  callSapViaProxy,
  fetchMiddlewareSettings,
  fetchSapConfigs,
  fetchSapSystems,
  findActiveConfig,
  type SapApiConfig,
  type SapFieldMapping,
} from '@/lib/sapConfig';

export type SapClassCharacteristic = Record<string, unknown>;

export type SapClassMaster = {
  ClassNumber: string;
  ClassType: string;
  SapFields: Record<string, unknown>;
  characteristics: SapClassCharacteristic[];
};

export const DISPLAY_CLASS_MASTER_SAMPLE_PAYLOAD = {
  klasse_d: 'ZUP3',
  klassenart: '002',
};

export const DISPLAY_CLASS_MASTER_SAMPLE_RESPONSE = {
  KLASSE_D: 'ZUP3',
  KLASSENART: '002',
  KLSTATUS: '1',
  KLASSENGR: '',
  VALID_FROM: '2022-09-22',
  VALID_TO: '9999-12-31',
  DESC: 'testing5',
  CHAR: [{ NAME_CHAR: 'PRESSURE' }, { NAME_CHAR: 'MVLMVTW' }],
};

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const valueFor = (record: Record<string, unknown>, key: string): unknown =>
  Object.entries(record).find(([candidate]) => candidate.toUpperCase() === key.toUpperCase())?.[1];

const text = (value: unknown): string => String(value ?? '').trim();

const extractRows = (body: string): unknown[] => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    throw new Error('SAP returned an invalid JSON response');
  }

  if (Array.isArray(parsed)) return parsed;
  const root = asRecord(parsed);
  const d = asRecord(root.d);
  if (Array.isArray(d.results)) return d.results;
  if (Array.isArray(root.value)) return root.value;
  if (Array.isArray(root.results)) return root.results;
  if (Array.isArray(root.data)) return root.data;
  return Object.keys(root).length ? [root] : [];
};

export const normalizeClassMasterRows = (body: string): SapClassMaster[] => extractRows(body)
  .map(row => {
    const source = asRecord(row);
    const characteristicValue = valueFor(source, 'CHAR');
    const characteristics = Array.isArray(characteristicValue)
      ? characteristicValue.map(asRecord).filter(item => Object.keys(item).length > 0)
      : [];
    const sapFields = Object.fromEntries(
      Object.entries(source).filter(([key]) => key.toUpperCase() !== 'CHAR'),
    );
    return {
      ClassNumber: text(valueFor(source, 'KLASSE_D')),
      ClassType: text(valueFor(source, 'KLASSENART')),
      SapFields: sapFields,
      characteristics,
    };
  })
  .filter(row => row.ClassNumber || row.ClassType || Object.keys(row.SapFields).length > 0);

export const getClassMasterColumns = (rows: SapClassMaster[]): string[] => {
  const columns = new Set<string>();
  rows.forEach(row => Object.keys(row.SapFields).forEach(column => columns.add(column)));
  return [...columns];
};

export const getClassCharacteristicColumns = (rows: SapClassMaster[]): string[] => {
  const columns = new Set<string>();
  rows.forEach(row => row.characteristics.forEach(item => Object.keys(item).forEach(column => columns.add(column))));
  return [...columns];
};

export const formatClassMasterValue = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const DEFAULT_LABELS: Record<string, string> = {
  KLASSE_D: 'Class Number',
  KLASSENART: 'Class Type',
  KLSTATUS: 'Class Status',
  KLASSENGR: 'Class Group',
  VALID_FROM: 'Valid From',
  VALID_TO: 'Valid To',
  DESC: 'Description',
  NAME_CHAR: 'Characteristic Name',
};

const readableLabel = (parameter: string): string => parameter
  .replace(/^CHAR\[\]\./i, '')
  .replace(/[_-]+/g, ' ')
  .trim()
  .toLowerCase()
  .replace(/\b\w/g, character => character.toUpperCase());

export const getClassMasterFieldLabels = (
  columns: string[],
  fields: SapFieldMapping[] = [],
  nested = false,
): Record<string, string> => {
  const configured = new Map(fields
    .filter(field => field.sapParameter && field.uiFieldName)
    .map(field => [field.sapParameter?.trim().toUpperCase(), field.uiFieldName?.trim()]));

  return Object.fromEntries(columns.map(column => {
    const parameter = nested ? `CHAR[].${column}` : column;
    return [column, configured.get(parameter.toUpperCase()) || DEFAULT_LABELS[column.toUpperCase()] || readableLabel(column) || column];
  }));
};

export const buildClassMasterDisplayPayload = (classNumber: string, classType: string) => ({
  klasse_d: classNumber.trim(),
  klassenart: classType.trim(),
});

export const getClassMasterDisplayConfig = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return findActiveConfig('Class Master Display', 'PUT')
    || findActiveConfig('Display Class Master', 'PUT')
    || findActiveConfig('Class Master', 'PUT');
};

export const fetchClassMasterFromSap = async (
  classNumber: string,
  classType: string,
): Promise<{ rows: SapClassMaster[]; fields: SapFieldMapping[] }> => {
  const config = await getClassMasterDisplayConfig();
  if (!config) throw new Error('No active Class Master Display API configured in API Settings');

  const payload = buildClassMasterDisplayPayload(classNumber, classType);
  const result = await callSapViaProxy({
    ...config,
    method: 'PUT',
    bodyTemplate: JSON.stringify(payload),
    bodyRootKey: '',
  }, payload);
  if (result.status < 200 || result.status >= 300) {
    let message = result.body || `Class Master Display failed — ${result.status}`;
    try {
      const parsed = asRecord(JSON.parse(message));
      message = text(parsed.error) || text(parsed.message) || message;
    } catch {
      // Preserve the SAP or middleware response text.
    }
    throw new Error(message);
  }

  return { rows: normalizeClassMasterRows(result.body), fields: config.fields ?? [] };
};
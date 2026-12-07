import type { WorkOrder } from '@/types/sap';
import {
  callSapViaProxy,
  fetchMiddlewareSettings,
  fetchSapConfigs,
  fetchSapSystems,
  findActiveConfig,
  type SapApiConfig,
  type SapFieldMapping,
} from '@/lib/sapConfig';

export type SapWorkOrder = WorkOrder & {
  /** Complete SAP response row retained for configuration-driven display. */
  SapResponse?: Record<string, unknown>;
};

export type WorkOrderDisplayData = {
  rows: SapWorkOrder[];
  fields: SapFieldMapping[];
};

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const valueByKey = (record: Record<string, unknown>, ...keys: string[]): unknown => {
  const entries = Object.entries(record);
  for (const key of keys) {
    const match = entries.find(([candidate]) => candidate.toLowerCase() === key.toLowerCase());
    if (match && match[1] !== undefined && match[1] !== null) return match[1];
  }
  return undefined;
};

const text = (...values: unknown[]): string => {
  for (const value of values) {
    const normalized = String(value ?? '').trim();
    if (normalized) return normalized;
  }
  return '';
};

export const stripWorkOrderLeadingZeros = (value: unknown): string => {
  const source = String(value ?? '').trim();
  const stripped = source.replace(/^0+/, '');
  return stripped || source;
};

const ORDER_STATUSES = ['CRTD', 'REL', 'PCNF', 'CNF', 'TECO', 'CLSD'] as const;

const normalizeStatus = (row: Record<string, unknown>): WorkOrder['Status'] => {
  const raw = text(valueByKey(row, 'TXT04', 'STATUS', 'SystemStatus')).toUpperCase();
  const code = raw.split(/\s+/).find(part => (ORDER_STATUSES as readonly string[]).includes(part));
  if (code) return code as WorkOrder['Status'];
  if (raw.includes('RELEASED')) return 'REL';
  if (raw.includes('PARTIALLY')) return 'PCNF';
  if (raw.includes('CONFIRMED')) return 'CNF';
  if (raw.includes('COMPLETE')) return 'TECO';
  if (raw.includes('CLOSED')) return 'CLSD';
  return 'CRTD';
};

const normalizePriority = (value: unknown): WorkOrder['Priority'] => {
  const priority = text(value);
  return (['1', '2', '3', '4'].includes(priority) ? priority : '3') as WorkOrder['Priority'];
};

const extractRows = (body: string): Record<string, unknown>[] => {
  let parsed: unknown;
  try { parsed = JSON.parse(body); } catch { return []; }
  if (Array.isArray(parsed)) return parsed.map(asRecord);
  const root = asRecord(parsed);
  const d = asRecord(root.d);
  const candidates = [d.results, root.results, root.value, root.data, root.items];
  const array = candidates.find(Array.isArray);
  if (Array.isArray(array)) return array.map(asRecord);
  return Object.keys(d).length ? [d] : (Object.keys(root).length ? [root] : []);
};

const normalizeOperations = (value: unknown): WorkOrder['Operations'] => (Array.isArray(value) ? value : [])
  .map(asRecord)
  .map(operation => ({
    OperationNumber: text(valueByKey(operation, 'ACTIVITY', 'VORNR', 'OperationNumber')),
    OperationText: text(valueByKey(operation, 'LTXA1', 'OperationText')),
    ActivityType: text(valueByKey(operation, 'LARNT', 'ActivityType')),
    WorkHours: Number(valueByKey(operation, 'WORKHOURS', 'ARBEI', 'WorkHours') ?? 0),
    NumberOfPersons: Number(valueByKey(operation, 'ANZZL', 'NumberOfPersons') ?? 0),
    Unit: text(valueByKey(operation, 'ARBEH', 'Unit')),
  }));

const normalizeComponents = (value: unknown): WorkOrder['Components'] => (Array.isArray(value) ? value : [])
  .map(asRecord)
  .map(component => ({
    ItemNumber: text(valueByKey(component, 'ITEMNO', 'POSNR', 'ItemNumber')),
    ComponentNumber: text(valueByKey(component, 'MATNR', 'ComponentNumber')),
    Description: text(valueByKey(component, 'MATXT', 'Description')),
    Quantity: Number(valueByKey(component, 'MENGE', 'Quantity') ?? 0),
    Unit: text(valueByKey(component, 'EINHEIT', 'MEINS', 'Unit')),
    ProductType: text(valueByKey(component, 'PRODUCTTYPE', 'ProductType')),
    StorageLocation: text(valueByKey(component, 'LGORT', 'StorageLocation')),
  }));

export const normalizeWorkOrderRows = (body: string): SapWorkOrder[] => extractRows(body)
  .map(row => ({
    OrderNumber: stripWorkOrderLeadingZeros(valueByKey(row, 'AUFNR', 'ORDER', 'OrderNumber', 'MaintenanceOrder')),
    NotificationNumber: stripWorkOrderLeadingZeros(valueByKey(row, 'QMNUM', 'NotificationNumber', 'MaintenanceNotification')),
    OrderType: text(valueByKey(row, 'AUFART', 'AUART', 'OrderType', 'MaintenanceOrderType')),
    Description: text(valueByKey(row, 'AUFTEXT', 'KTEXT', 'TEXT', 'Description', 'OrderDescription')),
    Priority: normalizePriority(valueByKey(row, 'PRIOK', 'Priority')),
    Status: normalizeStatus(row),
    PlanningPlant: text(valueByKey(row, 'IWERK', 'PLANT', 'PlanningPlant', 'MaintenancePlanningPlant')),
    PlannerGroup: text(valueByKey(row, 'INGPR', 'PLNGRP', 'PlannerGroup')),
    WorkCenter: text(valueByKey(row, 'GEWRK', 'VAPLZ', 'MWRK_CENT', 'WorkCenter', 'MainWorkCenter')),
    FunctionalLocation: text(valueByKey(row, 'TPLNR', 'FunctionalLocation')),
    Equipment: stripWorkOrderLeadingZeros(valueByKey(row, 'EQUNR', 'EQUIPMET', 'Equipment')),
    StartDate: text(valueByKey(row, 'GSTRP', 'StartDate', 'BasicStartDate')),
    EndDate: text(valueByKey(row, 'GLTRP', 'EndDate', 'BasicEndDate')),
    CreatedDate: text(valueByKey(row, 'ERDAT', 'CreatedDate')),
    Operations: normalizeOperations(valueByKey(row, 'OPERATIONS', 'Operations')),
    Components: normalizeComponents(valueByKey(row, 'COMPONENTS', 'Components')),
    SapResponse: row,
  }))
  .filter(row => row.OrderNumber || row.Description);

export const workOrderValueAtPath = (row: Record<string, unknown>, path: string): unknown => {
  const parts = path.replace(/\[\]$/g, '').split('.').filter(Boolean);
  let current: unknown = row;
  for (const part of parts) {
    if (!current || typeof current !== 'object' || Array.isArray(current)) return undefined;
    current = valueByKey(current as Record<string, unknown>, part);
  }
  return current;
};

const responsePaths = (row: Record<string, unknown>): string[] => {
  const paths: string[] = [];
  const visit = (value: unknown, prefix: string) => {
    if (Array.isArray(value)) {
      if (prefix) paths.push(`${prefix}[]`);
    } else if (value && typeof value === 'object') {
      const entries = Object.entries(value as Record<string, unknown>);
      if (!entries.length && prefix) paths.push(prefix);
      entries.forEach(([key, child]) => visit(child, prefix ? `${prefix}.${key}` : key));
    } else if (prefix) {
      paths.push(prefix);
    }
  };
  visit(row, '');
  return paths;
};

const fieldLabel = (path: string): string => (path.replace(/\[\]$/g, '').split('.').pop() || path)
  .replace(/_/g, ' ')
  .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
  .replace(/\b\w/g, character => character.toUpperCase());

const HIDDEN_LIST_LABELS = new Set(['material number', 'order quantity']);

// Display-only: these columns lead the Work Order Actions table in this order.
const LEADING_COLUMNS: Array<{ keys: string[]; labels: RegExp }> = [
  { keys: ['AUART'], labels: /^order type$/ },
  { keys: ['AUFNR'], labels: /^order (number|no\.?)$/ },
  { keys: ['KTEXT'], labels: /^order description|short text/ },
  { keys: ['STTXT', 'SYS_STATUS', 'SYSTEM_STATUS', 'SYSST'], labels: /^system status$/ },
  { keys: ['ERDAT'], labels: /creat(ed|ion) date/ },
  { keys: ['EQUNR'], labels: /^equipment( number| no\.?)?$/ },
  { keys: ['TPLNR'], labels: /^(functional )?location( number| no\.?)?$/ },
];
const leadingRank = (field: SapFieldMapping): number => {
  const lastKey = (String(field.sapParameter).replace(/\[\]$/g, '').split('.').pop() || '').toUpperCase();
  const label = String(field.uiFieldName || '').trim().toLowerCase();
  const index = LEADING_COLUMNS.findIndex(c => c.keys.includes(lastKey) || c.labels.test(label));
  return index < 0 ? LEADING_COLUMNS.length : index;
};
const sortLeadingWorkOrderColumns = (fields: SapFieldMapping[]): SapFieldMapping[] => {
  const used = new Set<number>();
  const ranked = fields.map((field, i) => {
    let rank = leadingRank(field);
    if (rank < LEADING_COLUMNS.length) { if (used.has(rank)) rank = LEADING_COLUMNS.length; else used.add(rank); }
    return { field, rank, i };
  });
  return ranked.sort((a, b) => a.rank - b.rank || a.i - b.i).map(r => r.field);
};

export const buildWorkOrderDisplayFields = (
  rows: SapWorkOrder[],
  configuredFields: SapFieldMapping[] = [],
): SapFieldMapping[] => {
  const fields: SapFieldMapping[] = [];
  const seen = new Set<string>();
  const add = (field: SapFieldMapping) => {
    const path = String(field.sapParameter || '').trim();
    const key = path.replace(/\[\]$/g, '').toLowerCase();
    if (!path || seen.has(key)) return;
    const lastKey = (path.replace(/\[\]$/g, '').split('.').pop() || '').toUpperCase();
    let label = field.uiFieldName || fieldLabel(path);
    if (lastKey === 'MATNR' || lastKey === 'CO_MENGE' || HIDDEN_LIST_LABELS.has(label.trim().toLowerCase())) { seen.add(key); return; }
    if (lastKey === 'QMNUM' && label.trim().toUpperCase() === 'QMNUM') label = 'Notification No.';
    seen.add(key);
    fields.push({ ...field, sapParameter: path, uiFieldName: label });
  };
  configuredFields.forEach(add);
  rows.forEach(row => responsePaths(row.SapResponse || {}).forEach(path => add({ sapParameter: path, uiFieldName: fieldLabel(path) })));
  return sortLeadingWorkOrderColumns(fields);
};

export const formatWorkOrderDisplayValue = (value: unknown): string => {
  if (value === undefined || value === null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') {
    try { return JSON.stringify(value); } catch { return String(value); }
  }
  return String(value);
};

export const getWorkOrderDisplayConfig = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return findActiveConfig('/dam/orderlist/orderlist', 'GET')
    || findActiveConfig('Get Work Orders', 'GET')
    || findActiveConfig('Display Work Orders', 'GET');
};

export const fetchWorkOrderDisplayData = async (): Promise<WorkOrderDisplayData> => {
  const config = await getWorkOrderDisplayConfig();
  if (!config) throw new Error('No active Get Work Orders API configured in API Settings');
  const result = await callSapViaProxy({ ...config, method: 'GET' });
  if (result.status < 200 || result.status >= 300) {
    let message = result.body || `Get Work Orders failed — ${result.status}`;
    try {
      const parsed = JSON.parse(message);
      if (parsed && typeof parsed === 'object' && 'error' in parsed) {
        message = String((parsed as { error?: unknown }).error || message);
      }
    } catch {
      // Preserve the proxy/SAP response text.
    }
    throw new Error(message);
  }
  return {
    rows: normalizeWorkOrderRows(result.body),
    fields: Array.isArray(config.fields) ? config.fields : [],
  };
};

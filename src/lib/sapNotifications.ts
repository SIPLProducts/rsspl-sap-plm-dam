// Live SAP Notifications (display) — mirrors src/lib/sapEquipment.ts.
// Host, credentials, proxy URL and secret are inherited from the active
// SAP System + Middleware Configuration via resolveConfig() (no hardcoding).

import type { Notification } from '@/types/sap';
import type { SapReadDiagnostic } from '@/lib/sapReadDiagnostics';
import {
  callSapViaProxy,
  fetchSapConfigs,
  fetchSapSystems,
  fetchMiddlewareSettings,
  findActiveConfig,
  getActiveConfigs,
  resolveConfig,
  type SapApiConfig,
  type SapFieldMapping,
} from '@/lib/sapConfig';

export type SapNotification = Notification & {
  OrderNumber?: string;
  PlanningPlant?: string;
  MaintenancePlant?: string;
  Downtime?: number;
  CreatedBy?: string;
  ReportedTime?: string;
  MalfunctionStartDate?: string;
  MalfunctionStartTime?: string;
  MalfunctionEndDate?: string;
  MalfunctionEndTime?: string;
  RequiredStartTime?: string;
  RequiredEndTime?: string;
  Causes?: Record<string, unknown>[];
  Tasks?: Record<string, unknown>[];
  Activities?: Record<string, unknown>[];
  LongText?: string;
  Effect?: string;
  UserResponsible?: string;
  MalfunctionFunctionalLocation?: string;
  MalfunctionEquipment?: string;
  /** Complete response row retained for configuration-driven display. */
  SapResponse?: Record<string, unknown>;
  /** Original rows for immediate Edit hydration; not table columns or request fields. */
  SapEditResponses?: Record<string, unknown>[];
};

export type NotificationDisplayData = {
  rows: SapNotification[];
  fields: SapFieldMapping[];
};

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const text = (...values: unknown[]): string => {
  for (const value of values) {
    const normalized = String(value ?? '').trim();
    if (normalized) return normalized;
  }
  return '';
};

const valueByKey = (record: Record<string, unknown>, ...keys: string[]): unknown => {
  const entries = Object.entries(record);
  for (const key of keys) {
    const match = entries.find(([candidate]) => candidate.toLowerCase() === key.toLowerCase());
    if (match && match[1] !== undefined && match[1] !== null) return match[1];
  }
  return undefined;
};

const arrayByKey = (record: Record<string, unknown>, ...keys: string[]): unknown[] => {
  const value = valueByKey(record, ...keys);
  return Array.isArray(value) ? value : [];
};

const mergeResponseRecords = (
  current: Record<string, unknown>,
  incoming: Record<string, unknown>,
): Record<string, unknown> => {
  const merged = { ...current };
  Object.entries(incoming).forEach(([key, value]) => {
    const matchingKey = Object.keys(merged).find(candidate => candidate.toLowerCase() === key.toLowerCase()) || key;
    const previous = merged[matchingKey];
    if (Array.isArray(previous) && Array.isArray(value)) {
      merged[matchingKey] = [...previous, ...value];
    } else if (previous && value && typeof previous === 'object' && typeof value === 'object' && !Array.isArray(value)) {
      merged[matchingKey] = mergeResponseRecords(asRecord(previous), asRecord(value));
    } else if (previous === undefined || previous === null || previous === '') {
      merged[matchingKey] = value;
    }
  });
  return merged;
};

/** SAP field names and the readable names the Get Notifications reply may use instead. */
export const NOTIFICATION_FIELD_ALIASES: string[][] = [
  ['QMNUM', 'notificationNumber'],
  ['TXT04', 'notificationStatus'],
  ['QMART', 'notificationType'],
  ['QMTXT', 'shortText'],
  ['TPLNR', 'functionalLocation'],
  ['EQUNR', 'equipmentNumber'],
  ['SWERK', 'maintenancePlant'],
  ['IWERK', 'planningPlant', 'maintenancePlanningPlant'],
  ['QMDAT', 'dateOfNotification'],
  ['ERNAM', 'createdBy', 'CREATED_BY'],
  ['PRIOK', 'priority'],
  ['INGRP', 'plannerGroup'],
  ['GEWRK', 'workCenter'],
  ['QMNAM', 'reportedBy'],
];

const aliasGroup = (key: string): string[] | undefined =>
  NOTIFICATION_FIELD_ALIASES.find(group => group.some(alias => alias.toLowerCase() === key.toLowerCase()));

const aliasKey = (path: string): string => {
  const clean = path.replace(/\[\]$/g, '').toLowerCase();
  const parts = clean.split('.');
  const leaf = parts[parts.length - 1];
  const group = aliasGroup(leaf);
  const prefix = parts.slice(0, -1).filter(part => part !== 'notification').join('.');
  return group ? `${prefix}#${group[0].toLowerCase()}` : clean;
};

const resolvePath = (row: Record<string, unknown>, parts: string[]): unknown => {
  let current: unknown = row;
  for (const part of parts) {
    if (!current || typeof current !== 'object' || Array.isArray(current)) return undefined;
    current = valueByKey(current as Record<string, unknown>, part);
  }
  return current;
};

/** Resolve a configured dot path against a response row without depending on key casing. */
export const notificationValueAtPath = (row: Record<string, unknown>, path: string): unknown => {
  const parts = path.replace(/\[\]$/g, '').split('.').filter(Boolean);
  const direct = resolvePath(row, parts);
  if (direct !== undefined || !parts.length) return direct;
  const group = aliasGroup(parts[parts.length - 1]);
  if (!group) return direct;
  const parentPaths = [parts.slice(0, -1), parts.slice(0, -1).filter(part => part.toLowerCase() !== 'notification'), ['notification'], []];
  for (const parent of parentPaths) {
    const holder = asRecord(resolvePath(row, parent));
    const found = valueByKey(holder, ...group);
    if (found !== undefined) return typeof found === 'string' ? found.trim() : found;
  }
  return undefined;
};

/** Enumerate every response field, keeping arrays as one table column. */
export const notificationResponsePaths = (row: Record<string, unknown>): string[] => {
  const paths: string[] = [];
  const visit = (value: unknown, prefix: string) => {
    if (Array.isArray(value)) {
      if (prefix) paths.push(`${prefix}[]`);
      return;
    }
    if (value && typeof value === 'object') {
      const entries = Object.entries(value as Record<string, unknown>);
      if (!entries.length && prefix) paths.push(prefix);
      entries.forEach(([key, child]) => visit(child, prefix ? `${prefix}.${key}` : key));
      return;
    }
    if (prefix) paths.push(prefix);
  };
  visit(row, '');
  return paths;
};

export const notificationFieldLabel = (path: string): string => {
  const leaf = path.replace(/\[\]$/g, '').split('.').pop() || path;
  return leaf
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, character => character.toUpperCase());
};

export const buildNotificationDisplayFields = (
  rows: SapNotification[],
  configuredFields: SapFieldMapping[] = [],
): SapFieldMapping[] => {
  const fields: SapFieldMapping[] = [];
  const seen = new Set<string>();
  const add = (field: SapFieldMapping) => {
    const path = String(field.sapParameter || '').trim();
    const key = aliasKey(path);
    if (!path || seen.has(key)) return;
    seen.add(key);
    fields.push({ ...field, sapParameter: path, uiFieldName: field.uiFieldName || notificationFieldLabel(path) });
  };

  const livePaths = rows.flatMap(row => notificationResponsePaths(row.SapResponse || {}));
  if (!livePaths.length) {
    configuredFields.forEach(add);
    return fields;
  }
  // Only fields SAP actually returned; configured entries supply labels only.
  const configuredByKey = new Map<string, SapFieldMapping>();
  configuredFields.forEach(field => {
    const key = aliasKey(String(field.sapParameter || '').trim());
    if (key && !configuredByKey.has(key)) configuredByKey.set(key, field);
  });
  livePaths.forEach(path => {
    const configured = configuredByKey.get(aliasKey(path));
    add({ ...(configured || {}), sapParameter: path, uiFieldName: configured?.uiFieldName || notificationFieldLabel(path) } as SapFieldMapping);
  });
  return fields;
};

/** Render an array-of-objects response column as a readable, fully dynamic summary. */
export const formatNotificationArrayValue = (value: unknown[]): string => {
  const rows = value.map((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return text(entry);
    const parts = Object.entries(entry as Record<string, unknown>)
      .map(([key, child]) => {
        const childText = text(child);
        return childText ? `${notificationFieldLabel(key)}: ${childText}` : '';
      })
      .filter(Boolean);
    return parts.join(', ');
  }).filter(Boolean);
  return rows.join('\n');
};

export const formatNotificationDisplayValue = (value: unknown): string => {
  if (value === undefined || value === null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return formatNotificationArrayValue(value) || '—';
  if (typeof value === 'object') {
    try { return JSON.stringify(value); } catch { return String(value); }
  }
  return String(value);
};

/** SAP sends empty dates as 0000-00-00 / 00000000 — treat them as blank. */
export const cleanDate = (value: string): string => {
  if (!value) return '';
  const compact = value.replace(/[-/]/g, '');
  if (/^0+$/.test(compact)) return '';
  if (/^\d{8}$/.test(compact)) return `${compact.slice(0, 4)}-${compact.slice(4, 6)}-${compact.slice(6, 8)}`;
  return value;
};

/** SAP sends empty times as 00:00:00 / 000000. */
export const cleanTime = (value: string): string => {
  if (!value) return '';
  const compact = value.replace(/:/g, '');
  if (/^0+$/.test(compact)) return '';
  if (/^\d{6}$/.test(compact)) return `${compact.slice(0, 2)}:${compact.slice(2, 4)}:${compact.slice(4, 6)}`;
  return value;
};

/** Numeric SAP keys sometimes arrive zero-padded (e.g. 000200001522, 00000000). */
export const stripLeadingZeros = (value: unknown): string => {
  const s = String(value ?? '').trim();
  if (!s) return '';
  const noZeros = s.replace(/^0+/, '');
  return noZeros;
};

const NOTIF_STATUSES = ['OSNO', 'ORNO', 'NOPR', 'NOCO', 'NOPO'] as const;
type NotifStatus = typeof NOTIF_STATUSES[number];

const mapStatus = (row: Record<string, unknown>): NotifStatus => {
  const raw = text(valueByKey(row, 'notificationStatus', 'TXT04', 'STATUS')).toUpperCase();
  // SAP may return comma-separated statuses (e.g. "OSNO, OSTS") — use the first known token.
  const token = raw.split(/[,\s]+/).find(part => (NOTIF_STATUSES as readonly string[]).includes(part));
  if (token) return token as NotifStatus;
  // An assigned order means the notification is order-assigned.
  if (stripLeadingZeros(row.AUFNR)) return 'ORNO';
  return 'OSNO';
};

const extractRows = (body: string): unknown[] => {
  let parsed: unknown;
  try { parsed = JSON.parse(body); } catch { return []; }
  if (Array.isArray(parsed)) return parsed;

  const root = asRecord(parsed);
  const d = asRecord(root.d);
  if (Array.isArray(d.results)) return d.results;
  if (Array.isArray(root.value)) return root.value;
  if (Array.isArray(root.results)) return root.results;
  if (Array.isArray(root.data)) return root.data;
  if (Array.isArray(root.ITEMS)) return root.ITEMS;
  return Object.keys(root).length ? [root] : [];
};

export const normalizeNotificationRows = (body: string): SapNotification[] => {
  const rows = extractRows(body).map((raw) => {
    const wrapper = asRecord(raw);
    const nested = asRecord(valueByKey(wrapper, 'notification'));
    const s = Object.keys(nested).length ? nested : wrapper;
    const nestedItems = arrayByKey(s, 'items');
    const flatHasItem = text(
      valueByKey(s, 'QLFDPOS'), valueByKey(s, 'FETXT'), valueByKey(s, 'OTGRP'),
      valueByKey(s, 'OTEIL'), valueByKey(s, 'FEGRP'), valueByKey(s, 'FECOD'),
    ) !== '';
    const priority = text(valueByKey(s, 'PRIOK', 'Priority', 'priority'));
    const workCenter = stripLeadingZeros(text(valueByKey(s, 'GEWRK', 'ARBPL', 'WorkCenter')));
    const normalizedItems = nestedItems.map((item, index) => {
      const itemRow = asRecord(item);
      return {
        ItemNumber: String(text(valueByKey(itemRow, 'QLFDPOS', 'ITEM_SORT_NO')) || index + 1).padStart(4, '0'),
        ItemText: text(valueByKey(itemRow, 'FETXT')),
        DamageCode: text(valueByKey(itemRow, 'FECOD')),
        CauseCode: text(valueByKey(itemRow, 'FEGRP')),
        PartNumber: text(valueByKey(itemRow, 'OTEIL')),
        OTGRP: text(valueByKey(itemRow, 'OTGRP')),
        OTEIL: text(valueByKey(itemRow, 'OTEIL')),
        FEGRP: text(valueByKey(itemRow, 'FEGRP')),
        FECOD: text(valueByKey(itemRow, 'FECOD')),
      };
    });

    if (!normalizedItems.length && flatHasItem) {
      normalizedItems.push({
        ItemNumber: String(text(valueByKey(s, 'QLFDPOS')) || '1').padStart(4, '0'),
        ItemText: text(valueByKey(s, 'FETXT')),
        DamageCode: text(valueByKey(s, 'FECOD')),
        CauseCode: text(valueByKey(s, 'FEGRP')),
        PartNumber: text(valueByKey(s, 'OTEIL')),
        OTGRP: text(valueByKey(s, 'OTGRP')),
        OTEIL: text(valueByKey(s, 'OTEIL')),
        FEGRP: text(valueByKey(s, 'FEGRP')),
        FECOD: text(valueByKey(s, 'FECOD')),
      });
    }

    return {
      NotificationNumber: stripLeadingZeros(text(valueByKey(wrapper, 'notificationNumber', 'QMNUM'), valueByKey(s, 'QMNUM', 'NotificationNumber'))),
      NotificationType: text(valueByKey(s, 'QMART', 'NotificationType', 'notificationType')),
      Description: text(valueByKey(s, 'QMTXT', 'Description', 'shortText')),
      Priority: (['1', '2', '3', '4'].includes(priority) ? priority : '4') as '1' | '2' | '3' | '4',
      Status: mapStatus({ ...s, ...wrapper }),
      FunctionalLocation: text(valueByKey(s, 'TPLNR', 'FunctionalLocation', 'functionalLocation')),
      Equipment: text(valueByKey(s, 'EQUNR', 'Equipment', 'equipmentNumber')),
      Plant: text(valueByKey(s, 'IWERK', 'SWERK', 'Plant', 'maintenancePlant')),
      WorkCenter: workCenter,
      PlannerGroup: text(valueByKey(s, 'INGRP', 'PlannerGroup')),
      PlanningPlant: text(valueByKey(s, 'IWERK')),
      MaintenancePlant: text(valueByKey(s, 'SWERK', 'maintenancePlant')),
      ReportedBy: text(valueByKey(s, 'QMNAM', 'ReportedBy')),
      ReportedDate: cleanDate(text(valueByKey(s, 'QMDAT', 'ReportedDate', 'dateOfNotification'))),
      ReportedTime: cleanTime(text(valueByKey(s, 'MZEIT'))),
      RequiredStartDate: cleanDate(text(valueByKey(s, 'STRMN', 'RequiredStartDate'))),
      RequiredEndDate: cleanDate(text(valueByKey(s, 'LTRMN', 'RequiredEndDate'))),
      RequiredStartTime: cleanTime(text(valueByKey(s, 'DESSTTIME', 'STRUR'))),
      RequiredEndTime: cleanTime(text(valueByKey(s, 'DESENDTM', 'LTRUR'))),
      MalfunctionStartDate: cleanDate(text(valueByKey(s, 'AUSVN'))),
      MalfunctionStartTime: cleanTime(text(valueByKey(s, 'STRMLFNTIME', 'AUZTV'))),
      MalfunctionEndDate: cleanDate(text(valueByKey(s, 'ENDMLFNDATE', 'AUSBS'))),
      MalfunctionEndTime: cleanTime(text(valueByKey(s, 'ENDMLFNTIME', 'AUZTB'))),
      BreakdownIndicator: ['X', '1', 'TRUE'].includes(text(valueByKey(s, 'MSAUS')).toUpperCase()),
      Downtime: Number(valueByKey(s, 'DOWNTIME', 'AUSZT') || 0),
      CreatedBy: text(valueByKey(s, 'CREATED_BY', 'createdBy', 'ERNAM')),
      Notes: text(valueByKey(s, 'TXT30', 'MESSAGE')),
      Items: normalizedItems,
      Causes: arrayByKey(s, 'cause').map(asRecord),
      Tasks: arrayByKey(s, 'task').map(asRecord),
      Activities: arrayByKey(s, 'activity').map(asRecord),
      OrderNumber: stripLeadingZeros(text(valueByKey(s, 'AUFNR', 'OrderNumber'))),
      OrderType: text(valueByKey(s, 'AUART', 'OrderType', 'ORDER_TYPE')),
      LongText: text(valueByKey(s, 'longText', 'LONG_TEXT')),
      Effect: text(valueByKey(s, 'effect', 'EFFECT')),
      UserResponsible: text(valueByKey(s, 'userResponsible', 'USER_RESPONSIBLE')),
      MalfunctionFunctionalLocation: text(valueByKey(s, 'malfunctionTplnr', 'MALFUNCTION_TPLNR')),
      MalfunctionEquipment: stripLeadingZeros(text(valueByKey(s, 'malfunctionEquipment', 'MALFUNCTION_EQUIPMENT'))),
      SapResponse: wrapper,
      SapEditResponses: [wrapper],
    } as SapNotification;
  }).filter(n => n.NotificationNumber || n.Description);

  // De-duplicate by notification number (SAP returns one row per item).
  const byNumber = new Map<string, SapNotification>();
  rows.forEach((n) => {
    const key = n.NotificationNumber || `${n.Description}-${n.Equipment}-${n.ReportedDate}`;
    const existing = byNumber.get(key);
    if (!existing) {
      byNumber.set(key, n);
      return;
    }
    existing.Items = [...(existing.Items || []), ...(n.Items || [])];
    existing.Causes = [...(existing.Causes || []), ...(n.Causes || [])];
    existing.Tasks = [...(existing.Tasks || []), ...(n.Tasks || [])];
    existing.Activities = [...(existing.Activities || []), ...(n.Activities || [])];
    existing.SapResponse = mergeResponseRecords(existing.SapResponse || {}, n.SapResponse || {});
    existing.SapEditResponses = [...(existing.SapEditResponses || []), ...(n.SapEditResponses || [])];
  });

  return [...byNumber.values()].sort(
    (a, b) => Number(b.NotificationNumber || 0) - Number(a.NotificationNumber || 0),
  );
};

/** Exact list names take precedence over generic Notification/detail matches. */
export const selectNotificationDisplayConfig = (configs: SapApiConfig[]): SapApiConfig | undefined => {
  const active = configs.filter(config => config.status === 'Active' && config.method.toUpperCase() === 'GET');
  for (const name of ['Get Notifications', 'Display Notification', 'Get Notification']) {
    const exact = active.find(config => config.name.trim().toLowerCase() === name.toLowerCase());
    if (exact) return exact;
  }
  return undefined;
};

/** Shared by API Settings and Display: same headers, body, timeout and envelope handling. */
export const callNotificationDisplay = async (config: SapApiConfig, body?: unknown, onDiagnostic?: (diagnostic: SapReadDiagnostic) => void) => {
  let requestBody = body;
  if (requestBody === undefined && config.bodyTemplate?.trim()) {
    try { requestBody = JSON.parse(config.bodyTemplate); }
    catch { throw new Error('Get Notifications request body is not valid JSON. Correct the saved body template in API Settings.'); }
  }
  return callSapViaProxy({ ...config, method: 'GET' }, requestBody, { fetchCsrfOnRead: false, onReadDiagnostic: onDiagnostic });
};

/** Compare test edits privately; never place credentials or body values in diagnostics. */
export const notificationReadSettingsDiffer = (saved: SapApiConfig | undefined, edited: SapApiConfig, testBody: string): boolean => {
  if (!saved) return true;
  const left = resolveConfig(saved);
  const right = resolveConfig(edited);
  const keys: (keyof SapApiConfig)[] = ['baseUrl', 'endpointPath', 'method', 'authType', 'username', 'password', 'connectionModeUrl', 'connectionModePassword', 'timeout', 'bodyTemplate', 'system'];
  if (keys.some(key => (left[key] || '') !== (right[key] || ''))) return true;
  if (!testBody.trim()) return false;
  try { return JSON.stringify(JSON.parse(testBody)) !== JSON.stringify(JSON.parse(saved.bodyTemplate || 'null')); }
  catch { return true; }
};

export const getNotificationConfig = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const exact = selectNotificationDisplayConfig(getActiveConfigs('GET'));
  return exact ? resolveConfig(exact) : findActiveConfig('Display Notification', 'GET')
    || findActiveConfig('Get Notifications', 'GET')
    || findActiveConfig('Get Notification', 'GET')
    || findActiveConfig('notification', 'GET');
};

export const fetchNotificationsFromSap = async (): Promise<SapNotification[]> => {
  const result = await fetchNotificationDisplayData();
  return result.rows;
};

export const fetchNotificationDisplayData = async (onDiagnostic?: (diagnostic: SapReadDiagnostic) => void): Promise<NotificationDisplayData> => {
  const config = await getNotificationConfig();
  if (!config) throw new Error('No active Get Notifications API configured in API Settings');

  const result = await callNotificationDisplay(config, undefined, onDiagnostic);
  if (result.status < 200 || result.status >= 300) {
    let message = result.body || `Get Notifications failed — ${result.status}`;
    try {
      const parsed = JSON.parse(message);
      if (parsed && typeof parsed === 'object' && 'error' in parsed) {
        message = String((parsed as { error?: unknown }).error || message);
      }
    } catch {
      // keep original middleware/SAP response text
    }
    throw new Error(message);
  }

  return {
    rows: normalizeNotificationRows(result.body),
    fields: Array.isArray(config.fields) ? config.fields : [],
  };
};

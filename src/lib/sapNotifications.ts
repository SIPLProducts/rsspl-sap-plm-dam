// Live SAP Notifications (display) — mirrors src/lib/sapEquipment.ts.
// Host, credentials, proxy URL and secret are inherited from the active
// SAP System + Middleware Configuration via resolveConfig() (no hardcoding).

import type { Notification } from '@/types/sap';
import {
  callSapViaProxy,
  fetchSapConfigs,
  fetchSapSystems,
  fetchMiddlewareSettings,
  findActiveConfig,
  type SapApiConfig,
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

const NOTIF_STATUSES = ['OSNO', 'ORNO', 'NOPR', 'NOCO'] as const;
type NotifStatus = typeof NOTIF_STATUSES[number];

const mapStatus = (row: Record<string, unknown>): NotifStatus => {
  const raw = text(valueByKey(row, 'notificationStatus', 'TXT04', 'STATUS')).toUpperCase();
  if ((NOTIF_STATUSES as readonly string[]).includes(raw)) return raw as NotifStatus;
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
    const priority = text(valueByKey(s, 'PRIOK', 'Priority'));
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
      NotificationType: text(valueByKey(s, 'QMART', 'NotificationType')),
      Description: text(valueByKey(s, 'QMTXT', 'Description')),
      Priority: (['1', '2', '3', '4'].includes(priority) ? priority : '4') as '1' | '2' | '3' | '4',
      Status: mapStatus({ ...s, ...wrapper }),
      FunctionalLocation: text(valueByKey(s, 'TPLNR', 'FunctionalLocation')),
      Equipment: text(valueByKey(s, 'EQUNR', 'Equipment')),
      Plant: text(valueByKey(s, 'IWERK', 'SWERK', 'Plant')),
      WorkCenter: workCenter,
      PlannerGroup: text(valueByKey(s, 'INGRP', 'PlannerGroup')),
      PlanningPlant: text(valueByKey(s, 'IWERK')),
      MaintenancePlant: text(valueByKey(s, 'SWERK')),
      ReportedBy: text(valueByKey(s, 'QMNAM', 'ReportedBy')),
      ReportedDate: cleanDate(text(valueByKey(s, 'QMDAT', 'ReportedDate'))),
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
  });

  return [...byNumber.values()].sort(
    (a, b) => Number(b.NotificationNumber || 0) - Number(a.NotificationNumber || 0),
  );
};

export const getNotificationConfig = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return findActiveConfig('Display Notification', 'GET')
    || findActiveConfig('Get Notifications', 'GET')
    || findActiveConfig('Get Notification', 'GET')
    || findActiveConfig('notification', 'GET');
};

export const fetchNotificationsFromSap = async (): Promise<SapNotification[]> => {
  const config = await getNotificationConfig();
  if (!config) throw new Error('No active Get Notifications API configured in API Settings');

  const result = await callSapViaProxy({ ...config, method: 'GET' });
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

  return normalizeNotificationRows(result.body);
};

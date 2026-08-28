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

export type SapNotification = Notification & { OrderNumber?: string };

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const text = (...values: unknown[]): string => {
  for (const value of values) {
    const normalized = String(value ?? '').trim();
    if (normalized) return normalized;
  }
  return '';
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
  const raw = text(row.TXT04, row.STATUS, row.Status).toUpperCase();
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
    const s = asRecord(raw);
    const hasItem = text(s.QLFDPOS, s.FETXT, s.OTGRP, s.OTEIL, s.FEGRP, s.FECOD) !== '';
    const priority = text(s.PRIOK, s.Priority);
    const workCenter = stripLeadingZeros(text(s.GEWRK, s.ARBPL, s.WorkCenter));

    return {
      NotificationNumber: stripLeadingZeros(text(s.QMNUM, s.NotificationNumber)),
      NotificationType: text(s.QMART, s.NotificationType),
      Description: text(s.QMTXT, s.Description),
      Priority: (['1', '2', '3', '4'].includes(priority) ? priority : '4') as '1' | '2' | '3' | '4',
      Status: mapStatus(s),
      FunctionalLocation: text(s.TPLNR, s.FunctionalLocation),
      Equipment: text(s.EQUNR, s.Equipment),
      Plant: text(s.IWERK, s.SWERK, s.Plant),
      WorkCenter: workCenter,
      PlannerGroup: text(s.INGRP, s.PlannerGroup),
      ReportedBy: text(s.QMNAM, s.ReportedBy),
      ReportedDate: cleanDate(text(s.QMDAT, s.ReportedDate)),
      ReportedTime: cleanTime(text(s.MZEIT)),
      RequiredStartDate: cleanDate(text(s.STRMN, s.RequiredStartDate)),
      RequiredEndDate: cleanDate(text(s.LTRMN, s.RequiredEndDate)),
      MalfunctionStartDate: cleanDate(text(s.AUSVN)),
      MalfunctionStartTime: cleanTime(text(s.AUZTV)),
      BreakdownIndicator: text(s.MSAUS).toUpperCase() === 'X',
      Notes: text(s.TXT30),
      Items: hasItem ? [{
        ItemNumber: String(text(s.QLFDPOS) || '1').padStart(4, '0'),
        ItemText: text(s.FETXT),
        DamageCode: text(s.FECOD),
        CauseCode: text(s.FEGRP),
        PartNumber: text(s.OTEIL),
        OTGRP: text(s.OTGRP),
        OTEIL: text(s.OTEIL),
        FEGRP: text(s.FEGRP),
        FECOD: text(s.FECOD),
      }] : [],
      OrderNumber: stripLeadingZeros(text(s.AUFNR, s.OrderNumber)),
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

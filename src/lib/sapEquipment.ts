// Live SAP Equipment (display) — mirrors src/lib/sapFunctionalLocations.ts.
// Host, credentials, proxy URL and secret are inherited from the active
// SAP System + Middleware Configuration via resolveConfig() (no hardcoding).

import type { Equipment, EquipmentStatus } from '@/types/sap';
import {
  callSapViaProxy,
  fetchSapConfigs,
  fetchSapSystems,
  fetchMiddlewareSettings,
  findActiveConfig,
  type SapApiConfig,
} from '@/lib/sapConfig';

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const text = (...values: unknown[]) => {
  for (const value of values) {
    const normalized = String(value ?? '').trim();
    if (normalized) return normalized;
  }
  return '';
};

/** SAP sends empty dates as 0000-00-00 / 00000000 — treat them as blank. */
const cleanDate = (value: string): string => {
  if (!value) return '';
  const compact = value.replace(/[-/]/g, '');
  if (/^0+$/.test(compact)) return '';
  if (/^\d{8}$/.test(compact)) {
    return `${compact.slice(0, 4)}-${compact.slice(4, 6)}-${compact.slice(6, 8)}`;
  }
  return value;
};

/** Map SAP system status text (STTXT, e.g. "AVLB", "INAC", "DLFL"). */
const mapStatus = (raw: string): EquipmentStatus => {
  const value = raw.toUpperCase();
  if (!value) return 'ACTIVE';
  if (value.includes('DECOM') || value.includes('DLFL') || value.includes('DEL')) return 'DECOMMISSIONED';
  if (value.includes('INAC') || value.includes('NOTA') || value.includes('LOCK')) return 'INACTIVE';
  return 'ACTIVE';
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

export const normalizeEquipmentRows = (body: string): Equipment[] => {
  return extractRows(body).map((row) => {
    const s = asRecord(row);
    const constructionYear = text(s.BAUJJ);
    const constructionMonth = text(s.BAUMM);
    return {
      EquipmentNumber: text(s.EquipmentNumber, s.EQUNR, s.Equipment),
      Description: text(s.Description, s.KTX01, s.EQKTX, s.ShortText),
      ObjectType: text(s.ObjectType, s.EQART) || 'GENERAL',
      Category: text(s.Category, s.EQTYP) || 'M',
      Manufacturer: text(s.Manufacturer, s.HERST),
      MaintenancePlant: text(s.MaintenancePlant, s.SWERK, s.IWERK),
      PlanningPlant: text(s.PlanningPlant, s.IWERK),
      FunctionalLocation: text(s.FunctionalLocation, s.TPLNR),
      WorkCenter: text(s.WorkCenter, s.LGWID, s.ARBPL),
      CostCenter: text(s.CostCenter, s.KOSTL),
      StorageLocation: text(s.StorageLocation, s.STORT),
      // "Warranty Start" column also doubles as the acquisition/valid-from date
      // when SAP has no warranty dates maintained.
      ManufacturingDate:
        cleanDate(text(s.WARRANTY_START, s.WarrantyStartDate, s.GWLDT))
        || cleanDate(text(s.ANSDT, s.DATAB))
        || (constructionYear ? `${constructionYear}${constructionMonth ? `-${constructionMonth}` : ''}` : ''),
      WarrantyEndDate: cleanDate(text(s.WARRANTY_END, s.WarrantyEndDate, s.GWLEN)) || '2099-12-31',
      Status: mapStatus(text(s.STTXT, s.Status, s.STATUS)),
    } satisfies Equipment;
  }).filter(e => e.EquipmentNumber);
};

export const getEquipmentConfig = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return findActiveConfig('Display Equipment', 'GET')
    || findActiveConfig('Get Equipment', 'GET');
};

export const fetchEquipmentFromSap = async (): Promise<Equipment[]> => {
  const config = await getEquipmentConfig();
  if (!config) throw new Error('No active Get Equipment API configured in API Settings');

  const result = await callSapViaProxy({ ...config, method: 'GET' });
  if (result.status < 200 || result.status >= 300) {
    let message = result.body || `Get Equipment failed — ${result.status}`;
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

  return normalizeEquipmentRows(result.body);
};

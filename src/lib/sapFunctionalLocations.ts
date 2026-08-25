import type { FunctionalLocation } from '@/types/sap';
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

const extractRows = (body: string): unknown[] => {
  const parsed = JSON.parse(body);
  if (Array.isArray(parsed)) return parsed;

  const root = asRecord(parsed);
  const d = asRecord(root.d);
  if (Array.isArray(d.results)) return d.results;
  if (Array.isArray(root.value)) return root.value;
  if (Array.isArray(root.results)) return root.results;
  return [];
};

export const normalizeFunctionalLocationRows = (body: string): FunctionalLocation[] => {
  return extractRows(body).map((row) => {
    const source = asRecord(row);
    return {
      LocationId: text(source.FunctionalLocation, source.FuncLoc, source.FUNCLOC, source.TPLNR, source.LocationId),
      Description: text(source.FunctionalLocationName, source.Description, source.KTX01, source.PLTXT, source.Txtmi),
      ObjectType: text(source.TechnicalObjectType, source.ObjectType, source.EQART),
      Category: text(source.FunctionalLocationCategory, source.Category, source.FLTYP, source.TPLKZ),
      StartFrom: text(source.ValidFromDate, source.StartFrom, source.START_FROM, source.DATAB),
      CostCenter: text(source.CostCenter, source.KOSTL),
      MaintenancePlant: text(source.MaintenancePlant, source.SWERK, source.IWERK),
      PlanningPlant: text(source.MaintenancePlanningPlant, source.PlanningPlant, source.IWERK),
      StorageLocation: text(source.StorageLocation, source.STORT),
      PlantSection: text(source.PlantSection, source.BEBER),
      LocationAddressId: text(source.LocationAddressId, source.LGWID),
      CompanyCode: text(source.CompanyCode, source.BUKRS),
      StructureIndicator: text(source.StructureIndicator, source.TPLKZ),
      ParentLocation: text(source.SuperiorFunctionalLocation, source.ParentFunctionalLocation, source.ParentLocation, source.TPLMA),
      Notes: text(source.Notes),
      Latitude: text(source.Latitude),
      Longitude: text(source.Longitude),
      Altitude: text(source.Altitude),
    };
  }).filter(fl => fl.LocationId || fl.Description);
};

export const getFunctionalLocationsConfig = async (): Promise<SapApiConfig | undefined> => {
  // Refresh the global SAP system + middleware settings so the endpoint
  // inherits the current host, credentials and proxy URL (no hardcoding).
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return findActiveConfig('Display Functional Locations', 'GET')
    || findActiveConfig('Get Functional Locations', 'GET')
    || findActiveConfig('func_location', 'GET')
    || findActiveConfig('functional location', 'GET')
    || findActiveConfig('FunctionalLocation', 'GET');
};

export const fetchFunctionalLocationsFromSap = async (): Promise<FunctionalLocation[]> => {
  const config = await getFunctionalLocationsConfig();
  if (!config) throw new Error('No active Get Functional Locations API configured in API Settings');

  const result = await callSapViaProxy({ ...config, method: 'GET' });
  if (result.status < 200 || result.status >= 300) {
    throw new Error(result.body || `Get Functional Locations failed — ${result.status}`);
  }

  return normalizeFunctionalLocationRows(result.body);
};

import type { FunctionalLocation } from '@/types/sap';
import {
  callSapViaProxy,
  fetchSapConfigs,
  fetchSapSystems,
  fetchMiddlewareSettings,
  findActiveConfig,
  type SapApiConfig,
  type SapFieldMapping,
} from '@/lib/sapConfig';

export const DISPLAY_FUNCTIONAL_LOCATION_SAMPLE_RESPONSE = [
  {
    TPLNR: 'SIPL-11', EQART: '', START_FROM: '0000-00-00', IWERK: '', KTX01: '', SWERK: '',
    STORT: '', BEBER: '', LGWID: '', KOSTL: '', BUKRS: '', TPLKZ: 'REEL', FLTYP: 'M', TPLMA: '',
    ACQUISVAL: 0, CURRENCY: '', CONSTYEAR: '', CONSTMONTH: '', ABCINDIC: '', SORTFIELD: '',
    PLANGROUP: '', CATPROFILE: '', READ_CRNAM: '', READ_CRDAT: '2026-09-08', POSNR: '',
    EQINSTALL: 'X', EQUIPMENT: '',
  },
  {
    TPLNR: 'FIRE-PUMP-ROOM', EQART: 'MINOR00007', START_FROM: '2023-04-01', IWERK: 'ZHD1',
    KTX01: 'Pump House - Diesel,Jockey,Electrical', SWERK: 'ZHD1', STORT: '0001', BEBER: '',
    LGWID: 'ENGG', KOSTL: '', BUKRS: '7000', TPLKZ: 'R', FLTYP: 'M', TPLMA: '', ACQUISVAL: 0,
    CURRENCY: '', CONSTYEAR: '', CONSTMONTH: '', ABCINDIC: '', SORTFIELD: '', PLANGROUP: '',
    CATPROFILE: '', READ_CRNAM: '', READ_CRDAT: '2023-05-29', POSNR: '', EQINSTALL: 'X', EQUIPMENT: '',
  },
  {
    TPLNR: 'FIRE-PUMP-ROOM-1', EQART: 'MINOR00007', START_FROM: '2023-04-01', IWERK: 'ZHD1',
    KTX01: 'Pump House - Diesel,Jockey,Electrical', SWERK: 'ZHD1', STORT: '0001', BEBER: '',
    LGWID: 'ENGG', KOSTL: '', BUKRS: '7000', TPLKZ: 'R', FLTYP: 'M', TPLMA: 'FIRE-PUMP-ROOM',
    ACQUISVAL: 0, CURRENCY: '', CONSTYEAR: '2022', CONSTMONTH: '', ABCINDIC: '1', SORTFIELD: '',
    PLANGROUP: 'MEC', CATPROFILE: '000000001', READ_CRNAM: '', READ_CRDAT: '2023-10-18', POSNR: '',
    EQINSTALL: 'X', EQUIPMENT: '',
  },
];

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const flattenNestedFields = (target: Record<string, unknown>, value: unknown, path: string) => {
  if (Array.isArray(value)) {
    if (value.length === 0) target[path] = value;
    else value.forEach((item, index) => flattenNestedFields(target, item, `${path}[${index}]`));
    return;
  }
  const record = asRecord(value);
  if (Object.keys(record).length > 0) {
    Object.entries(record).forEach(([key, nested]) => flattenNestedFields(target, nested, path ? `${path}.${key}` : key));
    return;
  }
  target[path] = value;
};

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
  return Object.keys(root).length > 0 ? [root] : [];
};

export const normalizeFunctionalLocationRows = (body: string): FunctionalLocation[] => {
  return extractRows(body).map((row) => {
    const outer = asRecord(row);
    const wrappedLocation = asRecord(outer.FUNCTIONAL_LOCATION);
    const source = Object.keys(wrappedLocation).length > 0 ? wrappedLocation : outer;
    const sapFields: Record<string, unknown> = { ...source };
    if (source === wrappedLocation) {
      Object.entries(outer).forEach(([key, value]) => {
        if (key !== 'FUNCTIONAL_LOCATION') flattenNestedFields(sapFields, value, key);
      });
    }
    return {
      LocationId: text(source.FunctionalLocation, source.FuncLoc, source.FUNCLOC, source.TPLNR, source.LocationId),
      Description: text(source.FunctionalLocationName, source.Description, source.KTX01, source.PLTXT, source.Txtmi),
      ObjectType: text(source.TechnicalObjectType, source.ObjectType, source.EQART),
      Category: text(source.FunctionalLocationCategory, source.Category, source.FLTYP, source.TPLKZ),
      StartFrom: text(source.ValidFromDate, source.StartFrom, source.START_FROM, source.DATAB),
      CostCenter: text(source.CostCenter, source.KOSTL),
      MaintenancePlant: text(source.MaintenancePlant, source.MaintenancePlanningPlant, source.IWERK),
      PlanningPlant: text(source.PlanningPlant, source.SWERK),
      StorageLocation: text(source.StorageLocation, source.STORT),
      PlantSection: text(source.PlantSection, source.BEBER),
      LocationAddressId: text(source.LocationAddressId, source.LGWID),
      CompanyCode: text(source.CompanyCode, source.BUKRS),
      StructureIndicator: text(source.StructureIndicator, source.TPLKZ),
      ParentLocation: text(source.SuperiorFunctionalLocation, source.ParentFunctionalLocation, source.ParentLocation, source.TPLMA),
      AcquisitionValue: text(source.AcquisitionValue, source.ACQUISVAL, source.ANSWT),
      Currency: text(source.Currency, source.CURRENCY, source.WAERS),
      ConstructionYear: text(source.ConstructionYear, source.CONSTYEAR, source.BAUJJ),
      ConstructionMonth: text(source.ConstructionMonth, source.CONSTMONTH, source.BAUMM),
      ABCIndicator: text(source.ABCIndicator, source.ABCINDIC, source.ABCKZ),
      SortField: text(source.SortField, source.SORTFIELD, source.EQFNR),
      PlannerGroup: text(source.PlannerGroup, source.PLANGROUP, source.INGRP),
      CatalogProfile: text(source.CatalogProfile, source.CATPROFILE, source.RBNR),
      CreatedBy: text(source.CreatedBy, source.READ_CRNAM, source.ERNAM),
      CreatedOn: text(source.CreatedOn, source.READ_CRDAT, source.ERDAT),
      PositionInSuperior: text(source.PositionInSuperior, source.POSNR),
      InstallationAllowed: text(source.InstallationAllowed, source.EQINSTALL, source.IEQUI),
      EquipmentInstalled: text(source.EquipmentInstalled, source.EQUIPMENT, source.EQUNR),
      Notes: text(source.Notes),
      Latitude: text(source.Latitude),
      Longitude: text(source.Longitude),
      Altitude: text(source.Altitude),
      SapFields: sapFields,
    };
  }).filter(fl => fl.LocationId || fl.Description);
};

export const getFunctionalLocationColumns = (locations: FunctionalLocation[]): string[] => {
  const columns = new Set<string>();
  locations.forEach(location => {
    Object.keys(location.SapFields ?? {}).forEach(key => columns.add(key));
  });
  return [...columns];
};

export const formatSapFieldValue = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

export const getFunctionalLocationFieldLabels = (
  columns: string[],
  fields: SapFieldMapping[] = [],
): Record<string, string> => {
  const configuredLabels = new Map(
    fields
      .filter(field => field.sapParameter && field.uiFieldName)
      .map(field => [field.sapParameter?.trim().toUpperCase(), field.uiFieldName?.trim()]),
  );

  return Object.fromEntries(columns.map(column => {
    const canonicalColumn = column.replace(/\[\d+\]/g, '[]').toUpperCase();
    const configuredLabel = configuredLabels.get(column.toUpperCase()) || configuredLabels.get(canonicalColumn);
    const fallbackLabel = column
      .replace(/\[(\d+)\]/g, (_, index: string) => ` Item ${Number(index) + 1} `)
      .replace(/\./g, ' ')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase()
      .replace(/\b\w/g, character => character.toUpperCase());
    return [column, configuredLabel || fallbackLabel || column];
  }));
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
  const result = await fetchFunctionalLocationsDisplayFromSap();
  return result.locations;
};

export const fetchFunctionalLocationsDisplayFromSap = async (): Promise<{
  locations: FunctionalLocation[];
  fields: SapFieldMapping[];
}> => {
  const config = await getFunctionalLocationsConfig();
  if (!config) throw new Error('No active Get Functional Locations API configured in API Settings');

  const result = await callSapViaProxy({ ...config, method: 'GET' });
  if (result.status < 200 || result.status >= 300) {
    throw new Error(result.body || `Get Functional Locations failed — ${result.status}`);
  }

  return {
    locations: normalizeFunctionalLocationRows(result.body),
    fields: config.fields ?? [],
  };
};

import type { StockItem } from '@/types/sap';
import { callSapViaProxy, fetchSapConfigs, findActiveConfig, type SapApiConfig } from '@/lib/sapConfig';

export type StockLookupRequest = {
  werks: string;
  lgort: string;
  matnr: string;
  matart: string;
};

export const DEFAULT_STOCK_LOOKUP_REQUEST: StockLookupRequest = {
  werks: '',
  lgort: '',
  matnr: '',
  matart: '',
};

export const STOCK_LOOKUP_PAYLOAD_KEY = 'sap_stock_lookup_working_payload';

export const normalizeStockLookupRequest = (payload: unknown): StockLookupRequest => {
  const source = asRecord(payload);
  return {
    werks: text(source.werks, source.WERKS),
    lgort: text(source.lgort, source.LGORT),
    matnr: text(source.matnr, source.MATNR),
    matart: text(source.matart, source.MATART),
  };
};

export const loadLatestStockLookupPayload = (): StockLookupRequest => {
  try {
    const raw = localStorage.getItem(STOCK_LOOKUP_PAYLOAD_KEY);
    return raw ? normalizeStockLookupRequest(JSON.parse(raw)) : DEFAULT_STOCK_LOOKUP_REQUEST;
  } catch {
    return DEFAULT_STOCK_LOOKUP_REQUEST;
  }
};

export const saveLatestStockLookupPayload = (payload: unknown) => {
  localStorage.setItem(STOCK_LOOKUP_PAYLOAD_KEY, JSON.stringify(normalizeStockLookupRequest(payload)));
};

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const text = (...values: unknown[]) => {
  for (const value of values) {
    const normalized = String(value ?? '').trim();
    if (normalized) return normalized;
  }
  return '';
};

const numberValue = (...values: unknown[]) => {
  for (const value of values) {
    const normalized = String(value ?? '').replace(/,/g, '').trim();
    if (!normalized) continue;
    const parsed = Number(normalized);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return 0;
};

const extractRows = (body: string): unknown[] => {
  const parsed = JSON.parse(body);
  if (Array.isArray(parsed)) return parsed;

  const root = asRecord(parsed);
  const d = asRecord(root.d);
  if (Array.isArray(d.results)) return d.results;
  if (Array.isArray(root.value)) return root.value;
  if (Array.isArray(root.results)) return root.results;
  if (Array.isArray(root.data)) return root.data;
  if (Array.isArray(root.items)) return root.items;
  if (Array.isArray(root.stock)) return root.stock;
  return [];
};

export const normalizeStockLookupRows = (body: string): StockItem[] => {
  return extractRows(body).map((row) => {
    const source = asRecord(row);
    const unrestricted = numberValue(source.UnrestrictedStock, source.LABST, source.CLABS, source.unrestricted, source.unrestrictedStock);
    const qualityInspection = numberValue(source.QualityInspection, source.INSME, source.CINSM, source.qualityInspection, source.qi);
    const blocked = numberValue(source.BlockedStock, source.SPEME, source.CSPEM, source.blockedStock, source.blocked);
    const inTransit = numberValue(source.InTransitStock, source.UMLME, source.TRAME, source.inTransitStock, source.inTransit);
    const returnsStock = numberValue(source.ReturnsStock, source.RETME, source.returnsStock);
    const totalStock = numberValue(source.TotalStock, source.totalStock, unrestricted + qualityInspection + blocked + inTransit + returnsStock);
    const valuationPrice = numberValue(source.ValuationPrice, source.VERPR, source.STPRS, source.valuationPrice);
    const totalValue = numberValue(source.TotalValue, source.SALK3, source.totalValue, totalStock * valuationPrice);

    return {
      Plant: text(source.Plant, source.WERKS, source.werks),
      MaterialNumber: text(source.MaterialNumber, source.MATNR, source.matnr, source.Material),
      Description: text(source.Description, source.MAKTX, source.MAKTG, source.MaterialDescription),
      MaterialType: text(source.MaterialType, source.MTART, source.MATART, source.matart),
      MaterialGroup: text(source.MaterialGroup, source.MATKL, source.materialGroup),
      StorageLocation: text(source.StorageLocation, source.LGORT, source.lgort),
      Batch: text(source.Batch, source.CHARG, source.batch),
      SpecialStock: text(source.SpecialStock, source.SOBKZ, source.specialStock),
      UnrestrictedStock: unrestricted,
      QualityInspection: qualityInspection,
      BlockedStock: blocked,
      InTransitStock: inTransit,
      ReturnsStock: returnsStock,
      TotalStock: totalStock,
      Unit: text(source.Unit, source.MEINS, source.BaseUnit, source.uom),
      ValuationPrice: valuationPrice,
      TotalValue: totalValue,
      Currency: text(source.Currency, source.WAERS, source.currency) || 'INR',
    };
  }).filter(item => item.MaterialNumber || item.Description);
};

export const getStockLookupConfig = async (): Promise<SapApiConfig | undefined> => {
  await fetchSapConfigs();
  return findActiveConfig('Stock Lookup', 'POST')
    || findActiveConfig('Warehouse Stocks', 'POST')
    || findActiveConfig('MB52', 'POST')
    || findActiveConfig('stock', 'POST')
    || findActiveConfig('Stock Lookup', 'GET')
    || findActiveConfig('MB52', 'GET')
    || findActiveConfig('stock', 'GET');
};

const readableSapError = (body: string) => {
  const messageMatch = body.match(/<span[^>]*id=["']msgText["'][^>]*>(.*?)<\/span>/is);
  const rawMessage = messageMatch?.[1] || body;
  const plainMessage = rawMessage.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return plainMessage || body;
};

export const fetchStockLookupFromSap = async (payload: StockLookupRequest = DEFAULT_STOCK_LOOKUP_REQUEST): Promise<StockItem[]> => {
  const config = await getStockLookupConfig();
  if (!config) throw new Error('No active Stock Lookup API configured in API Settings');

  const result = await callSapViaProxy({ ...config, method: config.method || 'POST' }, payload);
  if (result.status < 200 || result.status >= 300) {
    throw new Error(result.body ? readableSapError(result.body) : `Stock Lookup failed — ${result.status}`);
  }

  const rows = normalizeStockLookupRows(result.body);
  if (!rows.length) throw new Error('SAP returned no stock records');
  return rows;
};
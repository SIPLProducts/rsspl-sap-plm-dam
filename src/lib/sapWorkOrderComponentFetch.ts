import { buildRequestBody, callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveConfigs, getActiveSapSystem, type SapApiConfig } from '@/lib/sapConfig';
import { COMPONENT_PURCHASING_FIELDS } from './workOrderComponentPurchasing';

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const keyFor = (value: Record<string, unknown>, key: string) =>
  Object.keys(value).find(candidate => candidate.toUpperCase() === key.toUpperCase());
const parseTemplate = (config: Pick<SapApiConfig, 'bodyTemplate'>) => {
  try { return record(JSON.parse(config.bodyTemplate || '')); } catch { return {}; }
};

/** Identified by ACTION=COMPONENT_FETCH in its configured body, not by its name. */
export const selectComponentFetchConfig = (configs: SapApiConfig[], system: string) =>
  configs.find(config => {
    const template = parseTemplate(config);
    const actionKey = keyFor(template, 'ACTION');
    return config.status === 'Active'
      && config.method.toUpperCase() === 'POST'
      && actionKey !== undefined && String(template[actionKey]).toUpperCase() === 'COMPONENT_FETCH'
      && (!system || !config.system || config.system === system);
  });

export type ComponentFetchRow = { MATNR: string; ITEMNO?: string; ACTIVITY?: string; ITEM_CAT?: string; MENGE?: string; PLANT?: string };

/** Identity of every input that determines a component lookup result. */
export const componentFetchIdentity = (row: ComponentFetchRow) => JSON.stringify([row.MATNR.trim(), row.MENGE ?? '', row.PLANT ?? '', row.ACTIVITY ?? '', row.ITEMNO ?? '', row.ITEM_CAT ?? '']);

export const buildComponentFetchPayload = (config: SapApiConfig, row: ComponentFetchRow) => {
  const body = { ...record(buildRequestBody(config)) };
  const set = (key: string, value: string | undefined) => {
    const existing = keyFor(body, key);
    body[existing ?? key] = value ?? '';
  };
  set('MATNR', row.MATNR.trim());
  set('ITEM_CAT', row.ITEM_CAT);
  set('MENGE', row.MENGE);
  set('ACTIVITY', row.ACTIVITY);
  set('ITEMNO', row.ITEMNO);
  if (row.PLANT !== undefined) set('PLANT', row.PLANT.trim());
  return body;
};

/** Screen column aliases (COMPONENT_COLUMNS) → SAP response value. */
export const COMPONENT_POPUP_FIELDS: Record<string, string> = Object.fromEntries(COMPONENT_PURCHASING_FIELDS.map(field => [field.popup, field.popup === 'EKGRP' ? 'PUR_GROUP' : field.sap]));
export type ComponentPopupFetch = { material: string; values: Record<string, string> };
export const componentPopupDrafts = (material: string, fetched: ComponentPopupFetch | undefined, drafts: Record<string, string>) => {
  if (!fetched) return drafts;
  if (fetched.material === material) return { ...fetched.values, ...drafts };
  return { ...drafts, ...Object.fromEntries(Object.keys(COMPONENT_POPUP_FIELDS).map(key => [key, ''])) };
};
export type ComponentFetchResult = { success: boolean; message: string; values: Record<string, string>; popupValues?: Record<string, string> };

export const parseComponentFetchResponse = (body: unknown): ComponentFetchResult => {
  let parsed: unknown = body;
  if (typeof parsed === 'string') { try { parsed = JSON.parse(parsed); } catch { /* keep text */ } }
  const outer = record(parsed);
  if ('body' in outer && !keyFor(outer, 'MATXT')) {
    const inner = outer.body;
    try { parsed = typeof inner === 'string' ? JSON.parse(inner) : inner; } catch { parsed = inner; }
  }
  if (Array.isArray(parsed)) parsed = parsed[0];
  const row = record(parsed);
  const get = (k: string) => { const key = keyFor(row, k); return key ? String(row[key] ?? '').trim() : ''; };
  const message = get('MESSAGE') || get('MSGTXT') || (typeof parsed === 'string' ? parsed : '');
  const success = get('STATUS').toUpperCase() === 'TRUE';
  if (!success) return { success, message: message || 'SAP did not return component details', values: {} };
  const values: Record<string, string> = {};
  const map: [string, string][] = [['MATXT', 'MATXT'], ['EINHEIT', 'EINHEIT'], ['ITEM_CAT', 'ITEM_CAT'], ['WERKS', 'WERKS'], ['LGORT', 'STORAGE_LOCATIONS']];
  for (const [target, source] of map) { const v = get(source); if (v) values[target] = v; }
  const popupValues: Record<string, string> = {};
  for (const field of COMPONENT_PURCHASING_FIELDS) {
    const present = field.aliases.filter(alias => keyFor(row, alias) !== undefined);
    const filled = present.find(alias => get(alias) !== '');
    if (present.length) popupValues[field.popup] = get(filled ?? present[0]);
  }
  return { success, message, values, popupValues };
};

export const fetchComponentDetails = async (row: ComponentFetchRow): Promise<ComponentFetchResult> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = selectComponentFetchConfig(getActiveConfigs('POST'), getActiveSapSystem());
  if (!config) throw new Error('No active Work Order Component Fetch API is configured');
  const result = await callSapViaProxy(config, buildComponentFetchPayload(config, row));
  if (result.status < 200 || result.status >= 300) throw new Error(result.body || `Component fetch failed (${result.status})`);
  return parseComponentFetchResponse(result.body);
};

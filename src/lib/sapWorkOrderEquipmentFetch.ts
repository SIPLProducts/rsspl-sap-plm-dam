import { buildRequestBody, callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveConfigs, getActiveSapSystem, type SapApiConfig } from '@/lib/sapConfig';

const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const keyFor = (value: Record<string, unknown>, key: string) => Object.keys(value).find(candidate => candidate.toUpperCase() === key.toUpperCase());
export const equipmentResponseFields = ['TPLNR', 'ARBPL', 'INGRP', 'IWERK', 'VAWRK', 'TPLNR_DESCRIPTION', 'EQUNR_DESCRIPTION', 'WERKS'] as const;
export type WorkOrderEquipmentValues = Partial<Record<typeof equipmentResponseFields[number], string>>;

export function buildWorkOrderEquipmentFetchPayload(config: SapApiConfig, equipment: string) {
  if (!equipment.trim()) throw new Error('Enter an Equipment Number');
  const payload = structuredClone(buildRequestBody(config));
  const root = record(payload);
  const autoKey = keyFor(root, 'AUTO');
  const auto = autoKey ? record(root[autoKey]) : {};
  const equipmentKey = keyFor(auto, 'EQUNR');
  if (!autoKey || !equipmentKey) throw new Error('Equipment Fetch In Work Order must configure AUTO.EQUNR in its request');
  auto[equipmentKey] = equipment.trim();
  return payload;
}

export function normalizeWorkOrderEquipmentResponse(body: unknown): WorkOrderEquipmentValues {
  let parsed = body;
  if (typeof body === 'string') {
    try { parsed = JSON.parse(body); } catch { throw new Error('SAP returned an invalid Equipment response'); }
  }
  const rows = (value: unknown, depth = 0): Record<string, unknown>[] => {
    if (depth > 5) return [];
    if (Array.isArray(value)) return value.flatMap(item => rows(item, depth + 1));
    const row = record(value);
    return Object.keys(row).length ? [row, ...['d', 'results', 'data', 'DATA', 'result', 'response'].flatMap(key => rows(row[key], depth + 1))] : [];
  };
  const records = rows(parsed);
  for (const row of records) {
    const status = String(row[keyFor(row, 'STATUS') || ''] ?? '').toUpperCase();
    const type = String(row[keyFor(row, 'TYPE') || ''] ?? '').toUpperCase();
    if (status === 'FALSE' || ['E', 'A', 'X'].includes(type) || row.error) throw new Error(String(row[keyFor(row, 'MSGTXT') || keyFor(row, 'MESSAGE') || 'error'] || 'SAP could not fetch Equipment details'));
  }
  const data = records.find(row => equipmentResponseFields.some(key => keyFor(row, key)));
  if (!data) throw new Error('SAP returned no Equipment details');
  const values: WorkOrderEquipmentValues = {};
  equipmentResponseFields.forEach(key => {
    const actual = keyFor(data, key);
    if (actual && data[actual] !== null && typeof data[actual] !== 'object') values[key] = String(data[actual] ?? '').trim();
  });
  return values;
}

export function selectWorkOrderEquipmentConfig(configs: SapApiConfig[], system: string) {
  const candidates = configs.filter(config => config.status === 'Active' && config.method.toUpperCase() === 'POST'
    && /equipment/i.test(config.name) && /fetch/i.test(config.name) && /work[\s_-]*order/i.test(config.name)
    && (!system || !config.system || config.system === system));
  if (!candidates.length) throw new Error('No active Equipment Fetch In Work Order POST API is configured for this SAP system');
  if (candidates.length !== 1) throw new Error('Multiple Equipment Fetch In Work Order APIs are active; select one in API Settings');
  return candidates[0];
}

export async function fetchWorkOrderEquipment(equipment: string) {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = selectWorkOrderEquipmentConfig(getActiveConfigs('POST'), getActiveSapSystem());
  const result = await callSapViaProxy(config, buildWorkOrderEquipmentFetchPayload(config, equipment));
  if (result.status < 200 || result.status >= 300) throw new Error(result.body || `Equipment lookup failed (${result.status})`);
  return normalizeWorkOrderEquipmentResponse(result.body);
}
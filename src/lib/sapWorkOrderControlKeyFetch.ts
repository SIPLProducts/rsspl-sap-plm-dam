import { buildRequestBody, callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveConfigs, getActiveSapSystem, type SapApiConfig } from '@/lib/sapConfig';

const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const keyFor = (value: Record<string, unknown>, key: string) => Object.keys(value).find(candidate => candidate.toUpperCase() === key.toUpperCase());
export const controlKeyResponseFields = ['STEUS'] as const;
export type WorkOrderControlKeyValues = Partial<Record<typeof controlKeyResponseFields[number], string>>;

export function buildWorkOrderControlKeyPayload(config: SapApiConfig, workCenter: string) {
  if (!workCenter.trim()) throw new Error('Enter a Work Center');
  const payload = structuredClone(buildRequestBody(config));
  const root = record(payload);
  const keyKey = keyFor(root, 'KEY');
  const key = keyKey ? record(root[keyKey]) : {};
  const arbpl = keyFor(key, 'ARBPL');
  if (!keyKey || !arbpl) throw new Error('Control Key Get In Work Order must configure KEY.ARBPL in its request');
  key[arbpl] = workCenter.trim();
  return payload;
}

export function normalizeWorkOrderControlKeyResponse(body: unknown): WorkOrderControlKeyValues {
  let parsed = body;
  if (typeof body === 'string') {
    try { parsed = JSON.parse(body); } catch { throw new Error('SAP returned an invalid Control Key response'); }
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
    if (status === 'FALSE' || ['E', 'A', 'X'].includes(type) || row.error) throw new Error(String(row[keyFor(row, 'MSGTXT') || keyFor(row, 'MESSAGE') || 'error'] || 'SAP could not fetch the Control Key'));
  }
  const data = records.find(row => controlKeyResponseFields.some(key => keyFor(row, key)));
  if (!data) throw new Error('SAP returned no Control Key for this Work Center');
  const values: WorkOrderControlKeyValues = {};
  controlKeyResponseFields.forEach(key => {
    const actual = keyFor(data, key);
    if (actual && data[actual] !== null && typeof data[actual] !== 'object') values[key] = String(data[actual] ?? '').trim();
  });
  return values;
}

export function selectWorkOrderControlKeyConfig(configs: SapApiConfig[], system: string) {
  const candidates = configs.filter(config => config.status === 'Active' && config.method.toUpperCase() === 'POST'
    && /control[\s_-]*key/i.test(config.name) && /work[\s_-]*order/i.test(config.name)
    && (!system || !config.system || config.system === system));
  if (!candidates.length) throw new Error('No active Control Key Get In Work Order POST API is configured for this SAP system');
  if (candidates.length !== 1) throw new Error('Multiple Control Key Get In Work Order APIs are active; select one in API Settings');
  return candidates[0];
}

export async function fetchWorkOrderControlKey(workCenter: string) {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = selectWorkOrderControlKeyConfig(getActiveConfigs('POST'), getActiveSapSystem());
  const result = await callSapViaProxy(config, buildWorkOrderControlKeyPayload(config, workCenter));
  if (result.status < 200 || result.status >= 300) throw new Error(result.body || `Control Key lookup failed (${result.status})`);
  return normalizeWorkOrderControlKeyResponse(result.body);
}

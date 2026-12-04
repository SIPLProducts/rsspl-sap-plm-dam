import { buildRequestBody, callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveConfigs, getActiveSapSystem, type SapApiConfig } from '@/lib/sapConfig';
import type { MeasuringPositionRow } from '@/components/measuring/MeasuringPointF4Dialog';

type Cfg = { endpointPath?: string; method?: string; bodyTemplate?: string; name?: string };
const record = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const findKey = (o: Record<string, unknown>, k: string) => Object.keys(o).find(c => c.toUpperCase() === k);

/** True when the saved body template wraps its fields in a `point` object. */
export const hasPointTemplate = (c: Cfg) => {
  try { const t = record(JSON.parse(String(c.bodyTemplate ?? ''))); const k = findKey(t, 'POINT'); return Boolean(k && record(t[k]) === t[k]); } catch { return false; }
};

/** Equipment → measuring points: GET to mes_document/doc with a `point` body template (fallback: name mentions Equipment). */
export const isMeasuringEquipmentPointsConfig = (c: Cfg) =>
  String(c.method).toUpperCase() === 'GET' && /\/mes_document\/doc/i.test(String(c.endpointPath ?? ''))
  && (hasPointTemplate(c) || /equipment/i.test(String(c.name ?? '')));

export const selectMeasuringEquipmentPointsConfig = (configs: SapApiConfig[], system: string) =>
  configs.find(c => c.status === 'Active' && isMeasuringEquipmentPointsConfig(c) && (!system || !c.system || c.system === system));

export const buildMeasuringEquipmentPointsPayload = (config: SapApiConfig, equipment: string) => {
  let base: Record<string, unknown> = {};
  try { base = { ...record(buildRequestBody(config)) }; } catch { base = {}; }
  const wrap = findKey(base, 'POINT') ?? 'point';
  const inner = { ...record(base[wrap]) };
  inner[findKey(inner, 'EQUNR') ?? 'equnr'] = equipment.trim();
  return { ...base, [wrap]: inner };
};

export const parseMeasuringEquipmentPoints = (body: unknown): MeasuringPositionRow[] => {
  let parsed: unknown = body;
  if (typeof body === 'string') {
    if (!body.trim()) return [];
    try { parsed = JSON.parse(body); } catch { throw new Error(body.slice(0, 500)); }
  }
  const list = Array.isArray(parsed) ? parsed : [parsed];
  return list.map(record).map(row => {
    const get = (k: string) => { const f = findKey(row, k); return f ? String(row[f] ?? '').trim() : ''; };
    return { position: get('PSORT'), description: get('PTTXT'), category: get('MPTYP'), point: get('POINT') };
  }).filter(r => r.point || r.position || r.description);
};

export const fetchMeasuringEquipmentPoints = async (equipment: string, position = ''): Promise<MeasuringPositionRow[]> => {
  if (!equipment.trim()) throw new Error('Enter an Equipment to search measuring points.');
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = selectMeasuringEquipmentPointsConfig(getActiveConfigs('GET'), getActiveSapSystem());
  if (!config) throw new Error('No active Fetch Equipment In Measuring Document API (GET …/mes_document/doc with a point template) is configured in API Settings.');
  const result = await callSapViaProxy(config, buildMeasuringEquipmentPointsPayload(config, equipment));
  if (result.status < 200 || result.status >= 300) throw new Error(result.body || `SAP request failed (${result.status})`);
  const rows = parseMeasuringEquipmentPoints(result.body);
  const p = position.trim().toUpperCase();
  return p ? rows.filter(r => r.position.toUpperCase().includes(p)) : rows;
};

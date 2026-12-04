import { fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveSapSystem, loadSapConfigs, resolveConfig, type SapApiConfig } from '@/lib/sapConfig';
import { trackSapRequest } from '@/lib/sapActivity';
import { callProxyWithGetRawBody, isOrderTypeActivityTemplate } from '@/lib/sapWorkOrderLookup';

/** Active GET to the workorder/order address whose template has WORD_TYPE (fallback: name "Order Type Fetch"). */
export const selectOrderTypeActivityConfig = (configs: SapApiConfig[], system = ''): SapApiConfig | undefined => {
  const active = configs.filter(c => c.status === 'Active' && String(c.method || '').toUpperCase() === 'GET');
  const byShape = active.filter(c => /\/workorder\/order(\?|$)/i.test(c.endpointPath || '') && isOrderTypeActivityTemplate(c.bodyTemplate));
  const pool = byShape.length ? byShape : active.filter(c => /order\s*type\s*fetch/i.test(c.name || ''));
  return pool.find(c => system && (c.system || '') === system) || pool[0];
};

export const buildOrderTypeActivityPayload = (orderType: string) => ({ WORD_TYPE: orderType.trim() });

/** Reads MAINT_ACT values from `{MAINT_ACT}` or a list of them; unique, non-blank. */
export const parseOrderTypeActivities = (body: unknown): string[] => {
  let parsed = body;
  if (typeof parsed === 'string') { try { parsed = parsed.trim() ? JSON.parse(parsed) : null; } catch { return []; } }
  const rows = Array.isArray(parsed) ? parsed : parsed && typeof parsed === 'object' ? [parsed] : [];
  const out: string[] = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const key = Object.keys(row).find(k => k.toUpperCase() === 'MAINT_ACT');
    const v = key ? String((row as Record<string, unknown>)[key] ?? '').trim() : '';
    if (v && !out.includes(v)) out.push(v);
  }
  return out;
};

/** Returns null when no Order Type Fetch API is configured (screen keeps the full list). */
export const fetchOrderTypeActivities = async (orderType: string): Promise<string[] | null> => {
  if (!orderType.trim()) return null;
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = selectOrderTypeActivityConfig(loadSapConfigs(), getActiveSapSystem());
  if (!config) return null;
  const result = await trackSapRequest(() => callProxyWithGetRawBody(resolveConfig(config), buildOrderTypeActivityPayload(orderType)));
  if (result.status < 200 || result.status >= 300) throw new Error(`Maintenance Activity fetch failed — ${result.status}`);
  return parseOrderTypeActivities(result.body);
};

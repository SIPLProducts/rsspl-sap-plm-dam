import { callSapViaProxySilent as callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, loadSapConfigs, findActiveConfig, type SapApiConfig } from '@/lib/sapConfig';
import type { SapF4Option } from '@/lib/sapFunctionalLocationF4';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const keyOf = (row: Record<string, unknown>, ...names: string[]) => Object.keys(row).find(k => names.includes(k.toLowerCase()));

/** Work Order F4 API = active GET whose address contains /f4_help_funct/f4 (identified by address, not name). */
export const findWorkOrderF4Config = (configs: SapApiConfig[]): SapApiConfig | undefined =>
  configs.find(c => c.status === 'Active' && String(c.method || '').toUpperCase() === 'GET' && /\/f4_help_funct\/f4(\?|$|\/)/i.test(String(c.endpointPath || '')));

export const normalizeWorkOrderF4Options = (body: string, field: string): SapF4Option[] => {
  let parsed: unknown;
  try { parsed = JSON.parse(body); } catch { throw new Error('Work Order F4 API returned invalid JSON'); }
  const queue: unknown[] = [parsed];
  const seen = new Set<string>();
  const out: SapF4Option[] = [];
  while (queue.length) {
    const node = queue.shift();
    if (Array.isArray(node)) { queue.push(...node); continue; }
    if (!isRecord(node)) continue;
    const match = keyOf(node, field.toLowerCase());
    const list = match ? node[match] : undefined;
    if (Array.isArray(list)) {
      for (const item of list) {
        if (!isRecord(item)) continue;
        const vk = keyOf(item, 'value', 'code', field.toLowerCase());
        const tk = keyOf(item, 'label', 'text', 'description');
        const value = vk ? String(item[vk] ?? '').trim() : '';
        if (!value || seen.has(value)) continue;
        seen.add(value);
        out.push({ value, text: tk ? String(item[tk] ?? '').trim() : '' });
      }
      continue;
    }
    queue.push(...Object.values(node).filter(v => isRecord(v) || Array.isArray(v)));
  }
  return out;
};

/** Minimum wait for the shared F4 read; SAP returns every list in one slow reply (measured 40-75 s). */
export const WORK_ORDER_F4_MIN_TIMEOUT_MS = 120000;
const F4_STORAGE_KEY = 'dam.workOrderF4.body';
let sharedF4Body: Promise<string> | null = null;
const readStoredBody = (): string | null => { try { return sessionStorage.getItem(F4_STORAGE_KEY); } catch { return null; } };
const storeBody = (body: string) => { try { sessionStorage.setItem(F4_STORAGE_KEY, body); } catch { /* storage full/unavailable: memory cache still works */ } };
export const resetWorkOrderF4Cache = () => { sharedF4Body = null; try { sessionStorage.removeItem(F4_STORAGE_KEY); } catch { /* ignore */ } };

const loadWorkOrderF4Body = async (): Promise<string> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = findActiveConfig('/f4_help_funct/f4', 'GET') ?? findWorkOrderF4Config(loadSapConfigs());
  if (!config) throw new Error('No active Work Order F4 API (/f4_help_funct/f4) configured in API Settings');
  const timeout = String(Math.max(parseInt(String(config.timeout)) || 0, WORK_ORDER_F4_MIN_TIMEOUT_MS));
  const result = await callSapViaProxy({ ...config, method: 'GET', timeout });
  if (result.status === 504) throw new Error('SAP search list took too long — check middleware/SAP and retry.');
  if (result.status < 200 || result.status >= 300) throw new Error(result.body || `Work Order F4 failed — ${result.status}`);
  storeBody(result.body);
  return result.body;
};

/** Maintenance Activity, Revision and Purchasing Org share one SAP F4 reply / in-flight request. */
export const fetchWorkOrderF4Options = async (field: string): Promise<SapF4Option[]> => {
  if (!sharedF4Body) { const stored = readStoredBody(); if (stored) sharedF4Body = Promise.resolve(stored); }
  if (!sharedF4Body) sharedF4Body = loadWorkOrderF4Body().catch(e => { sharedF4Body = null; throw e; });
  return normalizeWorkOrderF4Options(await sharedF4Body, field);
};

/** Start the shared read early (e.g. when a Work Order screen opens) so the picker is ready when clicked. */
export const prefetchWorkOrderF4 = () => { void fetchWorkOrderF4Options('ilart').catch(() => { /* picker shows the error and Retry */ }); };

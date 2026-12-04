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

export const fetchWorkOrderF4Options = async (field: string): Promise<SapF4Option[]> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = findActiveConfig('/f4_help_funct/f4', 'GET') ?? findWorkOrderF4Config(loadSapConfigs());
  if (!config) throw new Error('No active Work Order F4 API (/f4_help_funct/f4) configured in API Settings');
  const result = await callSapViaProxy({ ...config, method: 'GET' });
  if (result.status < 200 || result.status >= 300) throw new Error(result.body || `Work Order F4 failed — ${result.status}`);
  return normalizeWorkOrderF4Options(result.body, field);
};

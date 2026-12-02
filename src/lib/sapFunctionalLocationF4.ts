import {
  callSapViaProxySilent as callSapViaProxy,
  fetchMiddlewareSettings,
  fetchSapConfigs,
  fetchSapSystems,
  findActiveConfig,
  type SapApiConfig,
} from '@/lib/sapConfig';

export interface SapF4Option {
  value: string;
  text: string;
  department?: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const extractRows = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  if (!isRecord(value)) return [];

  const candidates = [value.d, value.value, value.results, value.data];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
    if (isRecord(candidate) && Array.isArray(candidate.results)) return candidate.results;
  }

  return [value];
};

export const normalizeFunctionalLocationF4Options = (
  body: string,
  field = 'eqart',
): SapF4Option[] => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    throw new Error('Functional Location F4 API returned invalid JSON');
  }

  const fieldKey = field.toLowerCase();
  const options: SapF4Option[] = [];

  for (const row of extractRows(parsed)) {
    if (!isRecord(row)) continue;
    const matchingKey = Object.keys(row).find(key => key.toLowerCase() === fieldKey);
    if (!matchingKey) continue;

    for (const item of extractRows(row[matchingKey])) {
      if (!isRecord(item)) continue;
      const valueKey = Object.keys(item).find(key => key.toLowerCase() === 'value')
        || Object.keys(item).find(key => key.toLowerCase() === 'code');
      const textKey = Object.keys(item).find(key => key.toLowerCase() === 'text');
      const deptKey = Object.keys(item).find(key => key.toLowerCase() === 'department');
      const value = valueKey ? String(item[valueKey] ?? '').trim() : '';
      if (!value) continue;
      const department = deptKey ? String(item[deptKey] ?? '').trim() : '';
      options.push({
        value,
        text: textKey ? String(item[textKey] ?? '').trim().replace(/\s+/g, ' ') : '',
        ...(department ? { department } : {}),
      });
    }
  }

  return options;
};

export const getFunctionalLocationF4Config = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return findActiveConfig('F4s for Functional location', 'GET')
    || findActiveConfig('f4_help/f4help', 'GET')
    || findActiveConfig('F4 Functional Location', 'GET');
};

export const fetchFunctionalLocationF4Options = async (field = 'eqart'): Promise<SapF4Option[]> => {
  const config = await getFunctionalLocationF4Config();
  if (!config) throw new Error('No active Functional Location F4 API configured in API Settings');

  const result = await callSapViaProxy({ ...config, method: 'GET' });
  if (result.status < 200 || result.status >= 300) {
    let message = result.body || `Functional Location F4 failed — ${result.status}`;
    try {
      const parsed = JSON.parse(message);
      if (isRecord(parsed)) message = String(parsed.error || parsed.message || message);
    } catch {
      // Keep the middleware or SAP response text.
    }
    throw new Error(message);
  }

  return normalizeFunctionalLocationF4Options(result.body, field);
};
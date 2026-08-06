// Shared SAP API configuration store
// Persisted to Lovable Cloud (Supabase table `sap_api_configs`) and mirrored
// to localStorage as a synchronous fast-cache for pages that read configs
// during render (Notifications, Equipment, etc.).

import { supabase } from '@/integrations/supabase/client';

export const RENDER_PROXY_URL = 'https://mb21sapapis.onrender.com/proxy';

export interface SapApiConfig {
  id: string;
  name: string;
  system?: string;       // SAP environment label (e.g. DEV / QAS / PRD)
  baseUrl: string;       // SAP server base URL (e.g. https://sap-server:8000)
  endpointPath: string;  // SAP OData path (e.g. /sap/opu/odata/...)
  method: string;
  authType: string;
  username: string;
  password: string;
  connectionMode: string;
  connectionModeUrl: string;
  connectionModePassword: string;
  sapClient: string;
  timeout: string;
  status: 'Active' | 'Inactive';
}

const STORAGE_KEY = 'sap_api_configs';
const ACTIVE_SYSTEM_KEY = 'sap_active_system';

/** Currently selected SAP system (environment). Empty string = no filter. */
export const getActiveSapSystem = (): string => {
  try {
    return localStorage.getItem(ACTIVE_SYSTEM_KEY) || '';
  } catch {
    return '';
  }
};

export const setActiveSapSystem = (system: string) => {
  try {
    localStorage.setItem(ACTIVE_SYSTEM_KEY, system || '');
  } catch {
    /* ignore */
  }
};

/** Distinct system labels found across saved configs. */
export const listSapSystems = (): string[] =>
  Array.from(new Set(loadSapConfigs().map(c => (c.system || '').trim()).filter(Boolean))).sort();


export const saveSapConfigs = (configs: SapApiConfig[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(configs));
};

export const loadSapConfigs = (): SapApiConfig[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

/* ---------------------------------------------------------------- */
/* Cloud sync (Lovable Cloud / Supabase)                             */
/* ---------------------------------------------------------------- */

type DbRow = {
  id: string;
  name: string;
  system?: string | null;
  description?: string | null;
  base_url: string;
  endpoint_path: string;
  method: string;
  auth_type: string;
  sap_client: string;
  timeout: string;
  connection_mode: string;
  connection_mode_url: string;
  connection_mode_password: string;
  username: string;
  password: string;
  status: string;
  fields: unknown;
  response_preview?: string | null;
};

const rowToConfig = (r: DbRow): SapApiConfig & { description?: string; fields?: unknown; responsePreview?: string } => ({
  id: r.id,
  name: r.name,
  system: r.system ?? '',
  baseUrl: r.base_url,
  endpointPath: r.endpoint_path,
  method: r.method,
  authType: r.auth_type,
  username: r.username,
  password: r.password,
  connectionMode: r.connection_mode,
  connectionModeUrl: r.connection_mode_url,
  connectionModePassword: r.connection_mode_password,
  sapClient: r.sap_client,
  timeout: r.timeout,
  status: (r.status === 'Active' ? 'Active' : 'Inactive'),
  // Extra fields used by SapIntegration page UI; harmless for other consumers.
  description: r.description ?? '',
  fields: Array.isArray(r.fields) ? r.fields : [],
  responsePreview: r.response_preview ?? '',
} as any);

const configToRow = (c: any): Omit<DbRow, 'id'> & { id: string } => ({
  id: c.id,
  name: c.name ?? '',
  system: c.system ?? '',
  description: c.description ?? '',
  base_url: c.baseUrl ?? '',
  endpoint_path: c.endpointPath ?? '',
  method: c.method || 'GET',
  auth_type: c.authType ?? 'Basic Auth',
  sap_client: c.sapClient ?? '',
  timeout: c.timeout || '30000',
  connection_mode: c.connectionMode ?? '',
  connection_mode_url: c.connectionModeUrl ?? '',
  connection_mode_password: c.connectionModePassword ?? '',
  username: c.username ?? '',
  password: c.password ?? '',
  status: c.status === 'Active' ? 'Active' : 'Inactive',
  fields: Array.isArray(c.fields) ? c.fields : [],
  response_preview: c.responsePreview ?? '',
});

// UUID check — DB requires uuid for `id`. Legacy local ids (e.g. "1", "abc123")
// must be replaced before insert.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ensureUuid = (id: string): string => {
  if (id && UUID_RE.test(id)) return id;
  // crypto.randomUUID is available in modern browsers
  return (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
    ? (crypto as any).randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => {
        const rnd = Math.floor(Math.random() * 16);
        const value = ch === 'x' ? rnd : (rnd & 0x3) | 0x8;
        return value.toString(16);
      });
};

/** Fetch all configs from cloud, hydrate localStorage cache, and return them. */
export const fetchSapConfigs = async (): Promise<SapApiConfig[]> => {
  try {
    const { data, error } = await supabase
      .from('sap_api_configs')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) throw error;
    const configs = (data ?? []).map(rowToConfig) as SapApiConfig[];
    saveSapConfigs(configs);
    return configs;
  } catch (e) {
    console.error('fetchSapConfigs failed, falling back to local cache:', e);
    return loadSapConfigs();
  }
};

/** Insert or update a config in cloud + mirror to localStorage cache.
 *  Returns the saved config (with a possibly-rewritten UUID). */
export const upsertSapConfig = async (cfg: any, previousId = cfg.id): Promise<SapApiConfig> => {
  const withUuid = { ...cfg, id: ensureUuid(cfg.id), fields: Array.isArray(cfg.fields) ? cfg.fields : [] };
  const row = configToRow(withUuid);
  const { data, error } = await supabase
    .from('sap_api_configs')
    .upsert(row as any, { onConflict: 'id' })
    .select()
    .single();
  if (error) throw error;
  const saved = rowToConfig(data as DbRow) as SapApiConfig;
  // Update local cache
  const existing = loadSapConfigs();
  const idx = existing.findIndex(c => c.id === saved.id || c.id === previousId);
  const next = idx >= 0
    ? existing.map((c, i) => (i === idx ? saved : c))
    : [...existing, saved];
  saveSapConfigs(next);
  return saved;
};

/** Insert many configs (used to seed defaults on first load). */
export const bulkInsertSapConfigs = async (cfgs: any[]): Promise<void> => {
  if (!cfgs.length) return;
  const rows = cfgs.map(c => configToRow({ ...c, id: ensureUuid(c.id) }));
  const { error } = await supabase.from('sap_api_configs').insert(rows as any);
  if (error) throw error;
};

/** Delete a config from cloud + local cache. */
export const deleteSapConfig = async (id: string): Promise<void> => {
  const { error } = await supabase.from('sap_api_configs').delete().eq('id', id);
  if (error) throw error;
  const next = loadSapConfigs().filter(c => c.id !== id);
  saveSapConfigs(next);
};

/** Find the active config matching a keyword in name, endpoint, or description.
 *  Prefers configs belonging to the currently selected SAP system, then
 *  configs that have credentials configured. */
export const findActiveConfig = (keyword: string, method?: string): SapApiConfig | undefined => {
  const configs = loadSapConfigs();
  const searchTerm = keyword.toLowerCase();
  const activeSystem = getActiveSapSystem();

  const allMatches = configs.filter(c => {
    if (c.status !== 'Active') return false;
    if (method && c.method !== method) return false;

    const matchesName = c.name.toLowerCase().includes(searchTerm);
    const matchesEndpoint = c.endpointPath.toLowerCase().includes(searchTerm);

    return matchesName || matchesEndpoint;
  });

  // Prefer the selected SAP system; fall back to all matches when none tagged.
  const systemMatches = activeSystem
    ? allMatches.filter(c => (c.system || '') === activeSystem)
    : [];
  const matches = systemMatches.length > 0 ? systemMatches : allMatches;

  // Prefer configs that have credentials filled in
  const withCreds = matches.find(c => 
    (c.username && c.password) || c.connectionModePassword
  );

  console.log(`🔍 findActiveConfig('${keyword}', '${method}') [system=${activeSystem || 'any'}]: ${matches.length} matches, withCreds=${!!withCreds}`,
    matches.map(c => ({ id: c.id, name: c.name, system: c.system, hasAuth: !!(c.username && c.password), hasSecret: !!c.connectionModePassword }))
  );

  return withCreds || matches[0];
};

/** Find all active configs, optionally filtered by method and the selected SAP system */
export const getActiveConfigs = (method?: string): SapApiConfig[] => {
  const configs = loadSapConfigs();
  const activeSystem = getActiveSapSystem();
  const active = configs.filter(c => c.status === 'Active' && (!method || c.method === method));
  const inSystem = activeSystem ? active.filter(c => (c.system || '') === activeSystem) : [];
  return inSystem.length > 0 ? inSystem : active;
};


/** Build full SAP URL from a config */
export const buildSapUrl = (config: SapApiConfig): string => {
  return `${config.baseUrl.replace(/\/$/, '')}${config.endpointPath}`;
};

/** Build SAP request headers (e.g. Basic Auth) */
export const buildSapHeaders = (config: SapApiConfig & { _csrfToken?: string }): Record<string, string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
  if (config.authType === 'Basic Auth' && config.username && config.password) {
    headers['Authorization'] = `Basic ${btoa(`${config.username}:${config.password}`)}`;
  }
  // Include CSRF token + matching SAP session cookie for write operations.
  // SAP requires the POST/PUT/PATCH to use the same session that issued the token.
  if ((config as any)._csrfToken) {
    headers['X-CSRF-Token'] = (config as any)._csrfToken;
  }
  if ((config as any)._csrfCookie) {
    headers['Cookie'] = (config as any)._csrfCookie;
  }
  // Request CSRF token on GET calls
  if (config.method === 'GET') {
    headers['X-CSRF-Token'] = 'Fetch';
  }
  return headers;
};

/**
 * Send a request through the Render proxy.
 * Uses config.connectionModeUrl as proxy base URL + /proxy
 * Uses config.connectionModePassword as x-proxy-secret
 */
export const callSapViaProxy = async (
  config: SapApiConfig,
  body?: unknown
): Promise<{ status: number; headers: Record<string, string>; body: string }> => {
  const sapUrl = buildSapUrl(config);
  const sapHeaders = buildSapHeaders(config);

  const proxyUrl = config.connectionModeUrl
    ? `${config.connectionModeUrl.replace(/\/$/, '')}/proxy`
    : RENDER_PROXY_URL;

  console.log('🔌 Proxy Request:', {
    proxyUrl,
    sapUrl,
    method: config.method,
    hasSecret: !!config.connectionModePassword,
    hasAuth: !!(config.username && config.password)
  });

  const proxyPayload: Record<string, unknown> = {
    url: sapUrl,
    method: config.method,
    headers: sapHeaders,
    timeout: parseInt(config.timeout) || 30000,
  };

  if (body && ['POST', 'PUT', 'PATCH'].includes(config.method)) {
    proxyPayload.body = body;
  }

  try {
    const res = await fetch(proxyUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-proxy-secret': config.connectionModePassword || '',
      },
      body: JSON.stringify(proxyPayload),
    });

    console.log('🔌 Proxy Raw Response:', {
      status: res.status,
      statusText: res.statusText,
      headers: Object.fromEntries(res.headers.entries())
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error('🔌 Proxy HTTP Error:', errorText);
      return {
        status: res.status,
        headers: {},
        body: errorText || `HTTP ${res.status}: ${res.statusText}`
      };
    }

    const jsonResponse = await res.json();
    console.log('🔌 Proxy JSON Response:', jsonResponse);

    // Ensure the response has the expected structure
    if (typeof jsonResponse === 'object' && jsonResponse !== null) {
      return {
        status: jsonResponse.status || res.status,
        headers: jsonResponse.headers || {},
        body: typeof jsonResponse.body === 'string' ? jsonResponse.body : JSON.stringify(jsonResponse)
      };
    } else {
      return {
        status: res.status,
        headers: {},
        body: JSON.stringify(jsonResponse)
      };
    }
  } catch (error) {
    console.error('🔌 Proxy Request Failed:', error);
    return {
      status: 500,
      headers: {},
      body: `Network Error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

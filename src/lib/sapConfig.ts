// Shared SAP API configuration store
// Persisted to Lovable Cloud (Supabase table `sap_api_configs`) and mirrored
// to localStorage as a synchronous fast-cache for pages that read configs
// during render (Notifications, Equipment, etc.).

import { supabase } from '@/integrations/supabase/client';
import { withDemoAdmin } from '@/lib/demoAdminSession';
import type { SapReadDiagnostic } from '@/lib/sapReadDiagnostics';
import { trackSapRequest } from '@/lib/sapActivity';

/** Default internal middleware address (DEV). The browser never calls it; the DAM server-side gateway does. */
export const DEFAULT_MIDDLEWARE_URL = 'http://127.0.0.1:3009';

/** Same-origin DAM server-side gateway endpoints (server/sapGateway.mjs). */
export const SAP_GATEWAY_PROXY = '/api/sap/proxy';
export const SAP_GATEWAY_HEALTH = '/api/sap/health';

/** Legacy tunnel / hosted proxy addresses that must no longer receive DAM traffic. */
export const isLegacyMiddlewareUrl = (url: string) => /ngrok|onrender\.com/i.test(String(url || ''));

/** True for http(s)://127.0.0.1|localhost|[::1] addresses (what the server-side gateway accepts). */
export const isLoopbackMiddlewareUrl = (url?: string) => {
  try {
    const u = new URL(String(url || '').trim());
    return /^https?:$/.test(u.protocol) && ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname);
  } catch { return false; }
};

/** The saved internal middleware URL (display only), trailing slash removed. */
export const resolveMiddlewareBase = (url?: string) => String(url || '').trim().replace(/\/+$/, '');

let gatewayPresent: boolean | null = null;
let gatewayProbe: Promise<boolean> | null = null;
/** Whether the DAM server gateway runs behind this site (own servers). Lovable hosting returns the app page instead. */
export const detectSapGateway = (fetchImpl: typeof fetch = fetch): Promise<boolean> => {
  if (gatewayPresent !== null) return Promise.resolve(gatewayPresent);
  if (!gatewayProbe) gatewayProbe = (async () => {
    try {
      const res = await fetchImpl(`${SAP_GATEWAY_HEALTH}?probe=1`, { method: 'GET', headers: { Accept: 'application/json' } });
      const type = res.headers.get('content-type') || '';
      const json = type.includes('json') ? await res.json().catch(() => null) : null;
      gatewayPresent = !!(json && json.gateway === true);
    } catch { gatewayPresent = false; }
    return gatewayPresent;
  })();
  return gatewayProbe;
};
export const sapGatewayMode = () => gatewayPresent;
/** Test helper. */
export const setSapGatewayMode = (value: boolean | null) => { gatewayPresent = value; gatewayProbe = null; };

/** Gateway present -> same-origin /api/sap/proxy; otherwise the saved middleware (e.g. ngrok tunnel) directly, as before. Call detectSapGateway() first. */
export const resolveProxyEndpoint = (url?: string) => {
  const base = resolveMiddlewareBase(url);
  if (gatewayPresent === false && base) return `${base}/proxy`;
  return SAP_GATEWAY_PROXY;
};

/** Gateway: session token only (server adds the secret). Direct tunnel: x-proxy-secret like the original transport. */
export const sapGatewayHeaders = async (proxySecret?: string): Promise<Record<string, string>> => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (gatewayPresent === false) {
    // Free ngrok tunnels serve a browser warning page (no CORS) unless this header is sent.
    headers['ngrok-skip-browser-warning'] = 'true';
    if (proxySecret) headers['x-proxy-secret'] = proxySecret;
    return headers;
  }
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token) headers.Authorization = `Bearer ${data.session.access_token}`;
  } catch { /* gateway answers 401 */ }
  return headers;
};

export interface SapApiConfig {
  id: string;
  name: string;
  system?: string;       // SAP environment label (e.g. DEV / QAS / PRD)
  module?: string;       // Module/category tag (e.g. Common, Plant Maintenance)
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
  /** Combined JSON request payload template (single request per call). */
  bodyTemplate?: string;
  /** Optional wrapper key for the payload (e.g. "report", "CHANGE"). */
  bodyRootKey?: string;
  fields?: SapFieldMapping[];
}

/** A UI ⇄ SAP parameter mapping row defined in the Request tab. */
export interface SapFieldMapping {
  id?: string;
  uiFieldName?: string;
  sapParameter?: string;
  dataType?: string;
  required?: boolean;
}

const STORAGE_KEY = 'sap_api_configs';
const ACTIVE_SYSTEM_KEY = 'sap_active_system';
const SYSTEMS_KEY = 'sap_systems';
const MIDDLEWARE_KEY = 'sap_middleware_settings';

/* ---------------------------------------------------------------- */
/* Global SAP systems + middleware settings                          */
/* ---------------------------------------------------------------- */

export interface SapSystem {
  id: string;
  name: string;
  environment: string;   // DEV / QAS / PRD
  baseUrl: string;
  sapClient: string;
  username: string;
  password: string;
  description: string;
  isActive: boolean;
}

export interface SapMiddlewareSettings {
  id: string;
  connectionMode: string;    // Via Proxy Server / Direct
  deploymentMode: string;    // Local / Cloud
  middlewarePort: string;
  middlewareUrl: string;
  proxySecret: string;
  timeout: string;
}

export const DEFAULT_MIDDLEWARE: SapMiddlewareSettings = {
  id: '',
  connectionMode: 'Via Proxy Server',
  deploymentMode: 'Local',
  middlewarePort: '3009',
  middlewareUrl: '',
  proxySecret: '',
  timeout: '30000',
};

export const loadSapSystems = (): SapSystem[] => {
  try {
    const raw = localStorage.getItem(SYSTEMS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const saveSapSystemsCache = (systems: SapSystem[]) => {
  try { localStorage.setItem(SYSTEMS_KEY, JSON.stringify(systems)); } catch { /* ignore */ }
};

export const loadMiddlewareSettings = (): SapMiddlewareSettings => {
  try {
    const raw = localStorage.getItem(MIDDLEWARE_KEY);
    return raw ? { ...DEFAULT_MIDDLEWARE, ...JSON.parse(raw) } : { ...DEFAULT_MIDDLEWARE };
  } catch {
    return { ...DEFAULT_MIDDLEWARE };
  }
};

export const saveMiddlewareCache = (settings: SapMiddlewareSettings) => {
  try { localStorage.setItem(MIDDLEWARE_KEY, JSON.stringify(settings)); } catch { /* ignore */ }
};

type SystemRow = {
  id: string; name: string; environment: string; base_url: string; sap_client: string;
  username: string; password: string; description: string; is_active: boolean;
};

const systemRowToSystem = (r: SystemRow): SapSystem => ({
  id: r.id,
  name: r.name ?? '',
  environment: r.environment ?? '',
  baseUrl: r.base_url ?? '',
  sapClient: r.sap_client ?? '',
  username: r.username ?? '',
  password: r.password ?? '',
  description: r.description ?? '',
  isActive: !!r.is_active,
});

const readSapSystems = async (): Promise<SapSystem[]> => {
  try {
    const { data, error } = await supabase
      .from('sap_systems')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) throw error;
    const systems = (data ?? []).map(r => systemRowToSystem(r as SystemRow));
    saveSapSystemsCache(systems);
    return systems;
  } catch (e) {
    console.error('fetchSapSystems failed, using cache:', e);
    return loadSapSystems();
  }
};

export const upsertSapSystem = async (system: SapSystem): Promise<SapSystem> => {
  invalidateSapSettingsReads();
  const row = {
    id: ensureUuid(system.id),
    name: system.name ?? '',
    environment: system.environment ?? '',
    base_url: system.baseUrl ?? '',
    sap_client: system.sapClient ?? '',
    username: system.username ?? '',
    password: system.password ?? '',
    description: system.description ?? '',
    is_active: !!system.isActive,
  };
  const data = await withDemoAdmin(async () => {
    const { data, error } = await supabase
      .from('sap_systems')
      .upsert(row as any, { onConflict: 'id' })
      .select()
      .single();
    if (error) throw error;
    return data;
  });
  return systemRowToSystem(data as SystemRow);
};

export const deleteSapSystem = async (id: string): Promise<void> => {
  invalidateSapSettingsReads();
  await withDemoAdmin(async () => {
    const { error } = await supabase.from('sap_systems').delete().eq('id', id);
    if (error) throw error;
  });
  saveSapSystemsCache(loadSapSystems().filter(s => s.id !== id));
};

const readMiddlewareSettings = async (): Promise<SapMiddlewareSettings> => {
  try {
    const { data, error } = await supabase
      .from('sap_middleware_settings')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(1);
    if (error) throw error;
    const row = (data ?? [])[0] as any;
    if (!row) return loadMiddlewareSettings();
    const settings: SapMiddlewareSettings = {
      id: row.id,
      connectionMode: row.connection_mode ?? DEFAULT_MIDDLEWARE.connectionMode,
      deploymentMode: row.deployment_mode ?? DEFAULT_MIDDLEWARE.deploymentMode,
      middlewarePort: row.middleware_port ?? DEFAULT_MIDDLEWARE.middlewarePort,
      middlewareUrl: row.middleware_url ?? '',
      proxySecret: row.proxy_secret ?? '',
      timeout: row.timeout ?? DEFAULT_MIDDLEWARE.timeout,
    };
    saveMiddlewareCache(settings);
    return settings;
  } catch (e) {
    console.error('fetchMiddlewareSettings failed, using cache:', e);
    return loadMiddlewareSettings();
  }
};

export const saveMiddlewareSettings = async (settings: SapMiddlewareSettings): Promise<SapMiddlewareSettings> => {
  invalidateSapSettingsReads();
  const row = {
    id: ensureUuid(settings.id),
    connection_mode: settings.connectionMode,
    deployment_mode: settings.deploymentMode,
    middleware_port: settings.middlewarePort,
    middleware_url: settings.middlewareUrl,
    proxy_secret: settings.proxySecret,
    timeout: settings.timeout,
  };
  const data = await withDemoAdmin(async () => {
    const { data, error } = await supabase
      .from('sap_middleware_settings')
      .upsert(row as any, { onConflict: 'id' })
      .select()
      .single();
    if (error) throw error;
    return data;
  });
  const saved: SapMiddlewareSettings = { ...settings, id: (data as any).id };
  saveMiddlewareCache(saved);
  return saved;
};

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

/** The SapSystem record matching the active environment label (or the flagged active one). */
export const getActiveSapSystemRecord = (): SapSystem | undefined => {
  const systems = loadSapSystems();
  const label = getActiveSapSystem();
  return (
    (label ? systems.find(s => (s.environment || '').toUpperCase() === label.toUpperCase()) : undefined) ||
    systems.find(s => s.isActive) ||
    (systems.length === 1 ? systems[0] : undefined)
  );
};

/**
 * Merge the globally-managed SAP system + middleware settings into an endpoint
 * config. Endpoint-level values always win; blanks inherit from globals.
 */
export const isPlaceholderSapBaseUrl = (url: string | undefined) =>
  /^https?:\/\/sap-server:8000\/?$/i.test(String(url || '').trim());

export const resolveConfig = <T extends SapApiConfig>(cfg: T): T => {
  const sys = getActiveSapSystemRecord();
  const mw = loadMiddlewareSettings();
  const pick = (own: string | undefined, global: string | undefined) =>
    (own && own.trim()) ? own : (global || '');

  return {
    ...cfg,
    // The built-in sample host is a placeholder, never a real SAP server — inherit the active SAP System instead.
    // Per-API connection overrides are no longer editable; always inherit SAP System + Middleware settings.
    baseUrl: sys?.baseUrl || (isPlaceholderSapBaseUrl(cfg.baseUrl) ? '' : cfg.baseUrl) || '',
    sapClient: sys?.sapClient || cfg.sapClient || '',
    username: sys?.username || cfg.username || '',
    password: sys?.password || cfg.password || '',
    connectionMode: mw.connectionMode || cfg.connectionMode || '',
    connectionModeUrl: mw.middlewareUrl || '',
    connectionModePassword: mw.proxySecret || cfg.connectionModePassword || '',
    timeout: pick(cfg.timeout, mw.timeout),
  };
};

/* ---------------------------------------------------------------- */
/* Request payload template (single combined request per call)        */
/* ---------------------------------------------------------------- */

/** Empty default value for a mapped field, derived from its data type. */
const emptyValueForType = (dataType?: string): unknown => {
  switch ((dataType || 'String').toLowerCase()) {
    case 'integer':
    case 'decimal':
      return 0;
    case 'boolean':
      return false;
    default:
      return '';
  }
};

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const splitParameterPath = (parameter: string): string[] =>
  parameter.split('.').map(segment => segment.trim()).filter(Boolean);

const hasParameterPath = (root: Record<string, unknown>, parameter: string): boolean => {
  const segments = splitParameterPath(parameter);
  let current: unknown = root;

  for (const segment of segments) {
    const isArraySegment = segment.endsWith('[]');
    const key = isArraySegment ? segment.slice(0, -2) : segment;
    if (!isPlainObject(current) || !(key in current)) return false;
    current = current[key];
    if (isArraySegment) {
      if (!Array.isArray(current) || current.length === 0) return false;
      current = current[0];
    }
  }

  return true;
};

const setParameterPath = (root: Record<string, unknown>, parameter: string, value: unknown): void => {
  const segments = splitParameterPath(parameter);
  let current = root;

  segments.forEach((segment, index) => {
    const isLast = index === segments.length - 1;
    const isArraySegment = segment.endsWith('[]');
    const key = isArraySegment ? segment.slice(0, -2) : segment;

    if (isLast) {
      current[key] = isArraySegment ? [value] : value;
      return;
    }

    if (isArraySegment) {
      const existing = current[key];
      const first = Array.isArray(existing) && isPlainObject(existing[0]) ? existing[0] : {};
      current[key] = [first];
      current = first;
      return;
    }

    const existing = current[key];
    const next = isPlainObject(existing) ? existing : {};
    current[key] = next;
    current = next;
  });
};

const inferDataType = (value: unknown): string => {
  if (typeof value === 'boolean') return 'Boolean';
  if (typeof value === 'number') return Number.isInteger(value) ? 'Integer' : 'Decimal';
  return 'String';
};

const collectPayloadFields = (
  value: unknown,
  prefix = '',
  fields: Array<{ parameter: string; value: unknown }> = [],
  seen = new Set<string>(),
): Array<{ parameter: string; value: unknown }> => {
  if (isPlainObject(value)) {
    Object.entries(value).forEach(([key, child]) => {
      const parameter = prefix ? `${prefix}.${key}` : key;
      if (isPlainObject(child)) {
        collectPayloadFields(child, parameter, fields, seen);
      } else if (Array.isArray(child)) {
        if (child.length === 0) {
          if (!seen.has(parameter)) {
            fields.push({ parameter, value: child });
            seen.add(parameter);
          }
        } else {
          child.forEach(item => collectPayloadFields(item, `${parameter}[]`, fields, seen));
        }
      } else if (!seen.has(parameter)) {
        fields.push({ parameter, value: child });
        seen.add(parameter);
      }
    });
  } else if (prefix && !seen.has(prefix)) {
    fields.push({ parameter: prefix, value });
    seen.add(prefix);
  }
  return fields;
};

/**
 * Build the combined payload template object from the Request-tab field
 * mappings. Every mapped SAP parameter becomes one key inside the (optional)
 * root key, so all required SAP fields travel in a single request.
 * Values already present in `existing` are preserved.
 */
export const buildBodyTemplateObject = (
  fields: SapFieldMapping[],
  rootKey?: string,
  existing?: unknown,
): Record<string, unknown> => {
  const key = (rootKey || '').trim();
  const prevRoot = isPlainObject(existing)
    ? (key && isPlainObject(existing[key]) ? existing[key] as Record<string, unknown> : existing)
    : {};

  const inner: Record<string, unknown> = {};
  // Keep manually-added keys that are not (or no longer) mapped.
  Object.entries(prevRoot).forEach(([k, v]) => { if (k !== key) inner[k] = v; });

  (fields || []).forEach(f => {
    const param = (f.sapParameter || '').trim();
    if (!param) return;
    if (!hasParameterPath(inner, param)) setParameterPath(inner, param, emptyValueForType(f.dataType));
  });

  return key ? { [key]: inner } : inner;
};

/** Same as buildBodyTemplateObject but returns pretty-printed JSON. */
export const buildBodyTemplateJson = (
  fields: SapFieldMapping[],
  rootKey?: string,
  existingJson?: string,
): string => {
  let existing: unknown;
  try { existing = existingJson ? JSON.parse(existingJson) : undefined; } catch { existing = undefined; }
  return JSON.stringify(buildBodyTemplateObject(fields, rootKey, existing), null, 2);
};

/**
 * Reconcile saved field mappings with the keys in the endpoint's current JSON
 * payload. Payload keys keep their JSON order; saved metadata and fallback
 * labels are retained, and saved fields not present in the payload follow.
 */
export const reconcileFieldsWithBodyTemplate = (
  fields: SapFieldMapping[],
  bodyTemplate?: string,
  fallbackFields: SapFieldMapping[] = [],
  rootKey?: string,
): SapFieldMapping[] => {
  let parsed: unknown;
  try { parsed = bodyTemplate?.trim() ? JSON.parse(bodyTemplate) : undefined; } catch { parsed = undefined; }

  const key = (rootKey || '').trim();
  const payload = isPlainObject(parsed)
    ? (key && isPlainObject(parsed[key]) ? parsed[key] as Record<string, unknown> : parsed)
    : undefined;
  if (!payload) return fields.map(field => ({ ...field }));

  const savedByParameter = new Map<string, SapFieldMapping>();
  fields.forEach(field => {
    const parameter = (field.sapParameter || '').trim().toLowerCase();
    if (parameter && !savedByParameter.has(parameter)) savedByParameter.set(parameter, field);
  });
  const fallbackByParameter = new Map(
    fallbackFields
      .filter(field => (field.sapParameter || '').trim())
      .map(field => [(field.sapParameter || '').trim().toLowerCase(), field]),
  );

  const payloadFields = collectPayloadFields(payload);
  const reconciled: SapFieldMapping[] = payloadFields.map(({ parameter, value }, index) => {
    const lookup = parameter.toLowerCase();
    const saved = savedByParameter.get(lookup);
    const fallback = fallbackByParameter.get(lookup);
    savedByParameter.delete(lookup);
    return {
      ...fallback,
      ...saved,
      id: saved?.id || fallback?.id || `payload-${index + 1}-${parameter}`,
      uiFieldName: saved?.uiFieldName || fallback?.uiFieldName || parameter,
      sapParameter: parameter,
      dataType: saved?.dataType || fallback?.dataType || inferDataType(value),
      required: saved?.required ?? fallback?.required ?? false,
    };
  });

  fields.forEach(field => {
    const parameter = (field.sapParameter || '').trim().toLowerCase();
    if (parameter && savedByParameter.has(parameter)) {
      reconciled.push({ ...field });
      savedByParameter.delete(parameter);
    }
  });

  return reconciled;
};

/**
 * Merge caller-supplied values into an endpoint's stored payload template,
 * producing ONE request body containing every required SAP field.
 * Values are matched by SAP parameter name (root-level or inside the root key).
 * Returns `undefined` when the endpoint has no template configured, so
 * existing callers that build their own bodies are unaffected.
 */
export const buildRequestBody = (
  config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>,
  values: Record<string, unknown> = {},
): Record<string, unknown> | undefined => {
  const raw = (config.bodyTemplate || '').trim();
  if (!raw) return undefined;
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return undefined; }
  if (!isPlainObject(parsed)) return undefined;

  const key = (config.bodyRootKey || '').trim();
  const target = key && isPlainObject(parsed[key]) ? { ...(parsed[key] as Record<string, unknown>) } : { ...parsed };

  Object.entries(values).forEach(([k, v]) => {
    if (v !== undefined) target[k] = v;
  });

  return key && isPlainObject(parsed[key]) ? { ...parsed, [key]: target } : target;
};

/** Distinct system labels available (global systems first, then per-config labels). */
export const listSapSystems = (): string[] => {
  const fromSystems = loadSapSystems().map(s => (s.environment || '').trim()).filter(Boolean);
  const fromConfigs = loadSapConfigs().map(c => (c.system || '').trim()).filter(Boolean);
  return Array.from(new Set([...fromSystems, ...fromConfigs])).sort();
};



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
  module?: string | null;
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
  body_template?: string | null;
  body_root_key?: string | null;
};

const rowToConfig = (r: DbRow): SapApiConfig & { description?: string; fields?: unknown; responsePreview?: string } => ({
  id: r.id,
  name: r.name,
  system: r.system ?? '',
  module: r.module ?? '',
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
  bodyTemplate: r.body_template ?? '',
  bodyRootKey: r.body_root_key ?? '',
  testRequestBody: (r as any).test_request_body ?? '',
} as any);

const configToRow = (c: any): Omit<DbRow, 'id'> & { id: string } => ({
  id: c.id,
  name: c.name ?? '',
  system: c.system ?? '',
  module: c.module ?? '',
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
  body_template: c.bodyTemplate ?? '',
  body_root_key: c.bodyRootKey ?? '',
  test_request_body: c.testRequestBody ?? '',
} as any);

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
const readSapConfigs = async (): Promise<SapApiConfig[]> => {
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
  invalidateSapSettingsReads();
  const withUuid = { ...cfg, id: ensureUuid(cfg.id), fields: Array.isArray(cfg.fields) ? cfg.fields : [] };
  const row = configToRow(withUuid);
  const data = await withDemoAdmin(async () => {
    const { data, error } = await supabase
      .from('sap_api_configs')
      .upsert(row as any, { onConflict: 'id' })
      .select()
      .single();
    if (error) throw error;
    return data;
  });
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

/** Identity used to tell whether a default API already exists. */
export const sapConfigIdentityKey = (name: unknown, method: unknown, system: unknown) =>
  `${String(name ?? '').trim().toLowerCase()}|${String(method ?? '').trim().toUpperCase()}|${String(system ?? '').trim()}`;

/** Insert many configs (used to seed defaults on first load). */
export const bulkInsertSapConfigs = async (cfgs: any[]): Promise<void> => {
  invalidateSapSettingsReads();
  if (!cfgs.length) return;
  const rows = await withDemoAdmin(async () => {
    // Skip any default that already exists (same name, method and SAP system), so
    // repeated or overlapping seeding never stores a second copy.
    // An empty list can mean "not allowed to read yet", not "nothing saved".
    // Only add defaults when an admin session confirms what already exists.
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user?.id;
    if (!userId) throw new Error('Sign-in not ready; default APIs were not added.');
    const { data: isAdmin } = await supabase.rpc('has_role', { _user_id: userId, _role: 'admin' });
    if (!isAdmin) throw new Error('Only an admin can add default APIs.');
    const { data: existing, error: readError } = await supabase
      .from('sap_api_configs').select('name, method, system');
    if (readError) throw readError;
    const seen = new Set((existing ?? []).map((r: any) => sapConfigIdentityKey(r.name, r.method, r.system)));
    const fresh = cfgs.map(c => configToRow({ ...c, id: ensureUuid(c.id) })).filter((r: any) => {
      const key = sapConfigIdentityKey(r.name, r.method, r.system);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (fresh.length) {
      const { error } = await supabase.from('sap_api_configs').insert(fresh as any);
      if (error) throw error;
    }
    return fresh;
  });
  invalidateSapSettingsReads();
  void rows;
};

/** Delete a config from cloud + local cache. */
export const deleteSapConfig = async (id: string): Promise<void> => {
  invalidateSapSettingsReads();
  await withDemoAdmin(async () => {
    const { error } = await supabase.from('sap_api_configs').delete().eq('id', id);
    if (error) throw error;
  });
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

  const chosen = withCreds || matches[0];
  return chosen ? resolveConfig(chosen) : undefined;
};

/** Find all active configs, optionally filtered by method and the selected SAP system */
export const getActiveConfigs = (method?: string): SapApiConfig[] => {
  const configs = loadSapConfigs();
  const activeSystem = getActiveSapSystem();
  const active = configs.filter(c => c.status === 'Active' && (!method || c.method === method));
  const inSystem = activeSystem ? active.filter(c => (c.system || '') === activeSystem) : [];
  return (inSystem.length > 0 ? inSystem : active).map(resolveConfig);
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
  // Request CSRF token on bodyless GET calls only. Read-only GETs that carry a
  // JSON body (e.g. Work Order detail) must match Postman: SAP can ignore the
  // body in token-fetch mode and reply "Data is not available".
  const hasGetBody = String((config as any).bodyTemplate ?? '').trim().length > 0;
  if (config.method === 'GET' && !hasGetBody) {
    headers['X-CSRF-Token'] = 'Fetch';
  }
  return headers;
};

/**
 * Send a request through the Render proxy.
 * Uses config.connectionModeUrl as proxy base URL + /proxy
 * Uses config.connectionModePassword as x-proxy-secret
 */
const sendSapViaProxy = async (
  rawConfig: SapApiConfig,
  body?: unknown,
  options: { fetchCsrfOnRead?: boolean; onReadDiagnostic?: (diagnostic: SapReadDiagnostic) => void } = {},
): Promise<{ status: number; headers: Record<string, string>; body: string }> => {
  const config = resolveConfig(rawConfig);
  const sapUrl = buildSapUrl(config);
  const sapHeaders = buildSapHeaders(config);
  // Ordinary DAM list reads must match the working API Settings request.
  // Keep the legacy token-fetch behavior for other callers and write handshakes.
  if (config.method.toUpperCase() === 'GET' && options.fetchCsrfOnRead === false) {
    delete sapHeaders['X-CSRF-Token'];
  }

  await detectSapGateway();
  const proxyUrl = resolveProxyEndpoint(config.connectionModeUrl);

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

  if (body !== undefined) {
    proxyPayload.body = body;
  }

  const controller = new AbortController();
  // A write can include a middleware CSRF GET followed by the SAP write itself.
  const requestTimeout = (parseInt(config.timeout) || 30000) * (['POST', 'PUT', 'PATCH', 'DELETE'].includes(config.method.toUpperCase()) ? 2 : 1) + 5000;
  const timeoutId = setTimeout(() => controller.abort(), requestTimeout);
  const started = performance.now();
  const diagnostic: SapReadDiagnostic | undefined = config.method.toUpperCase() === 'GET' && options.onReadDiagnostic ? {
    requestId: crypto.randomUUID(), configId: config.id, method: 'GET',
    sapTimeoutMs: parseInt(config.timeout) || 30000, browserDeadlineMs: requestTimeout,
    elapsedMs: 0, stage: 'waiting-for-headers', outcome: 'network-error',
  } : undefined;
  try {
    const res = await fetch(proxyUrl, {
      method: 'POST',
      headers: await sapGatewayHeaders(config.connectionModePassword),
      body: JSON.stringify(proxyPayload),
      signal: controller.signal,
    });
    if (diagnostic) {
      diagnostic.headersAfterMs = Math.round(performance.now() - started);
      diagnostic.proxyStatus = res.status;
      diagnostic.stage = 'reading-response';
    }

    console.log('🔌 Proxy Raw Response:', {
      status: res.status,
      statusText: res.statusText,
    });

    if (!res.ok) {
      const errorText = await res.text();
      if (diagnostic) { diagnostic.stage = 'completed'; diagnostic.outcome = 'proxy-error'; }
      console.error('🔌 Proxy HTTP Error status:', res.status);
      return {
        status: res.status,
        headers: {},
        body: errorText || `HTTP ${res.status}: ${res.statusText}`
      };
    }

    const jsonResponse = await res.json();
    if (diagnostic) {
      const status = typeof jsonResponse?.status === 'number' && Object.prototype.hasOwnProperty.call(jsonResponse, 'body') ? jsonResponse.status : res.status;
      diagnostic.sapStatus = status;
      diagnostic.stage = 'completed';
      diagnostic.outcome = status >= 200 && status < 300 ? 'success' : 'sap-error';
    }
    // Ensure the response has the expected structure
    if (typeof jsonResponse === 'object' && jsonResponse !== null) {
      const isEnvelope = Object.prototype.hasOwnProperty.call(jsonResponse, 'body') && typeof jsonResponse.status === 'number';
      return {
        status: isEnvelope ? jsonResponse.status : res.status,
        headers: isEnvelope ? jsonResponse.headers || {} : {},
        body: isEnvelope
          ? typeof jsonResponse.body === 'string' ? jsonResponse.body : jsonResponse.body == null ? '' : JSON.stringify(jsonResponse.body)
          : JSON.stringify(jsonResponse)
      };
    } else {
      return {
        status: res.status,
        headers: {},
        body: JSON.stringify(jsonResponse)
      };
    }
  } catch (error) {
    if (diagnostic) diagnostic.outcome = controller.signal.aborted ? 'browser-timeout' : error instanceof SyntaxError ? 'invalid-response' : 'network-error';
    console.error('🔌 Proxy Request Failed:', error);
    return {
      status: controller.signal.aborted ? 504 : 500,
      headers: {},
      body: controller.signal.aborted
        ? ['POST', 'PUT', 'PATCH', 'DELETE'].includes(config.method.toUpperCase())
          ? 'Middleware/SAP request timed out. The write outcome may be unconfirmed.'
          : 'Middleware/SAP read request timed out. No data was returned; retry to reload.'
        : `Network Error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  } finally {
    clearTimeout(timeoutId);
    if (diagnostic) {
      diagnostic.elapsedMs = Math.round(performance.now() - started);
      // Diagnostic consumers must never alter the SAP request outcome.
      try { options.onReadDiagnostic?.({ ...diagnostic }); } catch { /* diagnostics only */ }
    }
  }
};

// Observe the complete response lifecycle without altering transport or error handling.
// Settings reads started together share one request, and a read within
// SETTINGS_READ_REUSE_MS is reused; every settings write clears this cache.
const SETTINGS_READ_REUSE_MS = 3000;
type SharedRead = { promise: Promise<unknown>; at: number; done: boolean };
const sharedReads = new Map<string, SharedRead>();
export const invalidateSapSettingsReads = () => { sharedReads.clear(); };
const sharedRead = <T,>(key: string, read: () => Promise<T>): Promise<T> => {
  const hit = sharedReads.get(key);
  if (hit && (!hit.done || Date.now() - hit.at < SETTINGS_READ_REUSE_MS)) return hit.promise as Promise<T>;
  const entry: SharedRead = { promise: Promise.resolve(), at: Date.now(), done: false };
  entry.promise = trackSapRequest(read).then(
    (value) => { entry.done = true; entry.at = Date.now(); return value; },
    (error) => { if (sharedReads.get(key) === entry) sharedReads.delete(key); throw error; },
  );
  sharedReads.set(key, entry);
  return entry.promise as Promise<T>;
};
const copyResult = <T,>(value: T): T => (Array.isArray(value) ? ([...value] as T) : value && typeof value === 'object' ? ({ ...value } as T) : value);
export const fetchSapSystems = () => sharedRead('systems', readSapSystems).then(copyResult);
export const fetchMiddlewareSettings = () => sharedRead('middleware', readMiddlewareSettings).then(copyResult);
export const fetchSapConfigs = () => sharedRead('configs', readSapConfigs).then(copyResult);
export const callSapViaProxy = (...args: Parameters<typeof sendSapViaProxy>) =>
  trackSapRequest(() => sendSapViaProxy(...args), args[0].method.toUpperCase() === 'GET' ? 'read' : 'write');
/** Same transport; F4 lookups use it so their own popup spinner shows instead of the full-screen overlay. */
export const callSapViaProxySilent = (...args: Parameters<typeof sendSapViaProxy>) =>
  trackSapRequest(() => sendSapViaProxy(...args), 'silent');

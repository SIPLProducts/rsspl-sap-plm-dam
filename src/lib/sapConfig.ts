// Shared SAP API configuration store (persisted in localStorage)
// Used by SAP Integration page to save configs and by other pages to read them.

export const RENDER_PROXY_URL = 'https://mb21sapapis.onrender.com/proxy';

export interface SapApiConfig {
  id: string;
  name: string;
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

/** Find the active config matching a keyword in name, endpoint, or description */
export const findActiveConfig = (keyword: string, method?: string): SapApiConfig | undefined => {
  const configs = loadSapConfigs();
  const searchTerm = keyword.toLowerCase();
  
  return configs.find(c => {
    if (c.status !== 'Active') return false;
    if (method && c.method !== method) return false;
    
    const matchesName = c.name.toLowerCase().includes(searchTerm);
    const matchesEndpoint = c.endpointPath.toLowerCase().includes(searchTerm);
    
    return matchesName || matchesEndpoint;
  });
};

/** Find all active configs, optionally filtered by method */
export const getActiveConfigs = (method?: string): SapApiConfig[] => {
  const configs = loadSapConfigs();
  return configs.filter(c => c.status === 'Active' && (!method || c.method === method));
};

/** Build full SAP URL from a config */
export const buildSapUrl = (config: SapApiConfig): string => {
  return `${config.baseUrl.replace(/\/$/, '')}${config.endpointPath}`;
};

/** Build SAP request headers (e.g. Basic Auth) */
export const buildSapHeaders = (config: SapApiConfig): Record<string, string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
  if (config.authType === 'Basic Auth' && config.username && config.password) {
    headers['Authorization'] = `Basic ${btoa(`${config.username}:${config.password}`)}`;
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

  const proxyPayload: Record<string, unknown> = {
    url: sapUrl,
    method: config.method,
    headers: sapHeaders,
    timeout: parseInt(config.timeout) || 30000,
  };

  if (body && ['POST', 'PUT', 'PATCH'].includes(config.method)) {
    proxyPayload.body = body;
  }

  const res = await fetch(proxyUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-proxy-secret': config.connectionModePassword || '',
    },
    body: JSON.stringify(proxyPayload),
  });

  return res.json();
};

// Shared SAP API configuration store
// Persisted to Lovable Cloud (Supabase table `sap_api_configs`) and mirrored
// to localStorage as a synchronous fast-cache for pages that read configs
// during render (Notifications, Equipment, etc.).

import { supabase } from '@/integrations/supabase/client';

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

/** Find the active config matching a keyword in name, endpoint, or description.
 *  Prefers configs that have credentials configured over those without. */
export const findActiveConfig = (keyword: string, method?: string): SapApiConfig | undefined => {
  const configs = loadSapConfigs();
  const searchTerm = keyword.toLowerCase();
  
  const matches = configs.filter(c => {
    if (c.status !== 'Active') return false;
    if (method && c.method !== method) return false;
    
    const matchesName = c.name.toLowerCase().includes(searchTerm);
    const matchesEndpoint = c.endpointPath.toLowerCase().includes(searchTerm);
    
    return matchesName || matchesEndpoint;
  });

  // Prefer configs that have credentials filled in
  const withCreds = matches.find(c => 
    (c.username && c.password) || c.connectionModePassword
  );

  console.log(`🔍 findActiveConfig('${keyword}', '${method}'): ${matches.length} matches, withCreds=${!!withCreds}`,
    matches.map(c => ({ id: c.id, name: c.name, hasAuth: !!(c.username && c.password), hasSecret: !!c.connectionModePassword }))
  );

  return withCreds || matches[0];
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
export const buildSapHeaders = (config: SapApiConfig & { _csrfToken?: string }): Record<string, string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
  if (config.authType === 'Basic Auth' && config.username && config.password) {
    headers['Authorization'] = `Basic ${btoa(`${config.username}:${config.password}`)}`;
  }
  // Include CSRF token for write operations (SAP requires this)
  if ((config as any)._csrfToken) {
    headers['X-CSRF-Token'] = (config as any)._csrfToken;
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

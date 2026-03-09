// Shared SAP API configuration store (persisted in localStorage)
// Used by SAP Integration page to save configs and by other pages to read them.

export interface SapApiConfig {
  id: string;
  name: string;
  baseUrl: string;
  endpointPath: string;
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

/** Find the active config matching a name (e.g. "Create Notification") */
export const findActiveConfig = (name: string): SapApiConfig | undefined => {
  const configs = loadSapConfigs();
  return configs.find(c => c.status === 'Active' && c.name.toLowerCase().includes(name.toLowerCase()));
};

/** Build full URL from a config */
export const buildApiUrl = (config: SapApiConfig): string => {
  const base = config.connectionModeUrl || config.baseUrl;
  return `${base.replace(/\/$/, '')}${config.endpointPath}`;
};

import type { SapApiConfig } from './sapConfig';
import { isSapLoginEndpoint, loginTemplateAction } from './sapLoginEndpoint';

const user = { user: '', first_name: '', last_name: '', plants: [{ werks: '' }], roles: [{ werks: '', role: '' }], email: '', contact: '', password: '', zconfpswd: '', status: 'ACTIVE' };
const role = { ROLE: '', ROLE_DES: '', ACTIVITY: [{ ACTIVITY: '' }] };
// SAP ABAP confirmed this shared endpoint for Login and User Management.
const make = (name: string, method: string, body?: unknown, endpointPath = '/pr/login/login?sap-client=300'): SapApiConfig => ({
  id: `um-${name.toLowerCase().replace(/\W+/g, '-')}`, name, module: 'User Management',
  endpointPath, method, status: 'Active', baseUrl: '', authType: 'Basic Auth', sapClient: '',
  username: '', password: '', connectionMode: '', connectionModeUrl: '', connectionModePassword: '',
  timeout: '30000', fields: [], bodyRootKey: '', bodyTemplate: body === undefined ? '' : JSON.stringify(body, null, 2),
});
export const USER_MANAGEMENT_CONFIGS: SapApiConfig[] = [
  make('Login API', 'POST', { LOGIN: { USER: '', PASSWORD: '' } }),
  make('Display Users', 'GET'),
  make('Create User', 'POST', { create: user }),
  make('Edit User', 'POST', { edit: user }),
  make('Delete User', 'POST', { DELETE: { USER: '' } }),
  make('Create Roles In User Management', 'PUT', { CREATE: role }),
  make('Edit Role In User Management', 'PUT', { EDIT: role }),
  make('Delete Role', 'PUT', { DELETE: { ROLE: '' } }),
  // This is the documented Plant F4 address; do not infer a new DAM plant endpoint.
  make('Plant F4 In User Creation', 'GET', undefined, '/pr/pr_attachments/approval?sap-client=300'),
];

/** Preserve saved names, custom templates, legacy endpoints and intentionally disabled APIs. */
export function missingUserManagementConfigs(existing: SapApiConfig[]): SapApiConfig[] {
  return USER_MANAGEMENT_CONFIGS.filter(defaultConfig => !existing.some(c => {
    if ((c.method || '').toUpperCase() !== defaultConfig.method) return false;
    if ((c.name || '').trim().toLowerCase() === defaultConfig.name.toLowerCase()) return true;
    if (defaultConfig.name === 'Plant F4 In User Creation') return /\/(?:dam|pr)\/pr_attachments\/approval\/?(?:\?|$)/i.test((c.endpointPath || '').trim());
    if (!isSapLoginEndpoint(c.endpointPath || '')) return false;
    return defaultConfig.method === 'GET' || loginTemplateAction(c) === loginTemplateAction(defaultConfig);
  }));
}

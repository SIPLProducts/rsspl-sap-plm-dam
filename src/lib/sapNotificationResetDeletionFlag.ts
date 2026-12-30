import { callSapViaProxy, getActiveConfigs, type SapApiConfig } from '@/lib/sapConfig';
import { getSapSession } from '@/lib/sapLogin';

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const field = (row: Record<string, unknown>, name: string) =>
  Object.entries(row).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
const sameId = (value: unknown) => String(value ?? '').trim().replace(/^0+/, '');

export function selectNotificationResetDeletionFlagConfig(configs = getActiveConfigs('PUT'), selectedId?: string): SapApiConfig | undefined {
  const matches = configs.filter(config => config.status === 'Active' && config.method.toUpperCase() === 'PUT'
    && /notification/i.test(`${config.name} ${config.endpointPath}`)
    // A card named for another action is never a Reset candidate, even with a copied body.
    && (/reset/i.test(config.name) || !/release|postpone|complet|set[\s_-]*delet/i.test(config.name)));
  const actionOf = (config: SapApiConfig): string | undefined => {
    try { return String(field(record(JSON.parse(config.bodyTemplate || '{}')), 'ACTION') ?? '').trim().toUpperCase(); }
    catch { return undefined; }
  };
  const dedicated = matches.filter(config => actionOf(config) === 'RESET_DELETE_FLAG');
  if (dedicated.length === 1) return dedicated[0];
  if (dedicated.length > 1 && selectedId) { const chosen = dedicated.find(config => config.id === selectedId); if (chosen) return chosen; throw new Error('The selected API is no longer active. Close and reopen the dialog. No request was sent.'); }
  if (dedicated.length > 1) throw new Error('Multiple Reset Deletion Flag APIs are active. Keep one active for the selected SAP system.');
  // Never borrow a dedicated Postpone, Set, or other action API.
  const generic = matches.filter(config => actionOf(config) === '');
  const changes = generic.filter(config => /change notification/i.test(config.name));
  if (changes.length === 1) return changes[0];
  if (changes.length > 1 || generic.length > 1) throw new Error('Multiple Notification PUT APIs are active. Configure a Reset Deletion Flag API with ACTION RESET_DELETE_FLAG.');
  return generic[0];
}

const currentNotificationResetDeletionFlagUser = (): string => {
  const user = getSapSession()?.user;
  return typeof user === 'string' ? user.trim() : '';
};
const requireNotificationResetDeletionFlagUser = () => {
  const user = currentNotificationResetDeletionFlagUser();
  if (!user) throw new Error('Sign in with your SAP account before resetting a Notification deletion flag.');
  return user;
};

export function buildNotificationResetDeletionFlagPayload(notificationNumber: string, userId = '') {
  const number = notificationNumber.trim();
  if (!/^\d{1,12}$/.test(number) || !sameId(number)) throw new Error('Select a valid SAP notification number.');
  const user = userId.trim();
  if (!user) throw new Error('Sign in with your SAP account before resetting a Notification deletion flag.');
  return { ACTION: 'RESET_DELETE_FLAG', QMNUM: number.padStart(12, '0'), ZUSER_ID: user };
}

export async function callResetNotificationDeletionFlag(config: SapApiConfig, notificationNumber: string) {
  if (config.method.toUpperCase() !== 'PUT') throw new Error('Reset Deletion Flag requires a configured PUT API.');
  const body = buildNotificationResetDeletionFlagPayload(notificationNumber, requireNotificationResetDeletionFlagUser());
  const csrf = await callSapViaProxy({ ...config, method: 'GET', bodyTemplate: '' });
  const token = String(field(csrf.headers, 'x-csrf-token') ?? '').trim();
  if (csrf.status < 200 || csrf.status >= 300 || !token || token.toLowerCase() === 'required') {
    throw new Error('SAP authorization token could not be fetched. No Reset Deletion Flag request was sent.');
  }
  const cookies = field(csrf.headers, 'set-cookie');
  const cookie = (Array.isArray(cookies) ? cookies : cookies ? [cookies] : [])
    .map(value => String(value).split(';')[0]).join('; ');
  const writeConfig = { ...config, method: 'PUT', _csrfToken: token, _csrfCookie: cookie };
  const response = await callSapViaProxy(writeConfig, body);
  let parsed: unknown = response.body;
  try { parsed = JSON.parse(response.body); } catch { /* Keep SAP non-JSON errors visible. */ }
  const data = record(parsed);
  const status = field(data, 'status');
  const success = response.status >= 200 && response.status < 300
    && (status === true || String(status).trim().toUpperCase() === 'TRUE')
    && String(field(data, 'action')).trim().toUpperCase() === body.ACTION
    && sameId(field(data, 'notificationNumber')) === sameId(body.QMNUM);
  const sapMessage = String(field(data, 'message') ?? '').trim();
  const message = success ? sapMessage || 'SAP confirmed Reset Deletion Flag.'
    : response.status >= 500 ? (sapMessage || `Reset Deletion Flag outcome is unconfirmed. Refresh and check SAP before submitting again.`)
    : (sapMessage || `SAP did not confirm Reset Deletion Flag for the selected notification.`);
  return { success, message, data: parsed, httpStatus: response.status };
}
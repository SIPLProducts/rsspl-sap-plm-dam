import { callSapViaProxy, getActiveConfigs, type SapApiConfig } from '@/lib/sapConfig';
import { getSapSession } from '@/lib/sapLogin';

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const field = (row: Record<string, unknown>, name: string) =>
  Object.entries(row).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
const sameId = (value: unknown) => String(value ?? '').trim().replace(/^0+/, '');

export function selectNotificationPostponeConfig(configs = getActiveConfigs('PUT'), selectedId?: string): SapApiConfig | undefined {
  const matches = configs.filter(config => config.status === 'Active' && config.method.toUpperCase() === 'PUT'
    && /notification/i.test(`${config.name} ${config.endpointPath}`));
  const dedicated = matches.filter(config => {
    try { return field(record(JSON.parse(config.bodyTemplate || '{}')), 'ACTION') === 'POSTPONE'; }
    catch { return false; }
  });
  if (dedicated.length === 1) return dedicated[0];
  if (dedicated.length > 1 && selectedId) { const chosen = dedicated.find(config => config.id === selectedId); if (chosen) return chosen; throw new Error('The selected API is no longer active. Close and reopen the dialog. No request was sent.'); }
  if (dedicated.length > 1) throw new Error('Multiple Postpone APIs are active. Keep one active for the selected SAP system.');
  const changes = matches.filter(config => /change notification/i.test(config.name));
  if (changes.length === 1) return changes[0];
  if (matches.length === 1) return matches[0];
  if (matches.length > 1) throw new Error('Multiple Notification PUT APIs are active. Configure a Postpone API with ACTION POSTPONE.');
  return undefined;
}

const currentNotificationPostponeUser = (): string => {
  const user = getSapSession()?.user;
  return typeof user === 'string' ? user.trim() : '';
};
const requireNotificationPostponeUser = () => {
  const user = currentNotificationPostponeUser();
  if (!user) throw new Error('Sign in with your SAP account before postponing a Notification.');
  return user;
};

export function buildPostponeNotificationPayload(notificationNumber: string, userId = '') {
  const number = notificationNumber.trim();
  if (!/^\d{1,12}$/.test(number) || !sameId(number)) throw new Error('Select a valid SAP notification number.');
  const user = userId.trim();
  if (!user) throw new Error('Sign in with your SAP account before postponing a Notification.');
  return { ACTION: 'POSTPONE', QMNUM: number.padStart(12, '0'), ZUSER_ID: user };
}

export async function callPostponeNotification(config: SapApiConfig, notificationNumber: string) {
  if (config.method.toUpperCase() !== 'PUT') throw new Error('Postpone requires a configured PUT API.');
  const body = buildPostponeNotificationPayload(notificationNumber, requireNotificationPostponeUser());
  const csrf = await callSapViaProxy({ ...config, method: 'GET', bodyTemplate: '' });
  const token = field(csrf.headers, 'x-csrf-token');
  if (csrf.status < 200 || csrf.status >= 300 || !token || String(token).toLowerCase() === 'required') {
    throw new Error('SAP authorization token could not be fetched. No Postpone request was sent.');
  }
  const cookies = field(csrf.headers, 'set-cookie');
  const cookie = (Array.isArray(cookies) ? cookies : cookies ? [cookies] : [])
    .map(value => String(value).split(';')[0]).join('; ');
  const writeConfig = { ...config, method: 'PUT', _csrfToken: String(token), _csrfCookie: cookie };
  const response = await callSapViaProxy(writeConfig, body);
  let parsed: unknown = response.body;
  try { parsed = JSON.parse(response.body); } catch { /* Preserve non-JSON failures for display. */ }
  const data = record(parsed);
  const status = field(data, 'status');
  const success = response.status >= 200 && response.status < 300
    && (status === true || String(status).toUpperCase() === 'TRUE')
    && String(field(data, 'action')).toUpperCase() === 'POSTPONE'
    && sameId(field(data, 'notificationNumber')) === sameId(body.QMNUM);
  const message = String(field(data, 'message') || (success ? 'SAP confirmed Postpone.' :
    response.status >= 500 ? 'Postpone outcome is unconfirmed. Refresh and check SAP before submitting again.' :
    'SAP did not confirm Postpone for the selected notification.'));
  return { success, message, data: parsed, httpStatus: response.status };
}
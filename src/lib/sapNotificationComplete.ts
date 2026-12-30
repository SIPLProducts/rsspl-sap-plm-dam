import { callSapViaProxy, getActiveConfigs, type SapApiConfig } from '@/lib/sapConfig';
import { getSapSession } from '@/lib/sapLogin';

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const field = (row: Record<string, unknown>, name: string) =>
  Object.entries(row).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
const sameId = (value: unknown) => String(value ?? '').trim().replace(/^0+/, '');

export function selectNotificationCompleteConfig(configs = getActiveConfigs('PUT'), selectedId?: string): SapApiConfig | undefined {
  const matches = configs.filter(config => config.status === 'Active' && config.method.toUpperCase() === 'PUT'
    && /notification/i.test(`${config.name} ${config.endpointPath}`));
  const actionOf = (config: SapApiConfig): string | undefined => {
    try { return String(field(record(JSON.parse(config.bodyTemplate || '{}')), 'ACTION') ?? '').trim().toUpperCase(); }
    catch { return undefined; }
  };
  const dedicated = matches.filter(config => actionOf(config) === 'COMPLETE');
  if (dedicated.length === 1) return dedicated[0];
  if (dedicated.length > 1 && selectedId) { const chosen = dedicated.find(config => config.id === selectedId); if (chosen) return chosen; throw new Error('The selected API is no longer active. Close and reopen the dialog. No request was sent.'); }
  if (dedicated.length > 1) throw new Error('Multiple Complete APIs are active. Keep one active for the selected SAP system.');
  // Never borrow a dedicated Postpone, Set, or other action API.
  const generic = matches.filter(config => actionOf(config) === '');
  const changes = generic.filter(config => /change notification/i.test(config.name));
  if (changes.length === 1) return changes[0];
  if (changes.length > 1 || generic.length > 1) throw new Error('Multiple Notification PUT APIs are active. Configure a Complete API with ACTION COMPLETE.');
  return generic[0];
}

export type NotificationCompleteReference = { refDate: string; refTime: string };
const pad2 = (n: number) => String(n).padStart(2, '0');
export function currentCompleteReference(now = new Date()): NotificationCompleteReference {
  return { refDate: `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}`, refTime: `${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}` };
}
export function isValidCompleteReference(ref?: Partial<NotificationCompleteReference>): ref is NotificationCompleteReference {
  const d = String(ref?.refDate ?? ''), t = String(ref?.refTime ?? '');
  if (!/^\d{8}$/.test(d) || !/^\d{6}$/.test(t)) return false;
  const date = new Date(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8));
  return date.getMonth() === +d.slice(4, 6) - 1 && date.getDate() === +d.slice(6, 8)
    && +t.slice(0, 2) < 24 && +t.slice(2, 4) < 60 && +t.slice(4, 6) < 60;
}

const currentNotificationCompleteUser = (): string => {
  const user = getSapSession()?.user;
  return typeof user === 'string' ? user.trim() : '';
};
const requireNotificationCompleteUser = () => {
  const user = currentNotificationCompleteUser();
  if (!user) throw new Error('Sign in with your SAP account before completing a Notification.');
  return user;
};

export function buildNotificationCompletePayload(notificationNumber: string, reference: NotificationCompleteReference = currentCompleteReference(), userId = '') {
  const number = notificationNumber.trim();
  if (!/^\d{1,12}$/.test(number) || !sameId(number)) throw new Error('Select a valid SAP notification number.');
  if (!isValidCompleteReference(reference)) throw new Error('Enter a valid Reference date and time. No Complete request was sent.');
  const user = userId.trim();
  if (!user) throw new Error('Sign in with your SAP account before completing a Notification.');
  return { ACTION: 'COMPLETE', QMNUM: number.padStart(12, '0'), REFDATE: reference.refDate, REFTIME: reference.refTime, ZUSER_ID: user };
}

export async function callCompleteNotification(config: SapApiConfig, notificationNumber: string, reference?: NotificationCompleteReference) {
  if (config.method.toUpperCase() !== 'PUT') throw new Error('Complete requires a configured PUT API.');
  const body = buildNotificationCompletePayload(notificationNumber, reference, requireNotificationCompleteUser());
  const csrf = await callSapViaProxy({ ...config, method: 'GET', bodyTemplate: '' });
  const token = String(field(csrf.headers, 'x-csrf-token') ?? '').trim();
  if (csrf.status < 200 || csrf.status >= 300 || !token || token.toLowerCase() === 'required') {
    throw new Error('SAP authorization token could not be fetched. No Complete request was sent.');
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
  const message = success ? sapMessage || 'SAP confirmed Complete.'
    : response.status >= 500 ? (sapMessage || `Complete outcome is unconfirmed. Refresh and check SAP before submitting again.`)
    : (sapMessage || `SAP did not confirm Complete for the selected notification.`);
  return { success, message, data: parsed, httpStatus: response.status };
}
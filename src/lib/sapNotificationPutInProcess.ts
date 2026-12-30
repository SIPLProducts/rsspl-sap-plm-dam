import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';
import { getSapSession } from '@/lib/sapLogin';
import { chooseNotificationReleaseConfig, getNotificationReleaseConfigs, notificationReleaseActionOf } from '@/lib/sapNotificationReleaseConfig';

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const field = (row: Record<string, unknown>, name: string) =>
  Object.entries(row).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
const sameId = (value: unknown) => String(value ?? '').trim().replace(/^0+/, '');

export function getNotificationPutInProcessConfigs(configs?: SapApiConfig[]): SapApiConfig[] {
  return getNotificationReleaseConfigs('PUT_IN_PROCESS', configs);
}

export function selectNotificationPutInProcessConfig(configs?: SapApiConfig[], selectedId?: string): SapApiConfig | undefined {
  return chooseNotificationReleaseConfig(getNotificationPutInProcessConfigs(configs), selectedId);
}

const currentNotificationReleaseUser = (): string => {
  const user = getSapSession()?.user;
  return typeof user === 'string' ? user.trim() : '';
};
const requireNotificationReleaseUser = () => {
  const user = currentNotificationReleaseUser();
  if (!user) throw new Error('Sign in with your SAP account before releasing a Notification.');
  return user;
};

export function buildNotificationPutInProcessPayload(notificationNumber: string, userId: string) {
  const number = notificationNumber.trim();
  if (!/^\d{1,12}$/.test(number) || !sameId(number)) throw new Error('Select a valid SAP notification number.');
  const user = userId.trim();
  if (!user) throw new Error('Sign in with your SAP account before releasing a Notification.');
  return { ACTION: 'PUT_IN_PROCESS', QMNUM: number.padStart(12, '0'), ZUSER_ID: user };
}

export async function callPutNotificationInProcess(config: SapApiConfig, notificationNumber: string) {
  if (config.method.toUpperCase() !== 'PUT') throw new Error('Put in Process requires a configured PUT API.');
  const configuredAction = notificationReleaseActionOf(config);
  if (configuredAction === undefined || (configuredAction && configuredAction !== 'PUT_IN_PROCESS')) throw new Error('The selected API does not support Notification Release. No request was sent.');
  const body = buildNotificationPutInProcessPayload(notificationNumber, requireNotificationReleaseUser());
  const csrf = await callSapViaProxy({ ...config, method: 'GET', bodyTemplate: '' });
  const token = String(field(csrf.headers, 'x-csrf-token') ?? '').trim();
  if (csrf.status < 200 || csrf.status >= 300 || !token || token.toLowerCase() === 'required') {
    throw new Error('SAP authorization token could not be fetched. No Put in Process request was sent.');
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
  const message = success ? sapMessage || 'SAP confirmed Put in Process.'
    : response.status >= 500 ? (sapMessage || `Put in Process outcome is unconfirmed. Refresh and check SAP before submitting again.`)
    : (sapMessage || `SAP did not confirm Put in Process for the selected notification.`);
  return { success, message, data: parsed, httpStatus: response.status };
}
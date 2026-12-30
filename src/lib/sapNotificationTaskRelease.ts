import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';
import { getSapSession } from '@/lib/sapLogin';
import { chooseNotificationReleaseConfig, getNotificationReleaseConfigs, notificationReleaseActionOf } from '@/lib/sapNotificationReleaseConfig';

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const field = (row: Record<string, unknown>, name: string) =>
  Object.entries(row).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
const sameId = (value: unknown) => String(value ?? '').trim().replace(/^0+/, '');

export function getNotificationTaskReleaseConfigs(configs?: SapApiConfig[]): SapApiConfig[] {
  return getNotificationReleaseConfigs('TASK_RELEASE', configs);
}

export function selectNotificationTaskReleaseConfig(configs?: SapApiConfig[], selectedId?: string): SapApiConfig | undefined {
  return chooseNotificationReleaseConfig(getNotificationTaskReleaseConfigs(configs), selectedId);
}

const currentNotificationTaskReleaseUser = (): string => {
  const user = getSapSession()?.user;
  return typeof user === 'string' ? user.trim() : '';
};
const requireNotificationTaskReleaseUser = () => {
  const user = currentNotificationTaskReleaseUser();
  if (!user) throw new Error('Sign in with your SAP account before releasing a task.');
  return user;
};

export function buildNotificationTaskReleasePayload(notificationNumber: string, taskSortNumber: string, itemSortNumber: string, userId = '') {
  const number = notificationNumber.trim();
  if (!/^\d{1,12}$/.test(number) || !sameId(number)) throw new Error('Select a valid SAP notification number.');
  const task = taskSortNumber.trim();
  if (!/^\d{1,4}$/.test(task) || !sameId(task)) throw new Error('Select a valid SAP task number.');
  const item = String(itemSortNumber ?? '').trim();
  if (!/^\d{1,4}$/.test(item) || !sameId(item)) throw new Error('Select a task with a valid SAP item number.');
  const user = userId.trim();
  if (!user) throw new Error('Sign in with your SAP account before releasing a task.');
  return { ACTION: 'TASK_RELEASE', QMNUM: number.padStart(12, '0'), ZUSER_ID: user, TASKS: [{ ITEM_SORT_NO: item, TASK_SORT_NO: task }] };
}

export async function callReleaseNotificationTask(config: SapApiConfig, notificationNumber: string, taskSortNumber: string, itemSortNumber: string) {
  if (config.method.toUpperCase() !== 'PUT') throw new Error('Task Release requires a configured PUT API.');
  const configuredAction = notificationReleaseActionOf(config);
  if (configuredAction === undefined || (configuredAction && configuredAction !== 'TASK_RELEASE')) throw new Error('The selected API does not support Task Release. No request was sent.');
  const body = buildNotificationTaskReleasePayload(notificationNumber, taskSortNumber, itemSortNumber, requireNotificationTaskReleaseUser());
  const csrf = await callSapViaProxy({ ...config, method: 'GET', bodyTemplate: '' });
  const token = String(field(csrf.headers, 'x-csrf-token') ?? '').trim();
  if (csrf.status < 200 || csrf.status >= 300 || !token || token.toLowerCase() === 'required') {
    throw new Error('SAP authorization token could not be fetched. No Task Release request was sent.');
  }
  const cookies = field(csrf.headers, 'set-cookie');
  const cookie = (Array.isArray(cookies) ? cookies : cookies ? [cookies] : [])
    .map(value => String(value).split(';')[0]).join('; ');
  const writeConfig = { ...config, method: 'PUT', _csrfToken: token, _csrfCookie: cookie };
  const response = await callSapViaProxy(writeConfig, body);
  let parsed: unknown = response.body;
  try { parsed = JSON.parse(response.body); } catch { /* Keep SAP non-JSON errors visible. */ }
  const data = record(Array.isArray(parsed) ? parsed[0] : parsed);
  const status = field(data, 'status');
  const success = response.status >= 200 && response.status < 300
    && (status === true || String(status).trim().toUpperCase() === 'TRUE')
    && String(field(data, 'action')).trim().toUpperCase() === body.ACTION
    && sameId(field(data, 'notificationNumber')) === sameId(body.QMNUM)
    && sameId(field(data, 'taskSortNo')) === sameId(body.TASKS[0].TASK_SORT_NO);
  const sapMessage = String(field(data, 'message') ?? '').trim();
  const message = success ? sapMessage || 'SAP confirmed Task Release.'
    : response.status >= 500 ? (sapMessage || `Task Release outcome is unconfirmed. Refresh and check SAP before submitting again.`)
    : (sapMessage || `SAP did not confirm Task Release for the selected notification.`);
  return { success, message, data: parsed, httpStatus: response.status };
}

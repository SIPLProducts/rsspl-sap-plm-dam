import { callSapViaProxy, getActiveConfigs, type SapApiConfig } from '@/lib/sapConfig';
import { getSapSession } from '@/lib/sapLogin';

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const field = (row: Record<string, unknown>, name: string) =>
  Object.entries(row).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
const sameId = (value: unknown) => String(value ?? '').trim().replace(/^0+/, '');

export function selectNotificationTaskCompleteConfig(configs = getActiveConfigs('PUT')): SapApiConfig | undefined {
  const matches = configs.filter(config => config.status === 'Active' && config.method.toUpperCase() === 'PUT'
    && /notification/i.test(`${config.name} ${config.endpointPath}`));
  const actionOf = (config: SapApiConfig): string | undefined => {
    try { return String(field(record(JSON.parse(config.bodyTemplate || '{}')), 'ACTION') ?? '').trim().toUpperCase(); }
    catch { return undefined; }
  };
  const dedicated = matches.filter(config => actionOf(config) === 'TASK_COMPLETE' && !/task[\s_-]*release/i.test(config.name));
  if (dedicated.length === 1) return dedicated[0];
  // A card named for Task Complete is used even if its sample ACTION was miscopied.
  const misnamed = matches.filter(config => /task[\s_-]*complet/i.test(config.name) && actionOf(config) !== 'TASK_COMPLETE');
  if (!dedicated.length && misnamed.length === 1) return misnamed[0];
  if (dedicated.length > 1) throw new Error('Multiple Task Complete APIs are active. Keep one active for the selected SAP system.');
  // Never borrow a dedicated Postpone, Set, or other action API.
  const generic = matches.filter(config => actionOf(config) === '' && !/task[\s_-]*release/i.test(config.name));
  const named = generic.filter(config => /task[\s_-]*complet/i.test(config.name));
  if (named.length === 1) return named[0];
  if (named.length > 1) throw new Error('Multiple Task Complete APIs are active. Keep one active for the selected SAP system.');
  const changes = generic.filter(config => /change notification/i.test(config.name));
  if (changes.length === 1) return changes[0];
  if (changes.length > 1 || generic.length > 1) throw new Error('Multiple Notification PUT APIs are active. Configure a Task Complete API with ACTION COMPLETE.');
  return generic[0];
}

const currentNotificationTaskCompleteUser = (): string => {
  const user = getSapSession()?.user;
  return typeof user === 'string' ? user.trim() : '';
};
const requireNotificationTaskCompleteUser = () => {
  const user = currentNotificationTaskCompleteUser();
  if (!user) throw new Error('Sign in with your SAP account before completing a task.');
  return user;
};

export function buildNotificationTaskCompletePayload(notificationNumber: string, taskSortNumber: string, itemSortNumber: string, userId = '') {
  const number = notificationNumber.trim();
  if (!/^\d{1,12}$/.test(number) || !sameId(number)) throw new Error('Select a valid SAP notification number.');
  const task = taskSortNumber.trim();
  if (!/^\d{1,4}$/.test(task) || !sameId(task)) throw new Error('Select a valid SAP task number.');
  const item = String(itemSortNumber ?? '').trim();
  if (!/^\d{1,4}$/.test(item) || !sameId(item)) throw new Error('Select a task with a valid SAP item number.');
  const user = userId.trim();
  if (!user) throw new Error('Sign in with your SAP account before completing a task.');
  return { ACTION: 'TASK_COMPLETE', QMNUM: number.padStart(12, '0'), ZUSER_ID: user, TASKS: [{ ITEM_SORT_NO: item, TASK_SORT_NO: task }] };
}

export async function callCompleteNotificationTask(config: SapApiConfig, notificationNumber: string, taskSortNumber: string, itemSortNumber: string) {
  if (config.method.toUpperCase() !== 'PUT') throw new Error('Task Complete requires a configured PUT API.');
  const body = buildNotificationTaskCompletePayload(notificationNumber, taskSortNumber, itemSortNumber, requireNotificationTaskCompleteUser());
  const csrf = await callSapViaProxy({ ...config, method: 'GET', bodyTemplate: '' });
  const token = String(field(csrf.headers, 'x-csrf-token') ?? '').trim();
  if (csrf.status < 200 || csrf.status >= 300 || !token || token.toLowerCase() === 'required') {
    throw new Error('SAP authorization token could not be fetched. No Task Complete request was sent.');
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
  const message = success ? sapMessage || 'SAP confirmed Task Complete.'
    : response.status >= 500 ? (sapMessage || `Task Complete outcome is unconfirmed. Refresh and check SAP before submitting again.`)
    : (sapMessage || `SAP did not confirm Task Complete for the selected notification.`);
  return { success, message, data: parsed, httpStatus: response.status };
}
export function notificationTaskSortNumber(value: unknown): string | undefined {
  const entry = Object.entries(record(value)).find(([key]) => key.replace(/_/g, '').toLowerCase() === 'tasksortno')?.[1];
  return typeof entry === 'string' || typeof entry === 'number' ? String(entry).trim() || undefined : undefined;
}

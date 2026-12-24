import { getSapSession } from '@/lib/sapLogin';
import { trackSapRequest } from '@/lib/sapActivity';
import { callSapViaProxySilent as callSapViaProxy, getActiveConfigs, type SapApiConfig } from '@/lib/sapConfig';

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const field = (row: Record<string, unknown>, name: string) =>
  Object.entries(row).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
const sameId = (value: unknown) => String(value ?? '').trim().replace(/^0+/, '');
const template = (config: SapApiConfig): Record<string, unknown> => {
  try { return record(JSON.parse(config.bodyTemplate || '{}')); } catch { return {}; }
};

/** Detail fetch = active PUT to *\/notification/notification whose template has QMNUM and no ACTION. */
export function pickNotificationFetchConfig(configs: SapApiConfig[] = getActiveConfigs('PUT')): SapApiConfig | undefined {
  return configs.find(config => config.status === 'Active'
    && String(config.method).toUpperCase() === 'PUT'
    && /\/notification\/notification(\?|$)/i.test(String(config.endpointPath || '').trim())
    && field(template(config), 'QMNUM') !== undefined
    && field(template(config), 'ACTION') === undefined);
}

export const currentFetchNotificationUser = (): string => {
  const user = getSapSession()?.user;
  return typeof user === 'string' ? user.trim() : '';
};
const requireFetchUser = () => {
  const user = currentFetchNotificationUser();
  if (!user) throw new Error('Sign in with your SAP account before fetching a Notification.');
  return user;
};
const withFetchUser = (body: unknown, user: string): Record<string, unknown> => ({
  ...Object.fromEntries(Object.entries(record(body)).filter(([key]) => key.toUpperCase() !== 'ZUSER_ID')),
  ZUSER_ID: user,
});

export function buildNotificationFetchBody(config: SapApiConfig, notificationNumber: string): Record<string, unknown> {
  const body = template(config);
  const key = Object.keys(body).find(k => k.toLowerCase() === 'qmnum') || 'QMNUM';
  const digits = String(notificationNumber).trim();
  body[key] = /^\d+$/.test(digits) ? digits.padStart(12, '0') : digits;
  return withFetchUser(body, currentFetchNotificationUser());
}

const snake = (key: string) => key.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase();
const ARRAY_KEYS: Record<string, string> = { ITEMS: 'ITEMS', ITEM: 'ITEMS', CAUSE: 'CAUSE', CAUSES: 'CAUSE', TASK: 'TASK', TASKS: 'TASK', ACTIVITY: 'ACTIVITY', ACTIVITIES: 'ACTIVITY' };
const normValue = (value: unknown): unknown => {
  if (typeof value !== 'string') return value;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.replace(/-/g, '');
  if (/^\d{2}:\d{2}:\d{2}$/.test(value)) return value.replace(/:/g, '');
  return value;
};
const normRow = (row: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(row).map(([k, v]) => [snake(k), normValue(v)]));

/** Returns the single header row (with child arrays) for the opened notification, or null. */
export function parseNotificationFetchReply(payload: unknown, notificationNumber: string): Record<string, unknown> | null {
  const envelope = record(payload);
  const rows = Array.isArray(payload) ? payload
    : Array.isArray(envelope.data) ? envelope.data : Object.keys(envelope).length ? [envelope] : [];
  const match = rows.map(record).find(row => sameId(field(row, 'qmnum') ?? field(row, 'notificationNumber')) === sameId(notificationNumber));
  if (!match || !sameId(notificationNumber)) return null;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(match)) {
    const upper = snake(key);
    if (Array.isArray(value)) out[ARRAY_KEYS[upper] || upper] = value.map(child => normRow(record(child)));
    else out[upper] = normValue(value);
  }
  out.QMNUM = String(field(match, 'qmnum') ?? notificationNumber);
  return out;
}

/** Shared raw Fetch transport also used by API Settings; never modifies the supplied body. */
export async function callNotificationFetch(config: SapApiConfig, payload: unknown) {
  requireFetchUser();
  return trackSapRequest(async () => {
    const csrf = await callSapViaProxy({ ...config, method: 'GET', bodyTemplate: '' });
    const token = field(record(csrf.headers), 'x-csrf-token');
    const cookies = field(record(csrf.headers), 'set-cookie');
    const cookie = (Array.isArray(cookies) ? cookies : cookies ? [cookies] : []).map(v => String(v).split(';')[0]).join('; ');
    return callSapViaProxy({ ...config, method: 'PUT', _csrfToken: token ? String(token) : undefined, _csrfCookie: cookie } as SapApiConfig,
      withFetchUser(payload, requireFetchUser()));
  }, 'read');
}

export async function fetchNotificationDetail(config: SapApiConfig, notificationNumber: string) {
  const response = await callNotificationFetch(config, buildNotificationFetchBody(config, notificationNumber));
  if (response.status < 200 || response.status >= 300) return { row: null, reason: `Fetch Notification returned ${response.status}.` };
  let parsed: unknown;
  try { parsed = JSON.parse(response.body); } catch { return { row: null, reason: 'Fetch Notification response could not be parsed.' }; }
  const row = parseNotificationFetchReply(parsed, notificationNumber);
  return { row, reason: row ? '' : `Notification ${notificationNumber} not found in SAP.` };
}

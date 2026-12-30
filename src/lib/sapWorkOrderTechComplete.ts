import { buildRequestBody, callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveConfigs, getActiveSapSystem, type SapApiConfig } from '@/lib/sapConfig';
import { isValidCompleteReference, type NotificationCompleteReference } from '@/lib/sapNotificationComplete';
import { getSapSession } from '@/lib/sapLogin';

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const keyFor = (value: Record<string, unknown>, key: string) =>
  Object.keys(value).find(candidate => candidate.toUpperCase() === key.toUpperCase());

const parseTemplate = (config: Pick<SapApiConfig, 'bodyTemplate'>): Record<string, unknown> => {
  try {
    const parsed = JSON.parse(config.bodyTemplate || '');
    return record(parsed);
  } catch {
    return {};
  }
};

const currentWorkOrderTechCompleteUser = () => {
  const user = getSapSession()?.user;
  return typeof user === 'string' ? user.trim() : '';
};

const requireWorkOrderTechCompleteUser = () => {
  const user = currentWorkOrderTechCompleteUser();
  if (!user) throw new Error('Sign in with your SAP account before technically completing a Work Order.');
  return user;
};

/** The Technical Completion API shares the /dam/workorder/order endpoint with the Work Order
 *  Change PUT (CHANGE template), so it is identified by the `TECHCOMPLETED` root key in its configured body. */
export const selectWorkOrderTechCompleteConfig = (configs: SapApiConfig[], system: string): SapApiConfig | undefined => {
  const candidates = configs.filter(config =>
    config.status === 'Active'
    && config.method.toUpperCase() === 'PUT'
    && /\/dam\/workorder\/order/i.test(config.endpointPath || '')
    && Boolean(keyFor(parseTemplate(config), 'TECHCOMPLETED'))
    && (!system || !config.system || config.system === system));
  return candidates[0];
};

export type WorkOrderTechCompleteInput = {
  orderNumber: string;
  notificationNumber: string;
  reference: NotificationCompleteReference;
};

export const buildWorkOrderTechCompletePayload = (config: SapApiConfig, input: WorkOrderTechCompleteInput, userId = '') => {
  const order = input.orderNumber.trim();
  const notification = input.notificationNumber.trim();
  if (!order) throw new Error('Select a Work Order first');
  if (!notification) throw new Error('The selected Work Order has no Notification Number. No Technical Completion request was sent.');
  if (!isValidCompleteReference(input.reference)) throw new Error('Enter a valid Reference Date and Reference Time. No Technical Completion request was sent.');
  const payload = buildRequestBody(config);
  const root = record(payload);
  const techKey = keyFor(root, 'TECHCOMPLETED');
  const tech = techKey ? record(root[techKey]) : {};
  if (!techKey) throw new Error('The Work Order Technical Completion API must configure TECHCOMPLETED.AUFNR in its request body');
  const values = {
    AUFNR: order,
    TECO_REF_DATE: input.reference.refDate,
    TECO_REF_TIME: input.reference.refTime,
    QMNUM: notification,
    ZUSER_ID: userId.trim(),
  };
  for (const [name, value] of Object.entries(values)) tech[keyFor(tech, name) || name] = value;
  return { ...root, [techKey]: tech };
};

export type WorkOrderTechCompleteBusinessResult = {
  success: boolean;
  failed: boolean;
  message: string;
  number: string;
  status: string;
};

export const getSapWorkOrderTechCompleteBusinessResult = (body: unknown): WorkOrderTechCompleteBusinessResult => {
  let parsed: unknown = body;
  if (typeof parsed === 'string') {
    try { parsed = JSON.parse(parsed); } catch { parsed = (parsed as string).trim(); }
  }
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && 'body' in parsed) {
    const inner = (parsed as Record<string, unknown>).body;
    try { parsed = typeof inner === 'string' ? JSON.parse(inner) : inner; } catch { parsed = inner; }
  }
  const rows = (Array.isArray(parsed) ? parsed : [parsed]).filter((row): row is Record<string, unknown> =>
    Boolean(row) && typeof row === 'object' && !Array.isArray(row));
  const messageOf = (row: Record<string, unknown>) => String(row[keyFor(row, 'MSGTXT') || keyFor(row, 'MESSAGE') || ''] ?? '').trim();
  const failedRow = rows.find(row => {
    const status = String(row[keyFor(row, 'STATUS') || ''] ?? '').toUpperCase();
    const number = String(row[keyFor(row, 'NUMBER') || ''] ?? '').trim();
    return status === 'FALSE' || (number !== '' && number !== '200') || Boolean(row.error);
  });
  const selected = failedRow || rows.find(row => messageOf(row)) || {};
  const fallback = typeof parsed === 'string' ? parsed.replace(/^"|"$/g, '').trim() : '';
  const message = messageOf(selected) || fallback;
  const number = String(selected[keyFor(selected, 'NUMBER') || ''] ?? '').trim();
  const status = String(selected[keyFor(selected, 'STATUS') || ''] ?? '').toUpperCase();
  return {
    message,
    number,
    status,
    failed: Boolean(failedRow) || /error|failed|not completed|not available/i.test(message),
    success: !failedRow && (status === 'TRUE' || number === '200'),
  };
};

export const technicallyCompleteWorkOrder = async (input: WorkOrderTechCompleteInput) => {
  const user = requireWorkOrderTechCompleteUser();
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = selectWorkOrderTechCompleteConfig(getActiveConfigs('PUT'), getActiveSapSystem());
  if (!config) throw new Error('No active Work Order Technical Completion PUT API is configured for this SAP system');
  const result = await callSapViaProxy(config, buildWorkOrderTechCompletePayload(config, input, user));
  if (result.status < 200 || result.status >= 300) {
    throw new Error(result.body || `Work Order Technical Completion failed (${result.status})`);
  }
  return getSapWorkOrderTechCompleteBusinessResult(result.body);
};

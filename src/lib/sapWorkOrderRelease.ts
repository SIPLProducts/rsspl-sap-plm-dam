import { buildRequestBody, callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveConfigs, getActiveSapSystem, type SapApiConfig } from '@/lib/sapConfig';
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

/** The Release API shares the /dam/workorder/order endpoint with the Equipment (AUTO) and
 *  Control Key (KEY) lookups, so it is identified by the `release` root key in its configured body. */
export const selectWorkOrderReleaseConfig = (configs: SapApiConfig[], system: string): SapApiConfig | undefined => {
  const candidates = configs.filter(config =>
    config.status === 'Active'
    && config.method.toUpperCase() === 'POST'
    && /\/dam\/workorder\/order/i.test(config.endpointPath || '')
    && Boolean(keyFor(parseTemplate(config), 'RELEASE'))
    && (!system || !config.system || config.system === system));
  return candidates[0];
};

const currentWorkOrderReleaseUser = () => {
  const user = getSapSession()?.user;
  return typeof user === 'string' ? user.trim() : '';
};

const requireWorkOrderReleaseUser = () => {
  const user = currentWorkOrderReleaseUser();
  if (!user) throw new Error('Sign in with your SAP account before releasing a Work Order.');
  return user;
};

export const buildWorkOrderReleasePayload = (config: SapApiConfig, orderNumber: string, userId = '') => {
  const order = orderNumber.trim();
  if (!order) throw new Error('Select a Work Order first');
  const payload = buildRequestBody(config);
  const root = record(payload);
  const releaseKey = keyFor(root, 'RELEASE');
  const release = releaseKey ? record(root[releaseKey]) : {};
  const orderKey = keyFor(release, 'AUFNR');
  if (!releaseKey || !orderKey) throw new Error('The Work Order Release API must configure release.aufnr in its request body');
  const userKey = keyFor(release, 'ZUSER_ID') || 'ZUSER_ID';
  release[orderKey] = order;
  release[userKey] = userId.trim();
  return { ...root, [releaseKey]: release };
};

export type WorkOrderReleaseBusinessResult = {
  success: boolean;
  failed: boolean;
  message: string;
  number: string;
  status: string;
};

export const getSapWorkOrderReleaseBusinessResult = (body: unknown): WorkOrderReleaseBusinessResult => {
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
    failed: Boolean(failedRow) || /error|failed|not released|not available/i.test(message),
    success: !failedRow && (status === 'TRUE' || number === '200'),
  };
};

export const releaseWorkOrder = async (orderNumber: string) => {
  const user = requireWorkOrderReleaseUser();
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = selectWorkOrderReleaseConfig(getActiveConfigs('POST'), getActiveSapSystem());
  if (!config) throw new Error('No active Work Order Release POST API is configured for this SAP system');
  const result = await callSapViaProxy(config, buildWorkOrderReleasePayload(config, orderNumber, user));
  if (result.status < 200 || result.status >= 300) {
    throw new Error(result.body || `Work Order Release failed (${result.status})`);
  }
  return getSapWorkOrderReleaseBusinessResult(result.body);
};

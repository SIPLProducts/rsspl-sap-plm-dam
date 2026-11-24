import {
  buildRequestBody,
  callSapViaProxy,
  fetchMiddlewareSettings,
  fetchSapConfigs,
  fetchSapSystems,
  getActiveConfigs,
  type SapApiConfig,
} from '@/lib/sapConfig';
import { parseSapBody } from '@/lib/sapNotificationChange';

const asRecord = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const matchingKey = (target: Record<string, unknown>, incomingKey: string) =>
  Object.keys(target).find(key => key.toLowerCase() === incomingKey.toLowerCase());

export const buildNotificationTechnicalObjectFetchPayload = (
  config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>,
  values: { EQUNR: string; TPLNR: string },
) => {
  const template = buildRequestBody(config);
  const rootKey = String(config.bodyRootKey || '').trim();
  const root = asRecord(template);
  const configured = rootKey ? asRecord(root[rootKey]) : root;
  if (!Object.keys(configured).length) throw new Error('Equipment Fetch in Notification has no configured request payload');

  const payload = clone(configured);
  const overlays: Record<string, unknown> = {
    ACTION: 'FETCH', FETCH_TYPE: 'TECHNICAL_OBJECT', EQUNR: values.EQUNR.trim(), TPLNR: values.TPLNR.trim(),
  };
  Object.entries(overlays).forEach(([key, value]) => {
    const configuredKey = matchingKey(payload, key);
    if (configuredKey) payload[configuredKey] = value;
  });
  return rootKey ? { ...root, [rootKey]: payload } : payload;
};

const responseRecords = (value: unknown): Record<string, unknown>[] => {
  if (Array.isArray(value)) return value.flatMap(responseRecords);
  const record = asRecord(value);
  if (!Object.keys(record).length) return [];
  return [record, ...Object.values(record).flatMap(responseRecords)];
};

const RESPONSE_FIELDS = ['TPLNR', 'TPLNR_DESCRIPTION', 'EQUNR', 'EQUNR_DESCRIPTION', 'IWERK', 'SWERK', 'BUKRS', 'INGRP', 'GEWRK'] as const;
export type NotificationTechnicalObject = Partial<Record<typeof RESPONSE_FIELDS[number], string>>;

export const normalizeNotificationTechnicalObjectResponse = (body: unknown): {
  values: NotificationTechnicalObject;
  message: string;
} => {
  const records = responseRecords(parseSapBody(body));
  const statusRecord = records.find(record => matchingKey(record, 'STATUS')) || records[0] || {};
  const statusKey = matchingKey(statusRecord, 'STATUS');
  const messageKey = matchingKey(statusRecord, 'MESSAGE') || matchingKey(statusRecord, 'MSGTXT');
  const status = statusKey ? String(statusRecord[statusKey] ?? '').trim().toUpperCase() : '';
  const message = messageKey ? String(statusRecord[messageKey] ?? '').trim() : '';
  if (status === 'FALSE') throw new Error(message || 'SAP could not fetch the technical object');

  const dataRecord = records.find(record => RESPONSE_FIELDS.some(field => Boolean(matchingKey(record, field))));
  if (!dataRecord) throw new Error(message || 'SAP returned no technical object data');

  const values: NotificationTechnicalObject = {};
  RESPONSE_FIELDS.forEach(field => {
    const key = matchingKey(dataRecord, field);
    if (key) values[field] = String(dataRecord[key] ?? '').trim();
  });
  return { values, message };
};

export type NotificationTechnicalObjectLookup = 'equipment' | 'functionalLocation';

export const findNotificationTechnicalObjectFetchConfig = (
  lookup: NotificationTechnicalObjectLookup,
  configs = getActiveConfigs('POST'),
): SapApiConfig | undefined => {
  if (lookup === 'functionalLocation') {
    return configs.find(config => /^functional(?:\s+location)?\s+fetch\s+in\s+notification$/i.test(config.name.trim()))
      || configs.find(config => /notification/i.test(config.name) && /functional(?:\s+location)?/i.test(config.name) && /fetch/i.test(config.name));
  }
  return configs.find(config => /^equipment\s+fetch\s+in\s+notification$/i.test(config.name.trim()))
    || configs.find(config => /notification/i.test(config.name) && /(equipment|technical object)/i.test(config.name) && /fetch/i.test(config.name));
};

export const fetchNotificationTechnicalObject = async (
  values: { EQUNR: string; TPLNR: string },
  lookup: NotificationTechnicalObjectLookup = 'equipment',
) => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = findNotificationTechnicalObjectFetchConfig(lookup);
  const label = lookup === 'functionalLocation' ? 'Functional Fetch in Notification' : 'Equipment Fetch in Notification';
  if (!config) throw new Error(`No active ${label} POST API is configured`);
  const result = await callSapViaProxy(
    { ...config, method: 'POST' },
    buildNotificationTechnicalObjectFetchPayload(config, values),
  );
  if (result.status < 200 || result.status >= 300) throw new Error(result.body || `Equipment fetch failed — ${result.status}`);
  return normalizeNotificationTechnicalObjectResponse(result.body);
};
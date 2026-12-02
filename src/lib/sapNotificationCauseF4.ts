import {
  buildRequestBody,
  callSapViaProxySilent as callSapViaProxy,
  fetchMiddlewareSettings,
  fetchSapConfigs,
  fetchSapSystems,
  getActiveConfigs,
  type SapApiConfig,
} from '@/lib/sapConfig';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const normalizedKey = (value: string) => value.replace(/[_\s-]/g, '').toLowerCase();
const matchingKey = (record: Record<string, unknown>, wanted: string) =>
  Object.keys(record).find(key => normalizedKey(key) === normalizedKey(wanted));
const valueFor = (record: Record<string, unknown>, wanted: string) => {
  const key = matchingKey(record, wanted);
  return key ? record[key] : undefined;
};
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

export interface NotificationCauseCodeOption {
  code: string;
  text: string;
}

export interface NotificationCauseGroupOption {
  value: string;
  text: string;
  codes: NotificationCauseCodeOption[];
}

export interface NotificationCauseF4Result {
  groups: NotificationCauseGroupOption[];
  targetFields: {
    groupField: string;
    codeField: string;
    codeTextField: string;
  };
  message: string;
}

export type NotificationF4Field = 'CAUSE' | 'TASK' | 'DAMAGE' | 'ACTIVITY' | 'OBJECT_PART';

export const notificationF4Targets = (field: NotificationF4Field) => ({
  groupField: field === 'OBJECT_PART' ? 'OTGRP' : field === 'DAMAGE' ? 'FEGRP' : field === 'ACTIVITY' ? 'ACT_CODEGRP' : `${field}_CODEGRP`,
  codeField: field === 'OBJECT_PART' ? 'OTEIL' : field === 'DAMAGE' ? 'FECOD' : field === 'ACTIVITY' ? 'ACT_CODE' : `${field}_CODE`,
  codeTextField: field === 'OBJECT_PART' ? 'ITEM_CODE_TEXT' : field === 'ACTIVITY' ? 'ACT_CODE_TEXT' : `${field}_CODE_TEXT`,
});

/** Update only the selected row's SAP target fields, retaining all other metadata. */
export const updateNotificationF4Row = <T extends Record<string, string | number>>(
  row: T,
  lookup: NotificationCauseF4Result,
  selection: 'group' | 'code',
  value: string,
): T => {
  const targets = lookup.targetFields;
  const groupKey = matchingKey(row, targets.groupField) || targets.groupField;
  const codeKey = matchingKey(row, targets.codeField) || targets.codeField;
  const textKey = matchingKey(row, targets.codeTextField) || targets.codeTextField;
  const overlay = (values: Record<string, string>): T => {
    const next: Record<string, string | number> = { ...row, ...values };
    Object.keys(row).forEach(key => {
      const selectedKey = matchingKey(values, key);
      if (selectedKey) next[key] = values[selectedKey];
    });
    return next as T;
  };
  if (selection === 'group') return overlay({ [groupKey]: value, [codeKey]: '', [textKey]: '' });
  const code = lookup.groups.find(group => group.value === String(row[groupKey] ?? ''))?.codes.find(option => option.code === value);
  return overlay({ [codeKey]: value, [textKey]: code?.text || '' });
};

export const buildNotificationCauseF4Payload = (
  config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>,
  notificationType: string,
  field: NotificationF4Field = 'CAUSE',
) => {
  const template = buildRequestBody(config);
  const rootKey = String(config.bodyRootKey || '').trim();
  const root = isRecord(template) ? clone(template) : {};
  const configured = rootKey && isRecord(root[rootKey]) ? clone(root[rootKey]) : clone(root);
  const overlays: Record<string, string> = {
    ACTION: 'FETCH',
    FETCH_TYPE: 'F4',
    FIELD: field,
    QMART: notificationType.trim(),
  };

  Object.entries(overlays).forEach(([key, value]) => {
    const configuredKey = matchingKey(configured, key);
    configured[configuredKey || key] = value;
  });

  return rootKey ? { ...root, [rootKey]: configured } : configured;
};

export const normalizeNotificationCauseF4Response = (body: unknown, field: NotificationF4Field = 'CAUSE'): NotificationCauseF4Result => {
  const label = field === 'OBJECT_PART' ? 'Object Part' : field === 'DAMAGE' ? 'Damage' : field === 'TASK' ? 'Task' : field === 'ACTIVITY' ? 'Activity' : 'Cause';
  let parsed = body;
  if (typeof body === 'string') {
    try {
      parsed = JSON.parse(body);
    } catch {
      throw new Error(`Notification ${label} F4 API returned invalid JSON`);
    }
  }
  if (!isRecord(parsed)) throw new Error(`Notification ${label} F4 API returned no data`);

  const status = String(valueFor(parsed, 'status') ?? '').trim().toUpperCase();
  const message = String(valueFor(parsed, 'message') ?? '').trim();
  if (status === 'FALSE') throw new Error(message || `SAP could not fetch ${label} values`);

  const target = isRecord(valueFor(parsed, 'targetFields'))
    ? valueFor(parsed, 'targetFields') as Record<string, unknown>
    : {};
  const defaults = notificationF4Targets(field);
  const targetFields = {
    groupField: String(valueFor(target, 'groupField') || defaults.groupField).trim(),
    codeField: String(valueFor(target, 'codeField') || defaults.codeField).trim(),
    codeTextField: String(valueFor(target, 'codeTextField') || defaults.codeTextField).trim(),
  };

  const rawGroups = valueFor(parsed, 'groups');
  const groups: NotificationCauseGroupOption[] = [];
  if (Array.isArray(rawGroups)) {
    rawGroups.forEach(item => {
      if (!isRecord(item)) return;
      const value = String(valueFor(item, 'codeGroup') ?? '').trim();
      if (!value || groups.some(group => group.value === value)) return;
      const rawCodes = valueFor(item, 'codes');
      const codes: NotificationCauseCodeOption[] = [];
      if (Array.isArray(rawCodes)) {
        rawCodes.forEach(rawCode => {
          if (!isRecord(rawCode)) return;
          const code = String(valueFor(rawCode, 'code') ?? '').trim();
          if (!code || codes.some(option => option.code === code)) return;
          codes.push({ code, text: String(valueFor(rawCode, 'codeText') ?? '').trim() });
        });
      }
      groups.push({ value, text: String(valueFor(item, 'codeGroupText') ?? '').trim(), codes });
    });
  }

  return { groups, targetFields, message };
};

export const findNotificationCauseF4Config = (
  configs = getActiveConfigs('POST'),
  field: NotificationF4Field = 'CAUSE',
): SapApiConfig | undefined =>
  configs.find(config => /notification/i.test(config.name) && new RegExp(field, 'i').test(config.name) && /f4|fetch|lookup/i.test(config.name))
  || configs.find(config => {
    const template = String(config.bodyTemplate || '');
    return /notification/i.test(`${config.name} ${config.endpointPath}`)
      && /FETCH_TYPE/i.test(template)
      && new RegExp(`"FIELD"\\s*:\\s*"${field}"`, 'i').test(template);
  })
  || configs.find(config => /create\s+notification/i.test(config.name))
  || configs.find(config => /\/dam\/notification\/notification/i.test(config.endpointPath));

export const fetchNotificationCauseF4 = async (notificationType: string, field: NotificationF4Field = 'CAUSE') => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = findNotificationCauseF4Config(getActiveConfigs('POST'), field);
  if (!config) throw new Error(`No active Notification ${field === 'OBJECT_PART' ? 'Object Part' : field === 'DAMAGE' ? 'Damage' : field === 'TASK' ? 'Task' : field === 'ACTIVITY' ? 'Activity' : 'Cause'} F4 POST API is configured`);
  const result = await callSapViaProxy(
    { ...config, method: 'POST' },
    buildNotificationCauseF4Payload(config, notificationType, field),
  );
  if (result.status < 200 || result.status >= 300) {
    throw new Error(result.body || `Notification ${field} F4 failed — ${result.status}`);
  }
  return normalizeNotificationCauseF4Response(result.body, field);
};
/** Prevent Activity selections from being silently omitted by a configured save contract. */
export const validateNotificationActivityContract = (
  config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>,
  rows: Record<string, string | number>[],
  targets = notificationF4Targets('ACTIVITY'),
): string => {
  if (!rows.length) return '';
  const root = buildRequestBody(config);
  if (!isRecord(root)) return 'The configured save body must include the ACTIVITY collection and its target fields.';
  const rootKey = config.bodyRootKey || matchingKey(root, 'CHANGE');
  const body = rootKey && isRecord(root[rootKey]) ? root[rootKey] : root;
  const activityKey = matchingKey(body, 'ACTIVITY');
  const configuredRows = activityKey ? body[activityKey] : undefined;
  const rowTemplate = Array.isArray(configuredRows) ? configuredRows[0] : undefined;
  if (!isRecord(rowTemplate)) return 'The configured save body must include an ACTIVITY row template before saving Activity values.';
  const missing = Object.values(targets).filter(key => !matchingKey(rowTemplate, key));
  return missing.length ? `The configured ACTIVITY row is missing target fields: ${missing.join(', ')}. Update the save body template before saving.` : '';
};

/** Block silently dropping selected Object Part values from a configured Items contract. */
export const validateNotificationObjectPartContract = (
  config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>,
  rows: Record<string, string | number>[],
  targets = notificationF4Targets('OBJECT_PART'),
): string => {
  const selected = rows.some(row => Object.values(targets).some(key => String(valueFor(row, key) ?? '').trim()));
  if (!selected) return '';
  const root = buildRequestBody(config);
  if (!isRecord(root)) return 'The configured save body must include ITEMS and its Object Part target fields.';
  const rootKey = config.bodyRootKey || matchingKey(root, 'CHANGE');
  const body = rootKey && isRecord(root[rootKey]) ? root[rootKey] : root;
  const itemsKey = matchingKey(body, 'ITEMS');
  const configuredRows = itemsKey ? body[itemsKey] : undefined;
  const rowTemplate = Array.isArray(configuredRows) ? configuredRows[0] : undefined;
  if (!isRecord(rowTemplate)) return 'The configured save body must include an ITEMS row template before saving Object Part values.';
  // SAP's Change contract carries only group/code in ITEMS; it derives the description itself.
  const missing = [targets.groupField, targets.codeField].filter(key => !matchingKey(rowTemplate, key));
  return missing.length ? `The configured ITEMS row is missing Object Part target fields: ${missing.join(', ')}. Update the save body template before saving.` : '';
};

/** Description of the selected code in a group, used to auto-fill Object Part Item Text (FETXT). */
export const f4CodeText = (lookup: { groups: { value: string; codes?: { code: string; text: string }[] }[] } | null | undefined, group: string, code: string) =>
  lookup?.groups.find(g => g.value === group)?.codes?.find(c => c.code === code)?.text || '';

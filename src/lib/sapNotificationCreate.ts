import { buildRequestBody, callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';
import { parseSapBody, withNotificationMappedRowValues } from '@/lib/sapNotificationChange';
import { getSapSession } from '@/lib/sapLogin';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };
export const CREATE_NOTIFICATION_TEMPLATE_KEY = 'sap_create_notification_working_payload';

export const CREATE_NOTIFICATION_SAMPLE_PAYLOAD = {
  ACTION: '', QMART: '', QMTXT: '', TPLNR: '', EQUNR: '', INGRP: '', IWERK: '', GEWRK: '', SWERK: '',
  MSAUS: '', BUKRS: '', QMNAM: '', PRIOK: '', USER_RESPONSIBLE: '', QMDAT: '', MZEIT: '', STRMN: '', LTRMN: '',
  DESSTTIME: '', DESENDTM: '', AUSVN: '', STRMLFNTIME: '', ENDMLFNDATE: '', ENDMLFNTIME: '',
  LONG_TEXT: '', EFFECT: '', REVISION: '',
  ITEMS: [{ QLFDPOS: '', DAMAGE_ITEM_SORT: '', OTGRP: '', OTEIL: '', ITEM_CODE_TEXT: '', FEGRP: '', FECOD: '', DAMAGE_CODE_TEXT: '', FETXT: '' }],
  CAUSE: [{ ITEM_SORT_NO: '', CAUSE_SORT_NO: '', CAUSE_CODEGRP: '', CAUSE_CODE: '', CAUSE_CODE_TEXT: '' }],
  TASK: [{ TASK_SORT_NO: '', ITEM_SORT_NO: '', TASK_CODEGRP: '', TASK_CODE: '', TASK_CODE_TEXT: '', TASK_STATUS: '' }],
  ACTIVITY: [{ ITEM_SORT_NO: '', ACT_SORT_NO: '', ACT_CODEGRP: '', ACT_CODE: '', ACT_CODE_TEXT: '' }],
};

const asRecord = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
export const currentCreateNotificationUser = () => {
  const user = getSapSession()?.user;
  return typeof user === 'string' ? user.trim() : '';
};

/** Only the Create header identifies the SAP user; collections stay unchanged. */
const withCreateNotificationUser = (payload: unknown, rootKey: string, user: string) => {
  const root = asRecord(payload);
  const header = rootKey ? asRecord(root[rootKey]) : root;
  const body = Object.fromEntries(Object.entries(header).filter(([key]) => key === 'ZUSER_ID' || key.toUpperCase() !== 'ZUSER_ID'));
  body.ZUSER_ID = user;
  return rootKey ? { ...root, [rootKey]: body } : body;
};
const compactDate = (value: unknown) => String(value ?? '').trim().replace(/[^0-9]/g, '').slice(0, 8);
const compactTime = (value: unknown) => {
  const digits = String(value ?? '').trim().replace(/[^0-9]/g, '');
  return digits ? digits.padEnd(6, '0').slice(0, 6) : '';
};
const DATE_KEYS = new Set(['QMDAT', 'STRMN', 'LTRMN', 'AUSVN', 'ENDMLFNDATE', 'ENDMLFENDATE']);
const TIME_KEYS = new Set(['MZEIT', 'DESSTTIME', 'DESENDTM', 'DESSENDTM', 'STRMLFNTIME', 'ENDMLFNTIME', 'AUZTV']);

export const toSapDate = compactDate;
export const toSapTime = compactTime;

const formatLeaf = (key: string, value: unknown) => {
  const normalized = key.toUpperCase();
  if (DATE_KEYS.has(normalized)) return compactDate(value);
  if (TIME_KEYS.has(normalized)) return compactTime(value);
  return typeof value === 'string' ? value.trim() : value;
};

const matchingKey = (target: Record<string, unknown>, incomingKey: string) =>
  Object.keys(target).find(key => key.toLowerCase() === incomingKey.toLowerCase());

/** Row shape only: configured sample row values must never reach SAP. */
const blankShape = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.length ? [blankShape(value[0])] : [];
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, blankShape(v)]));
  return typeof value === 'string' ? '' : value;
};

const overlayConfigured = (template: unknown, edits: unknown, key = ''): unknown => {
  if (Array.isArray(template)) {
    if (!Array.isArray(edits) || !edits.length) return template.length ? [blankShape(template[0])] : [];
    return edits.map(row => withNotificationMappedRowValues(asRecord(overlayConfigured(template[0] ?? {}, row)), asRecord(row), key));
  }
  if (template !== null && typeof template === 'object') {
    const result = clone(asRecord(template));
    const source = asRecord(edits);
    // Collections without screen rows send only the blank configured row shape.
    Object.keys(result).forEach(k => { if (Array.isArray(result[k]) && !Object.keys(source).some(i => i.toLowerCase() === k.toLowerCase())) result[k] = overlayConfigured(result[k], undefined, k); });
    Object.entries(source).forEach(([incomingKey, value]) => {
      const configuredKey = matchingKey(result, incomingKey);
      if (!configuredKey) return;
      result[configuredKey] = overlayConfigured(result[configuredKey], value, configuredKey);
    });
    return result;
  }
  return formatLeaf(key, edits === undefined ? template : edits);
};

/** Overlay screen values on the active API's complete request template without adding or dropping keys. */
export const buildCreateNotificationPayload = (
  config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>,
  screenValues: unknown,
) => {
  const template = buildRequestBody(config) ?? clone(CREATE_NOTIFICATION_SAMPLE_PAYLOAD);
  const rootKey = String(config.bodyRootKey || '').trim();
  const root = asRecord(template);
  const configured = rootKey ? root[rootKey] : root;
  const incomingRoot = asRecord(screenValues);
  const incoming = rootKey && incomingRoot[rootKey] !== undefined ? incomingRoot[rootKey] : screenValues;
  const merged = overlayConfigured(configured, incoming);
  return withCreateNotificationUser(rootKey ? { ...root, [rootKey]: merged } : merged, rootKey, currentCreateNotificationUser());
};

/** Compatibility normalizer used by API Settings; it preserves the supplied shape. */
export const normalizeCreateNotificationPayload = (payload: unknown) => clone(payload ?? {});

export const saveCreateNotificationTemplate = (payload: unknown) => {
  localStorage.setItem(CREATE_NOTIFICATION_TEMPLATE_KEY, JSON.stringify(payload ?? {}));
};

export const loadCreateNotificationTemplate = (): Record<string, unknown> => {
  try {
    return asRecord(JSON.parse(localStorage.getItem(CREATE_NOTIFICATION_TEMPLATE_KEY) || '{}'));
  } catch {
    return {};
  }
};

/** Never choose a FETCH/F4 endpoint just because it shares the Create URL. */
export const selectCreateNotificationConfig = (configs: SapApiConfig[]) => configs.find(config =>
  config.status === 'Active' && config.method.toUpperCase() === 'POST' && /^create\s+notification$/i.test(config.name.trim()),
);

export const validateCreateNotificationPayload = (config: Pick<SapApiConfig, 'method' | 'bodyRootKey'>, payload: unknown) => {
  const root = asRecord(payload);
  const body = config.bodyRootKey ? asRecord(root[config.bodyRootKey]) : root;
  const value = (key: string) => body[matchingKey(body, key) || key];
  if (config.method.toUpperCase() !== 'POST' || matchingKey(root, 'CHANGE') || matchingKey(body, 'CHANGE') || String(value('QMNUM') ?? '').trim()) {
    return 'Create Notification must use POST without a CHANGE wrapper or an existing notification number.';
  }
  if (value('ACTION') !== undefined && String(value('ACTION')).toUpperCase() !== 'CREATE') {
    return 'The selected request is a lookup, not a notification creation request.';
  }
  return '';
};

const getRows = (body: unknown): Record<string, unknown>[] => {
  const parsed = parseSapBody(body);
  const unwrap = (value: unknown, depth = 0): Record<string, unknown>[] => {
    if (depth > 5) return [];
    if (Array.isArray(value)) return value.flatMap(row => unwrap(row, depth + 1));
    const record = asRecord(value);
    if (!Object.keys(record).length) return [];
    // Only known envelopes, never recurse through notification/item/task collections.
    const businessKeys = ['status', 'number', 'message', 'msgtxt', 'notificationnumber', 'error'];
    if (Object.keys(record).some(key => businessKeys.includes(key.replace(/[_\s]/g, '').toLowerCase()))) return [record];
    for (const key of ['d', 'results', 'value', 'data']) {
      if (record[key] !== undefined) return unwrap(parseSapBody(record[key]), depth + 1);
    }
    return [record];
  };
  return unwrap(parsed);
};

export const getSapCreateNotificationBusinessResult = (body: unknown) => {
  const rows = getRows(body);
  // Response aliases are separate from request overlay rules: do not change POST keys.
  const normalizeKey = (key: string) => key.replace(/[_\s]/g, '').toLowerCase();
  const read = (row: Record<string, unknown>, key: string) => row[Object.keys(row).find(candidate => normalizeKey(candidate) === normalizeKey(key)) || key];
  const messageOf = (row: Record<string, unknown>) => String(read(row, 'MESSAGE') || read(row, 'MSGTXT') || '').trim();
  const idOf = (row: Record<string, unknown>) => String(read(row, 'NOTIFICATION_NUMBER') ?? '').trim()
    || messageOf(row).match(/Notification\s+(\d+)/i)?.[1] || '';
  const validId = (id: string) => /^\d+$/.test(id) && /[1-9]/.test(id);
  const wrongAction = (row: Record<string, unknown>) => {
    const action = String(read(row, 'ACTION') ?? '').trim().toUpperCase();
    return Boolean(action && action !== 'CREATE') || read(row, 'FETCH_TYPE') !== undefined || read(row, 'groups') !== undefined;
  };
  const failure = rows.find(row => String(read(row, 'STATUS') ?? '').toUpperCase() === 'FALSE'
    || String(read(row, 'NUMBER') ?? '') !== '' && String(read(row, 'NUMBER')) !== '200'
    || /updated successfully|\berror\b|\bfailed\b|not found|not available|rejected/i.test(messageOf(row))
    || Boolean(read(row, 'error')));
  const successes = rows.filter(row => (String(read(row, 'STATUS') ?? '').toUpperCase() === 'TRUE' || String(read(row, 'NUMBER') ?? '') === '200')
    && !wrongAction(row)
    && (String(read(row, 'NOTIFICATION_NUMBER') ?? '').trim() || /Notification\s+\d+.*created successfully/i.test(messageOf(row))));
  const success = successes[0];
  const selected = failure || success || rows[0] || {};
  const message = messageOf(selected) || String(read(selected, 'error') || '').trim();
  const number = idOf(selected);
  const conflicting = successes.some(row => idOf(row).replace(/^0+/, '') !== number.replace(/^0+/, ''))
    || rows.some(row => {
      const ids = Object.entries(row).filter(([key]) => normalizeKey(key) === 'notificationnumber').map(([, value]) => String(value ?? '').trim());
      const messageId = messageOf(row).match(/Notification\s+(\d+)/i)?.[1];
      if (messageId) ids.push(messageId);
      return new Set(ids.filter(Boolean).map(id => id.replace(/^0+/, ''))).size > 1;
    });
  const unsupportedAction = rows.some(wrongAction);
  const confirmed = Boolean(success) && !failure && !conflicting && !unsupportedAction && validId(number);
  const reason = failure ? 'SAP reported a business failure.'
    : unsupportedAction ? 'SAP returned a lookup or a non-Create action result.'
    : conflicting ? 'SAP returned conflicting notification numbers.'
    : !validId(number) ? 'SAP did not return a valid nonzero notification number.'
    : !success ? 'SAP did not return an affirmative creation result.' : '';
  return {
    message,
    number,
    notificationStatus: String(read(selected, 'NOTIFICATION_STATUS') || '').trim(),
    createdBy: String(read(selected, 'CREATED_BY') || '').trim(),
    failed: Boolean(failure),
    success: confirmed,
    unconfirmed: !confirmed && !failure,
    reason,
    rows,
  };
};

/** Response view only: never include transport headers or unparseable raw text. */
const redactText = (value: string) => value
  .replace(/\b(?:Bearer|Basic)\s+[A-Za-z0-9+/=_\-.]+/gi, '[redacted]')
  .replace(/\b(?:password|secret|token|authorization|cookie)\s*[:=]\s*[^\s,;]+/gi, '[redacted]');

export const redactNotificationCreateResponse = (body: unknown): string => {
  const parsed = parseSapBody(body);
  if (parsed === null || typeof parsed !== 'object') {
    const raw = typeof body === 'string' ? body : body == null ? '' : String(body);
    if (!raw.trim()) return '[SAP returned an EMPTY reply (0 characters). SAP sent no result message, so creation cannot be confirmed.]';
    const isHtml = /<\s*(html|body|head|!doctype|div|p|h1|title)\b/i.test(raw);
    const text = redactText(isHtml ? raw.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ') : raw)
      .replace(/\s+/g, ' ').trim();
    return `[SAP returned a non-JSON ${isHtml ? 'HTML' : 'text'} reply (${raw.length} characters).]\n${text.slice(0, 1000)}${text.length > 1000 ? ' …' : ''}`;
  }
  const redact = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(redact);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [
      key, /authorization|cookie|secret|password|token|api[_-]?key|credential/i.test(key) ? '[redacted]' : redact(item),
    ]));
    if (typeof value === 'string') return redactText(value);
    return value;
  };
  return JSON.stringify(redact(parsed), null, 2);
};

/** Request view only: the JSON body the app sent, with secret-like keys removed. */
export const redactNotificationCreateRequest = (payload: unknown): string => {
  if (payload === undefined || payload === null) return '[No request body recorded.]';
  return redactNotificationCreateResponse(JSON.stringify(payload));
};

export const extractCreatedNotificationNumber = (body: unknown) => getSapCreateNotificationBusinessResult(body).number;

export const callCreateNotification = async (
  config: SapApiConfig,
  payload: unknown,
  options: { prebuilt?: boolean } = {},
): Promise<SapProxyResult & { business: ReturnType<typeof getSapCreateNotificationBusinessResult>; requestBody: unknown }> => {
  const writeConfig = { ...config, method: 'POST' } as SapApiConfig;
  // A screen payload already projected onto CREATE_NOTIFICATION_STRUCTURE must not be
  // re-overlaid on the saved template, which would drop structure keys it lacks.
  const user = currentCreateNotificationUser();
  if (!user) throw new Error('Sign in with your SAP account before creating a Notification.');
  const built = options.prebuilt ? clone(payload ?? {}) as Record<string, unknown> : buildCreateNotificationPayload(writeConfig, payload);
  const normalizedPayload = withCreateNotificationUser(built, String(config.bodyRootKey || '').trim(), user);
  const validation = validateCreateNotificationPayload(config, normalizedPayload);
  if (validation) throw new Error(validation);
  const result = await callSapViaProxy(writeConfig, normalizedPayload);
  return { ...result, business: getSapCreateNotificationBusinessResult(result.body), requestBody: normalizedPayload };
};
/** Required Create Notification contract (keys and row shapes). */
export const CREATE_NOTIFICATION_STRUCTURE = {
  header: ['ACTION', 'QMART', 'QMTXT', 'TPLNR', 'EQUNR', 'INGRP', 'IWERK', 'GEWRK', 'SWERK', 'MSAUS', 'BUKRS', 'QMNAM', 'PRIOK', 'ZUSER_ID',
    'USER_RESPONSIBLE', 'QMDAT', 'MZEIT', 'STRMN', 'LTRMN', 'DESSTTIME', 'DESENDTM', 'AUSVN', 'STRMLFNTIME',
    'ENDMLFNDATE', 'ENDMLFNTIME', 'LONG_TEXT', 'EFFECT', 'REVISION'],
  ITEMS: ['QLFDPOS', 'DAMAGE_ITEM_SORT', 'OTGRP', 'OTEIL', 'ITEM_CODE_TEXT', 'FEGRP', 'FECOD', 'DAMAGE_CODE_TEXT', 'FETXT'],
  CAUSE: ['ITEM_SORT_NO', 'CAUSE_SORT_NO', 'CAUSE_CODEGRP', 'CAUSE_CODE', 'CAUSE_CODE_TEXT'],
  TASK: ['TASK_SORT_NO', 'ITEM_SORT_NO', 'TASK_CODEGRP', 'TASK_CODE', 'TASK_CODE_TEXT', 'TASK_STATUS'],
  ACTIVITY: ['ITEM_SORT_NO', 'ACT_SORT_NO', 'ACT_CODEGRP', 'ACT_CODE', 'ACT_CODE_TEXT'],
} as const;

const HEADER_ALIASES: Record<string, string[]> = { STRMLFNTIME: ['AUZTV'], ENDMLFNDATE: ['ENDMLFENDATE'], DESENDTM: ['DESSENDTM'] };
const nk = (k: string) => k.replace(/[_\s]/g, '').toLowerCase();
const pick = (src: Record<string, unknown>, key: string, aliases: string[] = []) => {
  for (const k of [key, ...aliases]) {
    const found = Object.keys(src).find(x => x.toLowerCase() === k.toLowerCase()) || Object.keys(src).find(x => nk(x) === nk(k));
    const v = found ? src[found] : undefined;
    if (v !== undefined && v !== null && typeof v !== 'object' && String(v).trim() !== '') return v;
  }
  return '';
};
const rowsOf = (src: Record<string, unknown>, key: string) => {
  const found = Object.keys(src).find(x => x.toLowerCase() === key.toLowerCase());
  return (found && Array.isArray(src[found]) ? src[found] as unknown[] : []).map(asRecord)
    .filter(r => Object.values(r).some(v => v !== null && typeof v !== 'object' && String(v ?? '').trim() !== ''));
};
const pad4 = (v: unknown) => { const s = String(v ?? '').trim(); return /^\d+$/.test(s) ? s.padStart(4, '0') : s; };

/** Item's own serial without leading zeros (e.g. "1"); falls back to display position. */
export const damageItemSort = (own: unknown, qlfdpos: unknown, index: number) => {
  const v = String(own ?? '').trim() || String(qlfdpos ?? '').trim() || String(index + 1);
  return /^\d+$/.test(v) ? String(Number(v)) : v;
};

/** Projects a built Create payload onto the required structure, keeping extra scalar keys from the configured template. */
export const shapeCreateNotificationPayload = (built: unknown, configured: Record<string, unknown> = {}) => {
  const src = asRecord(built);
  const S = CREATE_NOTIFICATION_STRUCTURE;
  const out: Record<string, unknown> = {};
  S.header.forEach(key => { out[key] = formatLeaf(key, pick(src, key, HEADER_ALIASES[key])); });
  const aliasKeys = new Set(Object.values(HEADER_ALIASES).flat().map(k => k.toLowerCase()));
  Object.entries(configured).forEach(([key, value]) => {
    if (value && typeof value === 'object') return;
    if (aliasKeys.has(key.toLowerCase()) || Object.keys(out).some(k => nk(k) === nk(key))) return;
    out[key] = formatLeaf(key, pick(src, key));
  });
  const map = (rows: Record<string, unknown>[], keys: readonly string[]) => rows.map(r => Object.fromEntries(keys.map(k => [k, pick(r, k)])));
  out.ITEMS = map(rowsOf(src, 'ITEMS'), S.ITEMS).map((row, i) => ({ ...row, DAMAGE_ITEM_SORT: damageItemSort(row.DAMAGE_ITEM_SORT, row.QLFDPOS, i) }));
  out.CAUSE = map(rowsOf(src, 'CAUSE'), S.CAUSE).map((row, i) => ({ ...row, CAUSE_SORT_NO: pad4(row.CAUSE_SORT_NO || i + 1) }));
  out.TASK = rowsOf(src, 'TASK').map(r => {
    const row: Record<string, unknown> = Object.fromEntries(S.TASK.map(k => [k, pick(r, k)]));
    row.TASK_SORT_NO = pad4(row.TASK_SORT_NO); row.ITEM_SORT_NO = pad4(row.ITEM_SORT_NO || pick(r, 'QLFDPOS'));
    return row;
  });
  out.ACTIVITY = rowsOf(src, 'ACTIVITY').map(r => {
    const own = pick(r, 'ACT_SORT_NO');
    // Screen rows without ACT_SORT_NO store the activity's own serial in ITEM_SORT_NO.
    return {
      ITEM_SORT_NO: pad4(own ? pick(r, 'ITEM_SORT_NO') : pick(r, 'QLFDPOS')),
      ACT_SORT_NO: pad4(own || pick(r, 'ITEM_SORT_NO')),
      ACT_CODEGRP: pick(r, 'ACT_CODEGRP'), ACT_CODE: pick(r, 'ACT_CODE'), ACT_CODE_TEXT: pick(r, 'ACT_CODE_TEXT'),
    };
  });
  return out;
};

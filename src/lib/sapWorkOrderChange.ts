import { callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, type SapApiConfig } from '@/lib/sapConfig';
import type { Component, Operation, WorkOrder } from '@/types/sap';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export type ChangeWorkOrderEdits = Partial<Record<'header' | 'operations' | 'components', Record<string, unknown>>>;

type ChangeScreenValues = Partial<WorkOrder> & {
  MaintenanceActivityType?: unknown;
  ConfiguredPayload?: unknown;
  SapResponse?: unknown;
  Operations?: Operation[];
  Components?: Component[];
  /** Only the fields the user touched, keyed by screen (Create layout) field name. */
  Edits?: ChangeWorkOrderEdits;
};

/** Screen (Create layout / SAP) field name → Change Work Order request key(s), per section. */
export const CHANGE_WORK_ORDER_EDIT_ALIASES: Record<'header' | 'operations' | 'components', Record<string, string[]>> = {
  header: {
    AUFNR: ['number'], NUMBER: ['number'], KTEXT: ['text'], TEXT: ['text'],
    INGPR: ['plngrp'], INGRP: ['plngrp'], PLNGRP: ['plngrp'],
    VAPLZ: ['mwrk_cent'], GEWRK: ['mwrk_cent'], MWRK_CENT: ['mwrk_cent'],
    IWERK: ['plant'], PLANT: ['plant'], PRIOK: ['priok'],
    EQUNR: ['equipmet'], EQUIPMET: ['equipmet'], TPLNR: ['funct_loc'], FUNCT_LOC: ['funct_loc'],
    ILART: ['ilart'], GSTRP: ['gstrp'], GLTRP: ['gltrp'], KOSTL: ['kostl'], BUKRS: ['bukrs'],
    ARBPL: ['wek_centr'], STEUS: ['steus'], LTXA1: ['oprttext'], LARNT: ['larnt'],
    ANZZL: ['nmbrper', 'anzzl'], WORKHOURS: ['arbei'], ARBEI: ['arbei'], ARBEH: ['unit_work', 'arbeh'],
    DAUNO: ['dauno'], DAUNE: ['daune'],
  },
  operations: {
    ACTIVITY: ['activity'], VORNR: ['activity'], LTXA1: ['oprttext'], LARNT: ['larnt'],
    WORKHOURS: ['arbei'], ARBEI: ['arbei'], ANZZL: ['nmbrper', 'anzzl'], ARBEH: ['unit_work', 'arbeh'],
    ARBPL: ['wek_centr'], WERKS: ['op_werks'], STEUS: ['steus'], DAUNO: ['dauno'], DAUNE: ['daune'],
    INDET: ['indet'], VSTTXT: ['vsttxt'], RUECK: ['rueck'], OFMNW: ['ofmnw'],
  },
  components: {
    ITEMNO: ['itemno'], POSNR: ['itemno'], MATNR: ['material'], MENGE: ['req_quan'], LGORT: ['str_loc'],
    MATXT: ['matxt'], EINHEIT: ['einheit'], MEINS: ['einheit'], PRODUCTTYPE: ['producttype'],
    WERKS: ['comp_werks'], POSTP: ['item_cat'], ITEM_CAT: ['item_cat'], BDTER: ['bdter'], AUDISP: ['audisp'],
  },
};

const applyChangeWorkOrderEdits = (row: Record<string, unknown>, edits?: ChangeWorkOrderEdits) => {
  if (!edits) return;
  (['header', 'operations', 'components'] as const).forEach(section => {
    Object.entries(edits[section] || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || typeof value === 'object') return;
      const targets = CHANGE_WORK_ORDER_EDIT_ALIASES[section][key.toUpperCase()] || [key];
      const next = /^(gstrp|gltrp)$/i.test(targets[0]) && typeof value === 'string' ? value.replace(/-/g, '').trim() : value;
      targets.forEach(target => setConfiguredKey(row, [target], next));
    });
  });
};

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const parseSapBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  try { return JSON.parse(body); } catch { return body; }
};

const clonePayload = <T>(payload: T): T => JSON.parse(JSON.stringify(payload ?? {})) as T;

const parseTemplate = (config: Pick<SapApiConfig, 'bodyTemplate'>): unknown => {
  try { return config.bodyTemplate?.trim() ? JSON.parse(config.bodyTemplate) : {}; } catch { return {}; }
};

const templateTarget = (config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>) => {
  const template = parseTemplate(config);
  const rootKey = String(config.bodyRootKey || '').trim();
  const root = rootKey ? asRecord(asRecord(template)[rootKey]) : template;
  const isArray = Array.isArray(root);
  return { template, rootKey, isArray, row: clonePayload(asRecord(isArray ? root[0] : root)) };
};

const readCaseInsensitive = (source: Record<string, unknown>, ...keys: string[]) => {
  const entries = Object.entries(source);
  for (const key of keys) {
    const found = entries.find(([candidate]) => candidate.toLowerCase() === key.toLowerCase());
    if (found && found[1] !== undefined && found[1] !== null && found[1] !== '') return found[1];
  }
  return undefined;
};

const setConfiguredKey = (target: Record<string, unknown>, aliases: string[], value: unknown) => {
  if (value === undefined || value === null) return;
  const key = Object.keys(target).find(candidate => aliases.some(alias => candidate.toLowerCase() === alias.toLowerCase()));
  if (!key) return;
  const next = typeof value === 'string' ? value.trim() : value;
  // Keep SAP number fields numeric when the configured template declares them as numbers.
  if (typeof target[key] === 'number' && typeof next === 'string' && next !== '' && Number.isFinite(Number(next))) {
    target[key] = Number(next);
    return;
  }
  if (typeof target[key] === 'number' && next === '') return;
  target[key] = next;
};

const sapDate = (value: unknown) => typeof value === 'string' ? value.replace(/-/g, '').trim() : value;

const ACTION_WRAPPER_KEYS = /^(TECHCOMPLETED|CANCELBUSINESSCOMPLETED|BUSINESSCOMPLETED|RELEASE|AUTO|KEY)$/i;

/** True only for the Change Work Order row-shaped template (a row with a `number` key), never an action wrapper. */
export const isChangeWorkOrderTemplate = (config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>) => {
  const template = asRecord(parseTemplate(config));
  if (Object.keys(template).some(key => ACTION_WRAPPER_KEYS.test(key))) return false;
  const { row } = templateTarget(config);
  return Object.keys(row).some(key => key.toLowerCase() === 'number');
};

export const selectChangeWorkOrderConfig = (configs: SapApiConfig[]): SapApiConfig | undefined => {
  const candidates = configs.filter(config =>
    config.status === 'Active' && config.method.toUpperCase() === 'PUT' && isChangeWorkOrderTemplate(config));
  return candidates.find(config => /(change|update).*work\s*order|work\s*order.*(change|update)/i.test(config.name || ''))
    || candidates.find(config => /\/dam\/workorder\/order/i.test(config.endpointPath || ''));
};

export const getChangeWorkOrderConfig = async (): Promise<SapApiConfig | undefined> => {
  const [configs] = await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return selectChangeWorkOrderConfig(configs);
};

/** Build the configured PUT shape and overlay current live/display values without adding keys. */
export const buildChangeWorkOrderPayload = (
  config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>,
  screen: ChangeScreenValues,
) => {
  const { template, rootKey, isArray, row } = templateTarget(config);
  const placeholders = clonePayload(row);
  const configured = asRecord(screen.ConfiguredPayload);
  Object.keys(row).forEach(key => {
    const value = readCaseInsensitive(configured, key);
    if (value !== undefined) row[key] = value;
  });
  // A configured value equal to the template's own blank default is a placeholder, not data:
  // live SAP values must win over it (e.g. template anzzl 0 vs SAP ANZZL 2).
  const preferLive = (key: string, live: unknown) => {
    const value = readCaseInsensitive(configured, key);
    const placeholder = readCaseInsensitive(placeholders, key);
    if (value !== undefined && value !== placeholder) return value;
    return live ?? value;
  };

  const sap = asRecord(screen.SapResponse);
  const operation = asRecord(Array.isArray(sap.OPERATIONS) ? sap.OPERATIONS[0] : {});
  const component = asRecord(Array.isArray(sap.COMPONENTS) ? sap.COMPONENTS[0] : {});
  const firstOperation = screen.Operations?.[0];
  const firstComponent = screen.Components?.[0];

  setConfiguredKey(row, ['number'], screen.OrderNumber ?? readCaseInsensitive(sap, 'AUFNR'));
  setConfiguredKey(row, ['text'], screen.Description ?? readCaseInsensitive(sap, 'KTEXT'));
  setConfiguredKey(row, ['plngrp'], screen.PlannerGroup ?? readCaseInsensitive(sap, 'INGPR'));
  setConfiguredKey(row, ['mwrk_cent'], screen.WorkCenter ?? readCaseInsensitive(sap, 'VAPLZ', 'GEWRK'));
  setConfiguredKey(row, ['plant'], screen.PlanningPlant ?? readCaseInsensitive(sap, 'IWERK'));
  setConfiguredKey(row, ['priok'], screen.Priority ?? readCaseInsensitive(sap, 'PRIOK'));
  setConfiguredKey(row, ['equipmet'], screen.Equipment ?? readCaseInsensitive(sap, 'EQUNR'));
  setConfiguredKey(row, ['funct_loc'], screen.FunctionalLocation ?? readCaseInsensitive(sap, 'TPLNR'));
  setConfiguredKey(row, ['ilart'], screen.MaintenanceActivityType ?? readCaseInsensitive(sap, 'ILART'));
  setConfiguredKey(row, ['gstrp'], sapDate(screen.StartDate ?? readCaseInsensitive(sap, 'GSTRP')));
  setConfiguredKey(row, ['gltrp'], sapDate(screen.EndDate ?? readCaseInsensitive(sap, 'GLTRP')));
  setConfiguredKey(row, ['kostl'], preferLive('kostl', readCaseInsensitive(sap, 'KOSTL')));
  setConfiguredKey(row, ['bukrs'], preferLive('bukrs', readCaseInsensitive(sap, 'BUKRS')));

  setConfiguredKey(row, ['wek_centr'], preferLive('wek_centr', readCaseInsensitive(operation, 'ARBPL')));
  setConfiguredKey(row, ['oprttext'], firstOperation?.OperationText ?? readCaseInsensitive(operation, 'LTXA1'));
  setConfiguredKey(row, ['nmbrper'], firstOperation?.NumberOfPersons ?? readCaseInsensitive(operation, 'ANZZL'));
  setConfiguredKey(row, ['unit_work'], firstOperation?.Unit ?? readCaseInsensitive(operation, 'ARBEH'));
  setConfiguredKey(row, ['arbei'], firstOperation?.WorkHours ?? readCaseInsensitive(operation, 'WORKHOURS'));
  setConfiguredKey(row, ['arbeh'], firstOperation?.Unit ?? readCaseInsensitive(operation, 'ARBEH'));
  setConfiguredKey(row, ['activity'], firstOperation?.OperationNumber ?? readCaseInsensitive(operation, 'ACTIVITY'));
  setConfiguredKey(row, ['op_werks'], preferLive('op_werks', readCaseInsensitive(operation, 'WERKS')));
  ['anzzl', 'indet', 'dauno', 'daune', 'larnt', 'steus', 'vsttxt', 'rueck', 'ofmnw'].forEach(key =>
    setConfiguredKey(row, [key], preferLive(key, readCaseInsensitive(operation, key))),
  );

  setConfiguredKey(row, ['itemno'], firstComponent?.ItemNumber ?? readCaseInsensitive(component, 'ITEMNO'));
  setConfiguredKey(row, ['material'], firstComponent?.ComponentNumber ?? readCaseInsensitive(component, 'MATNR'));
  setConfiguredKey(row, ['req_quan'], firstComponent?.Quantity ?? readCaseInsensitive(component, 'MENGE'));
  setConfiguredKey(row, ['str_loc'], firstComponent?.StorageLocation ?? readCaseInsensitive(component, 'LGORT'));
  setConfiguredKey(row, ['matxt'], firstComponent?.Description ?? readCaseInsensitive(component, 'MATXT'));
  setConfiguredKey(row, ['einheit'], firstComponent?.Unit ?? readCaseInsensitive(component, 'EINHEIT'));
  setConfiguredKey(row, ['producttype'], firstComponent?.ProductType ?? readCaseInsensitive(component, 'PRODUCTTYPE'));
  ['comp_werks', 'item_cat', 'bdter', 'audisp'].forEach(key =>
    setConfiguredKey(row, [key], preferLive(key, readCaseInsensitive(component, key))),
  );

  // Fields the user actually changed on the Edit screen win last. They are keyed by the Create
  // layout's SAP names (KTEXT, INGPR, STEUS…), so translate them onto existing Change keys only.
  applyChangeWorkOrderEdits(row, screen.Edits);

  const shaped = isArray ? [row] : row;
  if (!rootKey) return shaped;
  return { ...asRecord(template), [rootKey]: shaped };
};

export const normalizeChangeWorkOrderPayload = (payload: unknown) => clonePayload(payload);

export const getSapWorkOrderBusinessResult = (body: unknown) => {
  let parsed = parseSapBody(body);
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && 'body' in parsed) {
    parsed = parseSapBody((parsed as Record<string, unknown>).body);
  }
  const rows = (Array.isArray(parsed) ? parsed : [parsed]).filter((row): row is Record<string, unknown> =>
    Boolean(row) && typeof row === 'object' && !Array.isArray(row),
  );
  const failedRow = rows.find(row => String(row.STATUS ?? '').toUpperCase() === 'FALSE' || (String(row.NUMBER ?? '') !== '' && String(row.NUMBER) !== '200'));
  const selected = failedRow || rows.find(row => String(row.MSGTXT ?? row.error ?? row.message ?? '').trim()) || {};
  const fallback = typeof parsed === 'string' ? parsed.replace(/^"|"$/g, '').trim() : '';
  const message = String(selected.MSGTXT ?? selected.error ?? selected.message ?? fallback).trim();
  const number = String(selected.NUMBER ?? '').trim();
  const status = String(selected.STATUS ?? '').toUpperCase();
  return {
    message,
    number,
    status,
    rows,
    failed: Boolean(failedRow) || Boolean(selected.error) || /data is not available|no data found|not available|error|failed/i.test(message),
    success: !failedRow && (status === 'TRUE' || number === '200'),
  };
};

export const formatChangeWorkOrderSuccessMessage = (body: unknown, payload: unknown) => {
  const business = getSapWorkOrderBusinessResult(body);
  if (business.message) return business.message;
  const normalized = normalizeChangeWorkOrderPayload(payload);
  const root = Array.isArray(normalized) ? asRecord(normalized[0]) : asRecord(normalized);
  const orderNumber = String(readCaseInsensitive(root, 'number') || '').trim();
  return orderNumber ? `Order ${orderNumber} updated successfully` : 'Work Order updated successfully';
};

export const callChangeWorkOrder = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapWorkOrderBusinessResult>; displayMessage: string }> => {
  const writeConfig = { ...config, method: 'PUT' } as SapApiConfig;
  const normalizedPayload = normalizeChangeWorkOrderPayload(payload);
  const result = await callSapViaProxy(writeConfig, normalizedPayload);
  return {
    ...result,
    business: getSapWorkOrderBusinessResult(result.body),
    displayMessage: formatChangeWorkOrderSuccessMessage(result.body, normalizedPayload),
  };
};
/** Plain-language Save failure text; never "[object Object]" or blank. */
export const describeChangeWorkOrderFailure = (status: number, business: ReturnType<typeof getSapWorkOrderBusinessResult>) => {
  if (status === 504 || /timed out|timeout/i.test(business.message)) {
    return 'SAP did not answer in time, so the app cannot confirm the change. Open the order to check it before saving again.';
  }
  if (status === 502 || /could not reach sap/i.test(business.message)) {
    return 'The connection server could not reach SAP. Check that it is running, then try again.';
  }
  return business.message || `SAP Error (${status})`;
};

/** Change request key → key in the live Work Order detail reply, for header readback checks. */
const CHANGE_WORK_ORDER_READBACK_KEYS: Record<string, string> = {
  text: 'KTEXT', plngrp: 'INGPR', mwrk_cent: 'VAPLZ', plant: 'IWERK', priok: 'PRIOK',
  equipmet: 'EQUNR', funct_loc: 'TPLNR', ilart: 'ILART', kostl: 'KOSTL', bukrs: 'BUKRS',
  gstrp: 'GSTRP', gltrp: 'GLTRP',
};

const comparableValue = (value: unknown) => {
  const text = String(value ?? '').trim();
  if (/^\d{4}-?\d{2}-?\d{2}$/.test(text)) return text.replace(/-/g, '');
  if (/^-?\d+(\.\d+)?$/.test(text)) return String(Number(text));
  return text.toLowerCase();
};

/**
 * After SAP reports "updated successfully", confirm the header fields the user
 * touched actually read back with the sent values. SAP can answer success while
 * ignoring changes (e.g. on technically completed orders).
 */
export const verifyChangeWorkOrderApplied = (
  edits: ChangeWorkOrderEdits | undefined,
  payload: unknown,
  live: unknown,
): { applied: boolean; mismatched: string[] } => {
  const sent = asRecord(Array.isArray(payload) ? payload[0] : payload);
  const liveRow = asRecord(Array.isArray(live) ? live[0] : live);
  const liveValue = (key: string) => {
    const match = Object.keys(liveRow).find(k => k.toLowerCase() === key.toLowerCase());
    return match ? liveRow[match] : undefined;
  };
  const sentValue = (key: string) => {
    const match = Object.keys(sent).find(k => k.toLowerCase() === key.toLowerCase());
    return match ? sent[match] : undefined;
  };
  const checked = new Set<string>();
  Object.keys(edits?.header || {}).forEach(editKey => {
    const targets = CHANGE_WORK_ORDER_EDIT_ALIASES.header[editKey.toUpperCase()] || [editKey.toLowerCase()];
    targets.forEach(target => { if (CHANGE_WORK_ORDER_READBACK_KEYS[target]) checked.add(target); });
  });
  const mismatched = [...checked].filter(target =>
    comparableValue(sentValue(target)) !== comparableValue(liveValue(CHANGE_WORK_ORDER_READBACK_KEYS[target])))
    .map(target => CHANGE_WORK_ORDER_READBACK_KEYS[target]);
  return { applied: mismatched.length === 0, mismatched };
};

/** SAP system status contains TECO (technically completed). */
export const isTechnicallyCompletedStatus = (status: unknown) => /(^|\s)TECO(\s|$)/i.test(String(status ?? ''));

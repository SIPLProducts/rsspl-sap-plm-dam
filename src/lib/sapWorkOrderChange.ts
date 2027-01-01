import { serviceValue, serviceWriteFields, withServiceLineNumbers } from './workOrderServiceFields';
import { collectSapReplyMessages, sapNoReasonMessage } from './sapReplyMessages';
import { applyWorkOrderMalfunction, verifyWorkOrderMalfunction, type WorkOrderMalfunctionValues } from './workOrderMalfunctionPayload';
import { COMPONENT_PURCHASING_FIELDS, componentPurchasingValues } from './workOrderComponentPurchasing';
import { applyWorkOrderComponentOperNos } from './workOrderComponentOperNo';
import { callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, type SapApiConfig } from '@/lib/sapConfig';
import type { Component, Operation, WorkOrder } from '@/types/sap';
import { getSapSession } from './sapLogin';
import { applyWorkOrderLocation, verifyWorkOrderLocation, type WorkOrderLocationValues } from './workOrderLocationPayload';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export type ChangeWorkOrderEdits = Partial<Record<'header' | 'operations' | 'components', Record<string, unknown>>> & {
  /** Per-line screen edits by row position (index 0 mirrors operations/components). */
  operationRows?: Record<string, unknown>[];
  componentRows?: Record<string, unknown>[];
};

type ChangeScreenValues = Partial<WorkOrder> & {
  MaintenanceActivityType?: unknown;
  ConfiguredPayload?: unknown;
  Location?: WorkOrderLocationValues;
  Malfunction?: WorkOrderMalfunctionValues;
  SapResponse?: unknown;
  Operations?: Operation[];
  Components?: Component[];
  /** Only the fields the user touched, keyed by screen (Create layout) field name. */
  Edits?: ChangeWorkOrderEdits;
  /** External Processing popup values per operation row (SERVICES is a JSON string of service lines). */
  OperationExternals?: Record<string, string>[];
  ComponentExternals?: Record<string, string>[];
  ComponentOperationNumbers?: string[];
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

const currentChangeWorkOrderUser = () => {
  const user = getSapSession()?.user;
  return typeof user === 'string' ? user.trim() : '';
};

/** Attribute only Change headers/legacy rows, retaining every other configured value. */
const withChangeWorkOrderUser = (payload: unknown, rootKey: string, user: string): unknown => {
  const source = clonePayload(payload);
  const addUser = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(addUser);
    const row = { ...asRecord(value) };
    Object.keys(row).forEach(key => {
      if (key.toUpperCase() === 'ZUSER_ID') delete row[key];
    });
    return { ...row, ZUSER_ID: user };
  };
  if (!rootKey) return addUser(source);
  return { ...asRecord(source), [rootKey]: addUser(asRecord(source)[rootKey]) };
};

const parseTemplate = (config: Pick<SapApiConfig, 'bodyTemplate'>): unknown => {
  try { return config.bodyTemplate?.trim() ? JSON.parse(config.bodyTemplate) : {}; } catch { return {}; }
};

const templateTarget = (config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>) => {
  const template = parseTemplate(config);
  const rootKey = String(config.bodyRootKey || '').trim();
  const root = rootKey ? asRecord(template)[rootKey] : template;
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
  if (isItemizedChangeTemplate(template)) return true;
  const { row } = templateTarget(config);
  return Object.keys(row).some(key => key.toLowerCase() === 'number');
};

/** Latest SAP Change shape: header keyed by AUFNR with OPERATIONS/COMPONENTS arrays (OP_ACT/COM_ACT). */
const isItemizedChangeTemplate = (template: unknown) => {
  const root = asRecord(template);
  const keys = Object.keys(root).map(key => key.toUpperCase());
  return keys.includes('AUFNR') && (Array.isArray(root.OPERATIONS) || Array.isArray(root.COMPONENTS));
};

const OPERATION_FIELDS: Partial<Record<keyof Operation, string>> = {
  OperationNumber: 'ACTIVITY', OperationText: 'LTXA1', ActivityType: 'LARNT', WorkHours: 'WORKHOURS', NumberOfPersons: 'ANZZL', Unit: 'ARBEH',
};
const COMPONENT_FIELDS: Partial<Record<keyof Component, string>> = {
  ItemNumber: 'ITEMNO', ComponentNumber: 'MATNR', Description: 'MATXT', Quantity: 'MENGE', Unit: 'EINHEIT', ProductType: 'PRODUCTTYPE', StorageLocation: 'LGORT',
};
const HEADER_SCREEN_FIELDS: Record<string, keyof ChangeScreenValues> = {
  AUFNR: 'OrderNumber', KTEXT: 'Description', INGPR: 'PlannerGroup', VAPLZ: 'WorkCenter', IWERK: 'PlanningPlant',
  PRIOK: 'Priority', EQUNR: 'Equipment', TPLNR: 'FunctionalLocation', ILART: 'MaintenanceActivityType', GSTRP: 'StartDate', GLTRP: 'EndDate',
};
const DATE_KEYS = /^(GSTRP|GLTRP|BDTER)$/i;
const EXTERNAL_OPERATION_KEYS = ['MATKL', 'EKGRP', 'MENGE', 'MEINS', 'PREIS', 'WAERS', 'PEINH', 'KONNR', 'KTPNR'];
const sameId = (a: unknown, b: unknown) => {
  const x = String(a ?? '').trim(); const y = String(b ?? '').trim();
  return x !== '' && (x === y || (/^\d+$/.test(x) && /^\d+$/.test(y) && Number(x) === Number(y)));
};
const blankOf = (value: unknown) => typeof value === 'number' ? 0 : '';

/** Build one row from a template row: blanks first (sample values never leak), then live, then screen. */
const buildItemRow = (
  templateRow: Record<string, unknown>,
  live: Record<string, unknown>,
  screen: Record<string, unknown>,
  fieldMap: Record<string, string | undefined>,
  actKey: string,
  existing: boolean,
) => {
  const row: Record<string, unknown> = {};
  Object.keys(templateRow).forEach(key => { row[key] = blankOf(templateRow[key]); });
  Object.keys(row).forEach(key => setConfiguredKey(row, [key], readCaseInsensitive(live, key)));
  Object.entries(fieldMap).forEach(([screenKey, sapKey]) => {
    if (sapKey) setConfiguredKey(row, [sapKey], screen[screenKey]);
  });
  Object.keys(row).forEach(key => { if (DATE_KEYS.test(key)) row[key] = sapDate(row[key]); });
  void actKey; void existing;
  return row;
};

const ACT_KEY = /^(OP_ACT|COM_ACT|COMP_ACT|SER_ACT)$/i;
const normCompare = (value: unknown) => {
  let text = String(value ?? '').trim().toUpperCase();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) text = text.replace(/-/g, '');
  if (/^-?\d+(\.\d+)?$/.test(text)) text = String(Number(text));
  if (text === '00000000' || text === '0') text = '';
  return text;
};
/** CREATE for rows not in live SAP; CHANGE only when a built value differs from live SAP; blank otherwise. */
export const markItemAction = (row: Record<string, unknown>, live: Record<string, unknown> | undefined) => {
  const act = Object.keys(row).find(key => ACT_KEY.test(key));
  if (!act) return row;
  if (!live) { row[act] = 'CREATE'; return row; }
  const changed = Object.keys(row).some(key => {
    if (ACT_KEY.test(key)) return false;
    const value = row[key];
    if (value !== null && typeof value === 'object') return false;
    const liveValue = readCaseInsensitive(live, key);
    if (liveValue === undefined) return normCompare(value) !== '';
    return normCompare(value) !== normCompare(DATE_KEYS.test(key) ? sapDate(liveValue) : liveValue);
  });
  row[act] = changed ? 'CHANGE' : '';
  return row;
};

/** Live SAP row the screen no longer has: template blanks + live values, action DELETE. */
const deletedRow = (tRow: Record<string, unknown>, live: Record<string, unknown>, act: string) => {
  const row: Record<string, unknown> = {};
  Object.keys(tRow).forEach(key => { row[key] = blankOf(tRow[key]); });
  Object.keys(row).forEach(key => setConfiguredKey(row, [key], readCaseInsensitive(live, key)));
  const actKey = Object.keys(row).find(key => ACT_KEY.test(key)) || act;
  row[actKey] = 'DELETE';
  return row;
};

/** Apply a line's own screen values (its configured row, then its cell edits) onto the built row's existing keys. */
const overlayLineValues = (built: Record<string, unknown>, ...sources: (Record<string, unknown> | undefined)[]) => {
  sources.forEach(source => Object.entries(source || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || typeof value === 'object' || ACT_KEY.test(key)) return;
    setConfiguredKey(built, [key], value);
  }));
};

const buildItemizedChangePayload = (template: Record<string, unknown>, screen: ChangeScreenValues) => {
  const sap = asRecord(screen.SapResponse);
  const configured = asRecord(screen.ConfiguredPayload);
  const payload: Record<string, unknown> = {};
  Object.entries(template).forEach(([key, value]) => {
    if (Array.isArray(value)) return;
    payload[key] = blankOf(value);
    setConfiguredKey(payload, [key], readCaseInsensitive(configured, key) ?? readCaseInsensitive(sap, key));
    const screenKey = HEADER_SCREEN_FIELDS[key.toUpperCase()];
    if (screenKey) setConfiguredKey(payload, [key], screen[screenKey]);
  });
  Object.entries(screen.Edits?.header || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && typeof value !== 'object') setConfiguredKey(payload, [key], value);
  });
  Object.keys(payload).forEach(key => { if (DATE_KEYS.test(key)) payload[key] = sapDate(payload[key]); });
  applyWorkOrderMalfunction(payload, screen.Malfunction);
  applyWorkOrderLocation(payload, screen.Location, screen.Edits?.header, sap);

  const liveRows = (key: string) => {
    const fromSap = readCaseInsensitive(sap, key);
    const list = Array.isArray(fromSap) ? fromSap : readCaseInsensitive(configured, key);
    return Array.isArray(list) ? list.map(asRecord) : [];
  };
  // The screen's own line rows (ConfiguredPayload), matched by line number, else position.
  const screenRow = (listKey: string, idKey: string, altKey: string, id: unknown, index: number) => {
    const list = readCaseInsensitive(configured, listKey);
    if (!Array.isArray(list)) return undefined;
    const rows = list.map(asRecord);
    return rows.find(row => sameId(readCaseInsensitive(row, idKey, altKey), id)) ?? rows[index];
  };
  const opKey = Object.keys(template).find(key => key.toUpperCase() === 'OPERATIONS');
  if (opKey) {
    const tRow = asRecord((template[opKey] as unknown[])[0]);
    const lives = liveRows('OPERATIONS');
    payload[opKey] = (screen.Operations || []).map((op, index) => {
      const live = lives.find(row => sameId(readCaseInsensitive(row, 'ACTIVITY', 'VORNR'), op.OperationNumber));
      const built = buildItemRow(tRow, live || {}, op as unknown as Record<string, unknown>, OPERATION_FIELDS, 'OP_ACT', Boolean(live));
      overlayLineValues(built, screenRow('OPERATIONS', 'ACTIVITY', 'VORNR', op.OperationNumber, index));
      Object.entries(OPERATION_FIELDS).forEach(([screenKey, sapKey]) => { if (sapKey) setConfiguredKey(built, [sapKey], (op as unknown as Record<string, unknown>)[screenKey]); });
      overlayLineValues(built, index === 0 ? screen.Edits?.operations : undefined, screen.Edits?.operationRows?.[index]);
      const ext = screen.OperationExternals?.[index] || {};
      EXTERNAL_OPERATION_KEYS.forEach(key => {
        const value = ext[key];
        if (value !== undefined && String(value).trim() !== '') setConfiguredKey(built, [key], value);
      });
      const popupOr = (popupKey: string, sapKey: string) => {
        const v = ext[popupKey];
        if (v !== undefined && String(v).trim() !== '') return String(v);
        return String(readCaseInsensitive(live || {}, sapKey) ?? '');
      };
      built.PREQ_NAME = popupOr('AFNAM', 'PREQ_NAME');
      built.TRACKINGNO = popupOr('BEDNR', 'TRACKINGNO');
      return markItemAction(built, live);
    });
    const opIds = (screen.Operations || []).map(op => op.OperationNumber);
    lives.filter(live => !opIds.some(id => sameId(readCaseInsensitive(live, 'ACTIVITY', 'VORNR'), id)))
      .forEach(live => (payload[opKey] as unknown[]).push(deletedRow(tRow, live, 'OP_ACT')));
  }
  const compKey = Object.keys(template).find(key => key.toUpperCase() === 'COMPONENTS');
  if (compKey) {
    const tRow = asRecord((template[compKey] as unknown[])[0]);
    const lives = liveRows('COMPONENTS');
    const firstOp = screen.Operations?.[0]?.OperationNumber;
    payload[compKey] = (screen.Components || []).map((comp, index) => {
      const live = lives.find(row => sameId(readCaseInsensitive(row, 'ITEMNO', 'POSNR'), comp.ItemNumber));
      const built = buildItemRow(tRow, live || {}, comp as unknown as Record<string, unknown>, COMPONENT_FIELDS, 'COM_ACT', Boolean(live));
      if (!live && firstOp && readCaseInsensitive(built, 'OPER_NO') === undefined) setConfiguredKey(built, ['OPER_NO'], firstOp);
      overlayLineValues(built, screenRow('COMPONENTS', 'ITEMNO', 'POSNR', comp.ItemNumber, index));
      Object.entries(COMPONENT_FIELDS).forEach(([screenKey, sapKey]) => { if (sapKey) setConfiguredKey(built, [sapKey], (comp as unknown as Record<string, unknown>)[screenKey]); });
      overlayLineValues(built, index === 0 ? screen.Edits?.components : undefined, screen.Edits?.componentRows?.[index]);
      const sameMaterial = !live || String(comp.ComponentNumber ?? '').trim() === String(readCaseInsensitive(live, 'MATNR', 'MATERIAL') ?? '').trim();
      Object.assign(built, componentPurchasingValues(sameMaterial ? live : {}, screen.ComponentExternals?.[index]));
      const operationNumber = screen.ComponentOperationNumbers?.[index];
      if (operationNumber) applyWorkOrderComponentOperNos({ COMPONENTS: [built] }, [operationNumber]);
      const baseline = live ? { ...live, ...componentPurchasingValues(live) } : undefined;
      markItemAction(built, baseline);
      // Purchasing numbers distinguish an explicit blank from zero; other SAP comparisons stay unchanged.
      if (baseline && ['PRICE', 'PRICE_UNIT'].some(key => String(built[key] ?? '') !== String(baseline[key] ?? ''))) {
        const actionKey = Object.keys(built).find(key => ACT_KEY.test(key));
        if (actionKey) built[actionKey] = 'CHANGE';
      }
      return built;
    });
    const compIds = (screen.Components || []).map(comp => comp.ItemNumber);
    lives.filter(live => !compIds.some(id => sameId(readCaseInsensitive(live, 'ITEMNO', 'POSNR'), id)))
      .forEach(live => (payload[compKey] as unknown[]).push({ ...deletedRow(tRow, live, 'COM_ACT'), ...componentPurchasingValues(live) }));
  }
  const serKey = Object.keys(template).find(key => key.toUpperCase() === 'SERVICES');
  if (serKey) {
    const tRow = asRecord((template[serKey] as unknown[])?.[0]);
    const lives = liveRows('SERVICES');
    const str = (v: unknown) => String(v ?? '').trim();
    const services: Record<string, unknown>[] = [];
    const matched = new Set<Record<string, unknown>>();
    (screen.Operations || []).forEach((op, index) => {
      let lines: unknown;
      const draft = screen.OperationExternals?.[index]?.SERVICES;
      try { if (draft !== undefined) lines = JSON.parse(draft); } catch { /* retain live rows on invalid drafts */ }
      const activity = str(op.OperationNumber);
      const operationLives = lives.filter(row => sameId(readCaseInsensitive(row, 'ACTIVITY'), activity));
      if (!Array.isArray(lines)) {
        withServiceLineNumbers(operationLives).forEach((line, liveIndex) => {
          const live = operationLives[liveIndex];
          const row = deletedRow(tRow, live, 'SER_ACT');
          services.push({ ...row, ...serviceWriteFields(line), SER_ACT: '' });
          matched.add(live);
        });
        return;
      }
      withServiceLineNumbers(lines.map(asRecord)).forEach(line => {
        if (!str(line.SRVPOS) && !str(line.MENGE) && !str(line.BRTWR)) return;
        const live = operationLives.find(row => !matched.has(row)
          && (serviceValue(row, 'SRV_LINE', 'LINE')
            ? sameId(serviceValue(row, 'SRV_LINE', 'LINE'), line.LINE)
            : sameId(readCaseInsensitive(row, 'SERVICE_NO', 'SRVPOS'), line.SRVPOS)));
        const row: Record<string, unknown> = {};
        Object.keys(tRow).forEach(key => { row[key] = blankOf(tRow[key]); });
        Object.keys(row).forEach(key => setConfiguredKey(row, [key], readCaseInsensitive(live || {}, key)));
        const set = (key: string, value: unknown) => { if (str(value) !== '') row[key] = value; };
        set('ACTIVITY', activity);
        set('SERVICE_NO', str(line.SRVPOS));
        set('QUANTITY', str(line.MENGE));
        set('GROSS_PRICE', str(line.BRTWR));
        set('CURRENCY', str(line.WAERS));
        set('NET_VALUE', str(line.NETWR));
        set('GL_ACCOUNT', str(line.SAKTO));
        row.SRV_LINE = line.LINE;
        row.TAX_TARIF = serviceValue(line, 'TAXTARIFFCODE', 'TAX_TARIFF_CODE', 'TAX_TARIF')
          ?? serviceValue(live || {}, 'TAX_TARIF', 'TAXTARIFFCODE', 'TAX_TARIFF_CODE') ?? '';
        if (live) matched.add(live);
        const changed = !live || ['SERVICE_NO', 'QUANTITY', 'GROSS_PRICE', 'CURRENCY', 'NET_VALUE', 'GL_ACCOUNT', 'TAX_TARIF'].some(key => normCompare(row[key]) !== normCompare(readCaseInsensitive(live, key)));
        row.SER_ACT = !live ? 'CREATE' : changed ? 'CHANGE' : '';
        services.push({ SER_ACT: row.SER_ACT, ...row });
      });
    });
    lives.filter(live => !matched.has(live)).forEach(live => services.push({ ...deletedRow(tRow, live, 'SER_ACT'), ...serviceWriteFields(live), SER_ACT: 'DELETE' }));
    payload[serKey] = services;
  }
  return payload;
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

/** Preserve the configured PUT shape, adding only the current SAP user attribution. */
export const buildChangeWorkOrderPayload = (
  config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>,
  screen: ChangeScreenValues,
) => {
  const parsed = parseTemplate(config);
  if (!String(config.bodyRootKey || '').trim() && isItemizedChangeTemplate(parsed)) {
    return withChangeWorkOrderUser(buildItemizedChangePayload(asRecord(parsed), screen), '', currentChangeWorkOrderUser());
  }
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
  setConfiguredKey(row, ['ORDPLANID'], preferLive('ORDPLANID', readCaseInsensitive(sap, 'ORDPLANID')));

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

  // Legacy row-shaped configurations retain their existing keys and first-component semantics.
  const purchasing = componentPurchasingValues(component, screen.ComponentExternals?.[0]);
  COMPONENT_PURCHASING_FIELDS.forEach(field => {
    const key = Object.keys(row).find(key => field.aliases.some(alias => key.toUpperCase() === alias));
    if (key !== undefined) row[key] = purchasing[field.sap];
  });

  applyWorkOrderMalfunction(row, screen.Malfunction);
  applyWorkOrderLocation(row, screen.Location, screen.Edits?.header, sap);
  const shaped = isArray ? [row] : row;
  const payload = rootKey ? { ...asRecord(template), [rootKey]: shaped } : shaped;
  return withChangeWorkOrderUser(payload, rootKey, currentChangeWorkOrderUser());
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
  const deep = collectSapReplyMessages(body);
  const message = (String(selected.MSGTXT ?? selected.error ?? selected.message ?? fallback).trim() || deep.messages.join(' | '));
  const number = String(selected.NUMBER ?? '').trim();
  const status = String(selected.STATUS ?? '').toUpperCase();
  return {
    message,
    number,
    status,
    rows,
    failed: Boolean(failedRow) || deep.hasErrorType || Boolean(selected.error) || /data is not available|no data found|not available|error|failed/i.test(message),
    success: !failedRow && (status === 'TRUE' || number === '200'),
  };
};

export const formatChangeWorkOrderSuccessMessage = (body: unknown, payload: unknown) => {
  const business = getSapWorkOrderBusinessResult(body);
  if (business.message) return business.message;
  const normalized = normalizeChangeWorkOrderPayload(payload);
  const root = Array.isArray(normalized) ? asRecord(normalized[0]) : asRecord(normalized);
  const orderNumber = String(readCaseInsensitive(root, 'number', 'AUFNR') || '').trim();
  return orderNumber ? `Order ${orderNumber} updated successfully` : 'Work Order updated successfully';
};

export const callChangeWorkOrder = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapWorkOrderBusinessResult>; displayMessage: string }> => {
  const writeConfig = { ...config, method: 'PUT' } as SapApiConfig;
  const user = currentChangeWorkOrderUser();
  if (!user) throw new Error('Sign in with your SAP account before changing a Work Order.');
  const normalizedPayload = withChangeWorkOrderUser(normalizeChangeWorkOrderPayload(payload), (config.bodyRootKey || '').trim(), user);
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
  if (business.message) return business.message;
  return sapNoReasonMessage(status);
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
  const malfunctionMismatches = verifyWorkOrderMalfunction(edits?.header || {}, sent, liveRow);
  // Resolve only the Location readback header through the configured envelope.
  const locationHeader = (value: unknown): Record<string, unknown> => {
    const row = asRecord(Array.isArray(value) ? value[0] : value);
    if (Object.keys(row).some(key => ['ABCINDIC', 'SORTFIELD'].includes(key.toUpperCase()))) return row;
    const nested = Object.values(row).find(value => value && typeof value === 'object');
    return nested ? asRecord(Array.isArray(nested) ? nested[0] : nested) : row;
  };
  const locationMismatches = verifyWorkOrderLocation(edits?.header || {}, locationHeader(payload), liveRow);
  const liveValue = (key: string) => {
    const match = Object.keys(liveRow).find(k => k.toLowerCase() === key.toLowerCase());
    return match ? liveRow[match] : undefined;
  };
  const sentValue = (key: string) => {
    const match = Object.keys(sent).find(k => k.toLowerCase() === key.toLowerCase());
    return match ? sent[match] : undefined;
  };
  if (readCaseInsensitive(sent, 'AUFNR') !== undefined && readCaseInsensitive(sent, 'number') === undefined) {
    const mismatchedSap = Object.keys(edits?.header || {})
      .map(key => key.toUpperCase())
      .filter(key => Object.values(CHANGE_WORK_ORDER_READBACK_KEYS).includes(key))
      .filter(key => comparableValue(sentValue(key)) !== comparableValue(liveValue(key)));
    const mismatched = [...mismatchedSap, ...malfunctionMismatches, ...locationMismatches];
    return { applied: mismatched.length === 0, mismatched };
  }
  const checked = new Set<string>();
  Object.keys(edits?.header || {}).forEach(editKey => {
    const targets = CHANGE_WORK_ORDER_EDIT_ALIASES.header[editKey.toUpperCase()] || [editKey.toLowerCase()];
    targets.forEach(target => { if (CHANGE_WORK_ORDER_READBACK_KEYS[target]) checked.add(target); });
  });
  const mismatched = [...checked].filter(target =>
    comparableValue(sentValue(target)) !== comparableValue(liveValue(CHANGE_WORK_ORDER_READBACK_KEYS[target])))
    .map(target => CHANGE_WORK_ORDER_READBACK_KEYS[target]);
  const allMismatched = [...mismatched, ...malfunctionMismatches, ...locationMismatches];
  return { applied: allMismatched.length === 0, mismatched: allMismatched };
};

/** SAP system status contains TECO (technically completed). */
export const isTechnicallyCompletedStatus = (status: unknown) => /(^|\s)TECO(\s|$)/i.test(String(status ?? ''));

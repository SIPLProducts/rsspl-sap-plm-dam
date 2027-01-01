import { getSapSession } from './sapLogin';
import { applyWorkOrderLocation, type WorkOrderLocationValues } from './workOrderLocationPayload';
import { serviceWriteFields, withServiceLineNumbers } from './workOrderServiceFields';
import { collectSapReplyMessages } from './sapReplyMessages';
import { applyWorkOrderMalfunction, type WorkOrderMalfunctionValues } from './workOrderMalfunctionPayload';
import { componentPurchasingValues } from './workOrderComponentPurchasing';
import { workOrderFieldLabel } from '@/lib/sapFieldLabels';
import { buildRequestBody, callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const CREATE_WORK_ORDER_SAMPLE_PAYLOAD = {
  "AUFNR": "",
  "AUART": "ZM01",
  "KTEXT": "Maintenance Test",
  "PRIOK": "1",
  "VTEXT": "",
  "QMNUM": "",
  "TPLNR": "3750-BOILR1",
  "EQUNR": "100000100",
  "INGPR": "OPR",
  "IWERK": "3750",
  "ANLZU": "",
  "GEWRK": "3750",
  "VAPLZ": "3750EL",
  "VAWRK": "3750",
  "ILART": "001",
  "SWERK": "3750",
  "BUKRS": "3116",
  "GSTRP": "20261128",
  "GLTRP": "20261129",
  "GSUZP": "",
  "REVNR": "PM2026",
  "OPERATIONS": [
    {
      "OP_ACT": "CREATE",
      "LARNT": "",
      "ARBPL": "3750EL",
      "WERKS": "3750",
      "STEUS": "PM03",
      "LTXA1": "ISOLATE AND REPLACE BEARING",
      "ANZZL": 2,
      "ARBEH": "H",
      "ACTIVITY": "0010",
      "WORKHOURS": 8,
      "VSTTXT": "",
      "RUECK": "",
      "OFMNW": 0,
      "DAUNO": 8,
      "DAUNORE": "H",
      "CALC_KEY": "",
      "MATKL": "S_PM_HIRE",
      "EKGRP": "362",
      "MENGE": 10,
      "MEINS": "",
      "PREIS": 100,
      "WAERS": "INR",
      "PEINH": 1,
      "KONNR": "",
      "KTPNR": ""
    }
  ],
  "COMPONENTS": [
    {
      "COM_ACT": "CREATE",
      "ITEMNO": "0010",
      "ACTIVITY": "0010",
      "MATNR": "500000450",
      "LGORT": "",
      "MENGE": 1,
      "PRODUCTTYPE": "",
      "ITEM_CAT": "L",
      "MATXT": "Cuplock Verticle 2.5Mtr Cuplock",
      "EINHEIT": "NOS",
      "BDTER": "20261129",
      "SPECIAL_STOCK": "",
      "PLANT": "3750",
      "EKGRP": "362",
      "RSNUM": "",
      "RSPOS": "",
      "BANFN": "",
      "BNFPO": ""
    },
    {
      "COM_ACT": "CREATE",
      "ITEMNO": "0020",
      "ACTIVITY": "0010",
      "MATNR": "500000450",
      "LGORT": "",
      "MENGE": 1,
      "PRODUCTTYPE": "",
      "ITEM_CAT": "L",
      "MATXT": "Cuplock Verticle 2.5Mtr Cuplock",
      "EINHEIT": "NOS",
      "BDTER": "20261129",
      "SPECIAL_STOCK": "",
      "PLANT": "3750",
      "EKGRP": "362",
      "RSNUM": "",
      "RSPOS": "",
      "BANFN": "",
      "BNFPO": ""
    }
  ],
  "SERVICES": [
    {
      "SER_ACT": "CREATE",
      "ACTIVITY": "0010",
      "SERVICE_NO": "5102626",
      "QUANTITY": 10,
      "GROSS_PRICE": 100,
      "CURRENCY": "INR",
      "NET_VALUE": 1000
    }
  ]
};

export const CREATE_WORK_ORDER_SAMPLE_RESPONSE = [
  {
    MSGTXT: 'Calculation executed',
    NUMBER: '200',
    STATUS: 'TRUE',
  },
  {
    MSGTXT: 'Order %00000000001 saved with number 4001184',
    NUMBER: '200',
    STATUS: 'TRUE',
  },
  {
    MSGTXT: 'BAPI control was ended',
    NUMBER: '200',
    STATUS: 'TRUE',
  },
];

export const CREATE_WORK_ORDER_TEMPLATE_KEY = 'sap_create_work_order_working_payload';
export const CREATE_WORK_ORDER_RESPONSE_KEY = 'sap_create_work_order_last_response';

const CREATE_WORK_ORDER_FIELDS = [
  'AUFNR', 'AUART', 'KTEXT', 'PRIOK', 'INGPR', 'IWERK',
  'EQUNR', 'TPLNR', 'QMNUM', 'VAPLZ', 'VAWRK', 'ILART',
] as const;

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const cloneRecord = (value: unknown): Record<string, unknown> =>
  JSON.parse(JSON.stringify(asRecord(value))) as Record<string, unknown>;

const text = (value: unknown) => String(value ?? '').trim();

const cleanValue = (value: unknown): unknown => {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(cleanValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, cleanValue(item)]),
    );
  }
  return value;
};

const parseSapBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  try { return JSON.parse(body); } catch { return body; }
};

const getSapResponseRows = (body: unknown): Record<string, unknown>[] => {
  let parsed = parseSapBody(body);
  for (let depth = 0; depth < 3; depth += 1) {
    if (typeof parsed === 'string') {
      parsed = parseSapBody(parsed);
      continue;
    }
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && 'body' in parsed) {
      parsed = parseSapBody((parsed as Record<string, unknown>).body);
      continue;
    }
    break;
  }
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  return rows.filter((row): row is Record<string, unknown> => row !== null && typeof row === 'object');
};

const sapDate = (value: unknown) => typeof value === 'string' ? value.replace(/-/g, '').trim() : value;

export interface CreateWorkOrderScreenValues {
  OrderNumber?: unknown;
  NotificationNumber?: unknown;
  OrderType?: unknown;
  Description?: unknown;
  Priority?: unknown;
  PlanningPlant?: unknown;
  PlannerGroup?: unknown;
  WorkCenter?: unknown;
  FunctionalLocation?: unknown;
  Equipment?: unknown;
  StartDate?: unknown;
  EndDate?: unknown;
  MaintenanceActivityType?: unknown;
  ConfiguredPayload?: unknown;
  Location?: WorkOrderLocationValues;
  Malfunction?: WorkOrderMalfunctionValues;
  Operations?: unknown[];
  Components?: unknown[];
  /** External Processing popup values per operation row (includes SERVICES as a JSON string). */
  OperationExternals?: Record<string, string>[];
  ComponentExternals?: Record<string, string>[];
}

export interface WorkOrderConfiguredField {
  path: string;
  key: string;
  label: string;
  dataType: string;
  required: boolean;
  section: 'header' | 'operations' | 'components';
}

const readableFieldName = (key: string) => workOrderFieldLabel(key) ?? key
  .replace(/_/g, ' ')
  .toLowerCase()
  .replace(/(^|\s)\S/g, letter => letter.toUpperCase());

const inferDataType = (value: unknown) => typeof value === 'number' ? 'Number' : 'String';

/** Build the visible field list from configuration first, then append any live template keys not mapped there. */
export const getConfiguredWorkOrderFields = (
  config: Pick<SapApiConfig, 'fields'>,
  payload: unknown,
): WorkOrderConfiguredField[] => {
  const root = asRecord(payload);
  const configured = (config.fields || [])
    .filter(field => String(field.sapParameter || '').trim())
    .map(field => {
      const path = String(field.sapParameter || '').trim();
      const section = path.startsWith('OPERATIONS[].')
        ? 'operations' as const
        : path.startsWith('COMPONENTS[].')
          ? 'components' as const
          : 'header' as const;
      const key = path.split('.').pop() || path;
      return {
        path,
        key,
        label: ((name: string) => name && name.toUpperCase() !== key.toUpperCase() ? name : readableFieldName(key))(String(field.uiFieldName || '').trim()),
        dataType: String(field.dataType || 'String'),
        required: Boolean(field.required),
        section,
      };
    });
  const seen = new Set(configured.map(field => field.path.toUpperCase()));
  const append = (path: string, value: unknown, section: WorkOrderConfiguredField['section']) => {
    if (seen.has(path.toUpperCase())) return;
    const key = path.split('.').pop() || path;
    configured.push({ path, key, label: readableFieldName(key), dataType: inferDataType(value), required: false, section });
    seen.add(path.toUpperCase());
  };

  Object.entries(root).forEach(([key, value]) => {
    if (key === 'OPERATIONS' || key === 'COMPONENTS' || key === 'SERVICES') return;
    append(key, value, 'header');
  });
  const operation = Array.isArray(root.OPERATIONS) ? asRecord(root.OPERATIONS[0]) : {};
  Object.entries(operation).forEach(([key, value]) => append(`OPERATIONS[].${key}`, value, 'operations'));
  const component = Array.isArray(root.COMPONENTS) ? asRecord(root.COMPONENTS[0]) : {};
  Object.entries(component).forEach(([key, value]) => append(`COMPONENTS[].${key}`, value, 'components'));
  return configured;
};

const mergeRows = (
  configuredRows: unknown,
  screenRows: unknown,
  mapVisibleValues: (row: Record<string, unknown>, index: number) => Record<string, unknown>,
) => {
  const templates = Array.isArray(configuredRows) ? configuredRows.map(asRecord) : [];
  const rows = Array.isArray(screenRows) ? screenRows.map(asRecord) : [];
  if (rows.length === 0) return templates.map(cloneRecord);

  return rows.map((row, index) => cleanValue({
    ...(templates[index] || templates[0] || {}),
    ...mapVisibleValues(row, index),
  }));
};

/** Overlay the current screen values on the active endpoint's complete configured template. */
export const buildCreateWorkOrderPayload = (
  config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>,
  screen: CreateWorkOrderScreenValues,
) => {
  const requestTemplate = buildRequestBody(config) ?? {};
  const templateRecord = cloneRecord(requestTemplate);
  const rootKey = (config.bodyRootKey || '').trim();
  const configuredPayload = screen.ConfiguredPayload === undefined ? undefined : cloneRecord(screen.ConfiguredPayload);
  const configured = configuredPayload || (rootKey ? cloneRecord(templateRecord[rootKey]) : templateRecord);

  const setWhenDefined = (key: string, value: unknown) => {
    if (value !== undefined && value !== null) configured[key] = value;
  };

  setWhenDefined('AUFNR', screen.OrderNumber);
  setWhenDefined('AUART', screen.OrderType);
  setWhenDefined('KTEXT', screen.Description);
  setWhenDefined('PRIOK', screen.Priority);
  setWhenDefined('QMNUM', screen.NotificationNumber);
  setWhenDefined('TPLNR', screen.FunctionalLocation);
  setWhenDefined('EQUNR', screen.Equipment);
  setWhenDefined('INGPR', screen.PlannerGroup);
  setWhenDefined('IWERK', screen.PlanningPlant);
  setWhenDefined('VAPLZ', screen.WorkCenter);
  setWhenDefined('ILART', screen.MaintenanceActivityType);
  setWhenDefined('GSTRP', sapDate(screen.StartDate));
  setWhenDefined('GLTRP', sapDate(screen.EndDate));

  const pad4 = (value: unknown) => { const v = text(value); return /^\d+$/.test(v) ? v.padStart(4, '0') : v; };
  const externals = screen.OperationExternals || [];
  const EXTERNAL_TO_SAP = ['MATKL', 'EKGRP', 'MENGE', 'MEINS', 'PREIS', 'WAERS', 'PEINH', 'KONNR', 'KTPNR'];
  const opNumbers = (Array.isArray(screen.Operations) ? screen.Operations.map(asRecord) : []).map(r => pad4(r.OperationNumber));
  configured.OPERATIONS = mergeRows(configured.OPERATIONS, screen.Operations, (row, index) => ({
    OP_ACT: 'CREATE',
    ...Object.fromEntries(EXTERNAL_TO_SAP.filter(k => externals[index]?.[k] !== undefined).map(k => [k, externals[index][k]])),
    PREQ_NAME: text(externals[index]?.AFNAM),
    TRACKINGNO: text(externals[index]?.BEDNR),
    ACTIVITY: pad4(row.OperationNumber),
    LTXA1: row.OperationText,
    LARNT: row.ActivityType,
    WORKHOURS: row.WorkHours,
    ANZZL: row.NumberOfPersons,
    ARBEH: row.Unit,
  }));
  const hasComponentData = (Array.isArray(screen.Components) ? screen.Components.map(asRecord) : []).some(row =>
    text(row.ComponentNumber) !== '' || text(row.Description) !== '' || Number(row.Quantity) > 0);
  if (!hasComponentData) delete configured.COMPONENTS;
  else configured.COMPONENTS = mergeRows(configured.COMPONENTS, screen.Components, (row, index) => ({
    ...componentPurchasingValues({}, screen.ComponentExternals?.[index]),
    COM_ACT: 'CREATE',
    ITEMNO: pad4(row.ItemNumber),
    MATNR: row.ComponentNumber,
    MATXT: row.Description,
    MENGE: row.Quantity,
    EINHEIT: row.Unit,
    PRODUCTTYPE: row.ProductType,
    LGORT: row.StorageLocation,
  }));

  const serviceTemplate = Array.isArray(configured.SERVICES) ? asRecord(configured.SERVICES[0]) : {};
  const services: Record<string, unknown>[] = [];
  externals.forEach((ext, index) => {
    let rows: unknown = [];
    try { rows = JSON.parse(ext?.SERVICES || '[]'); } catch { rows = []; }
    withServiceLineNumbers(Array.isArray(rows) ? rows.map(asRecord) : []).forEach(r => {
      if (!text(r.SRVPOS) && !text(r.MENGE) && !text(r.BRTWR)) return;
      services.push(cleanValue({
        ...serviceTemplate,
        ...serviceWriteFields(r),
        SER_ACT: 'CREATE',
        ACTIVITY: opNumbers[index] || pad4((index + 1) * 10),
        SERVICE_NO: text(r.SRVPOS),
        QUANTITY: text(r.MENGE),
        GROSS_PRICE: text(r.BRTWR),
        CURRENCY: text(r.WAERS),
        NET_VALUE: text(r.NETWR),
        GL_ACCOUNT: text(r.SAKTO),
      }) as Record<string, unknown>);
    });
  });
  if (services.length || externals.length) configured.SERVICES = services;

  configured.ZUSER_ID = currentCreateWorkOrderUser();
  applyWorkOrderLocation(configured, screen.Location);
  applyWorkOrderMalfunction(configured, screen.Malfunction);
  const normalized = normalizeCreateWorkOrderPayload(configured);
  return rootKey ? { ...templateRecord, [rootKey]: normalized } : normalized;
};

export const normalizeCreateWorkOrderPayload = (payload: unknown) => {
  const source = asRecord(payload);
  const defaults = CREATE_WORK_ORDER_SAMPLE_PAYLOAD as Record<string, unknown>;
  const hasTypedPayload = Object.keys(source).length > 0;
  const normalized = cleanValue(hasTypedPayload ? source : defaults) as Record<string, unknown>;

  CREATE_WORK_ORDER_FIELDS.forEach((key) => {
    if (!hasTypedPayload || normalized[key] === undefined || normalized[key] === null) {
      normalized[key] = text(defaults[key]);
    } else if (typeof normalized[key] === 'string') {
      normalized[key] = text(normalized[key]);
    }
  });

  const operations = Array.isArray(source.OPERATIONS) ? source.OPERATIONS : CREATE_WORK_ORDER_SAMPLE_PAYLOAD.OPERATIONS;
  normalized.OPERATIONS = operations.map(item => cleanValue(asRecord(item)));

  if (Array.isArray(source.COMPONENTS)) normalized.COMPONENTS = source.COMPONENTS.map(item => cleanValue(asRecord(item)));
  else if (!hasTypedPayload) normalized.COMPONENTS = CREATE_WORK_ORDER_SAMPLE_PAYLOAD.COMPONENTS.map(item => cleanValue(asRecord(item)));
  else delete normalized.COMPONENTS;
  if (Array.isArray(source.SERVICES)) normalized.SERVICES = source.SERVICES.map(item => cleanValue(asRecord(item)));

  return normalized;
};

export const saveCreateWorkOrderTemplate = (payload: unknown, response?: unknown) => {
  localStorage.setItem(CREATE_WORK_ORDER_TEMPLATE_KEY, JSON.stringify(normalizeCreateWorkOrderPayload(payload)));
  if (response !== undefined) {
    localStorage.setItem(CREATE_WORK_ORDER_RESPONSE_KEY, typeof response === 'string' ? response : JSON.stringify(response));
  }
};

export const loadCreateWorkOrderTemplate = () => {
  try {
    const raw = localStorage.getItem(CREATE_WORK_ORDER_TEMPLATE_KEY);
    return raw ? normalizeCreateWorkOrderPayload(JSON.parse(raw)) : normalizeCreateWorkOrderPayload(CREATE_WORK_ORDER_SAMPLE_PAYLOAD);
  } catch {
    return normalizeCreateWorkOrderPayload(CREATE_WORK_ORDER_SAMPLE_PAYLOAD);
  }
};

export const loadCreateWorkOrderLastResponse = () => localStorage.getItem(CREATE_WORK_ORDER_RESPONSE_KEY) || JSON.stringify(CREATE_WORK_ORDER_SAMPLE_RESPONSE, null, 2);

const readableSapReply = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value !== 'object') return String(value).replace(/^"|"$/g, '').trim();
  const obj = value as Record<string, unknown>;
  for (const key of ['MSGTXT', 'message', 'MESSAGE', 'error', 'details', 'detail']) {
    const v = obj[key];
    if (typeof v === 'string' && v.trim()) return v.trim();
    if (v && typeof v === 'object') {
      const nested = readableSapReply(v);
      if (nested) return nested;
    }
  }
  try {
    const text = JSON.stringify(value);
    return text.length > 300 ? `${text.slice(0, 300)}…` : text;
  } catch {
    return '';
  }
};

export const getSapCreateWorkOrderBusinessResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  const rows = getSapResponseRows(body);
  const messages = rows.map(row => String(row.MSGTXT || '').trim()).filter(Boolean);
  const failureRow = rows.find(row => {
    const status = String(row.STATUS || '').toUpperCase();
    const number = String(row.NUMBER || '').trim();
    const message = String(row.MSGTXT || '').trim();
    return status === 'FALSE' || (!!number && number !== '200') || /data is not available|no data found|not available|internal error|error|failed/i.test(message);
  });
  const successRow = rows.find(row => String(row.STATUS || '').toUpperCase() === 'TRUE' || String(row.NUMBER || '').trim() === '200');
  const createdMessage = messages.find(message => /created successfully|saved with number/i.test(message));
  const first = rows[0] || {};
  const deep = collectSapReplyMessages(body);
  const message = String(failureRow?.MSGTXT || '').trim() || createdMessage || messages[0] || deep.messages.join(' | ') || readableSapReply(parsed);
  const status = String(failureRow?.STATUS || successRow?.STATUS || first.STATUS || '').toUpperCase();
  const number = String(failureRow?.NUMBER || successRow?.NUMBER || first.NUMBER || '').trim();

  return {
    message,
    number,
    status,
    failed: !!failureRow || deep.hasErrorType,
    success: !failureRow && !deep.hasErrorType && (status === 'TRUE' || number === '200' || /created successfully|saved with number/i.test(message)),
  };
};

export const extractCreatedWorkOrderNumber = (body: unknown) => {
  const parsed = parseSapBody(body);
  const messages = getSapResponseRows(body).map(row => String(row.MSGTXT || '').trim()).filter(Boolean);
  const message = messages.find(item => /saved with number|created successfully/i.test(item)) || String(parsed || '').trim();
  return message.match(/saved\s+with\s+number\s+([^\s]+)/i)?.[1]
    || message.match(/order\s+number\s+([^\s]+)\s+created/i)?.[1]
    || '';
};

export const formatCreateWorkOrderSuccessMessage = (body: unknown, payload: unknown) => {
  const business = getSapCreateWorkOrderBusinessResult(body);
  if (business.message) return business.message;
  const normalized = normalizeCreateWorkOrderPayload(payload);
  return `Order number ${String(normalized.AUFNR || '').replace(/^%?0+/, '')} created successfully`;
};

/** Never fall back to a template or the SAP connection account for user attribution. */
const currentCreateWorkOrderUser = () => {
  const user = getSapSession()?.user;
  return typeof user === 'string' ? user.trim() : '';
};

export const callCreateWorkOrder = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapCreateWorkOrderBusinessResult>; displayMessage: string }> => {
  const writeConfig = { ...config, method: 'POST' } as SapApiConfig;
  const user = currentCreateWorkOrderUser();
  if (!user) throw new Error('Sign in with your SAP account before creating a Work Order.');
  const rootKey = (config.bodyRootKey || '').trim();
  const source = asRecord(payload);
  const header = rootKey ? asRecord(source[rootKey]) : source;
  const normalizedHeader = { ...normalizeCreateWorkOrderPayload(header), ZUSER_ID: user };
  const normalizedPayload = rootKey ? { ...source, [rootKey]: normalizedHeader } : normalizedHeader;
  const result = await callSapViaProxy(writeConfig, normalizedPayload);
  return {
    ...result,
    business: getSapCreateWorkOrderBusinessResult(result.body),
    displayMessage: formatCreateWorkOrderSuccessMessage(result.body, normalizedPayload),
  };
};

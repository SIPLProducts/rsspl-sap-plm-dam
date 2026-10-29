import { buildRequestBody, callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const CREATE_WORK_ORDER_SAMPLE_PAYLOAD = {
  AUFNR: '',
  AUART: 'ZM01',
  KTEXT: 'Maintenance Test',
  PRIOK: '1',
  QMNUM: '',
  TPLNR: '3750-BOILR1',
  EQUNR: '100000010',
  INGPR: 'OPR',
  IWERK: '3750',
  ANLZU: '',
  GEWRK: 3750,
  VAPLZ: '3750EL',
  VAWRK: '3750',
  ILART: '001',
  SWERK: '3750',
  GSTRP: '20260928',
  GLTRP: '20260929',
  KOSTL: '3750301100',
  BUKRS: '3116',
  GSUZP: '',
  OPERATIONS: [
    {
      LARNT: '',
      ARBPL: '3750EL',
      WERKS: '3750',
      STEUS: 'PM01',
      LTXA1: 'ISOLATE AND REPLACE BEARING',
      ANZZL: 2,
      ARBEH: 'H',
      ACTIVITY: '10',
      WORKHOURS: 8,
      DAUNO: 8,
      VSTTXT: '',
      RUECK: '',
      OFMNW: 0,
    },
  ],
  COMPONENTS: [
    {
      ITEMNO: '10',
      MATNR: '500000450',
      LGORT: '',
      MENGE: 1,
      PRODUCTTYPE: '',
      ITEM_CAT: 'L',
      MATXT: 'Cuplock Verticle 2.5Mtr Cuplock',
      EINHEIT: 'NOS',
      BDTER: '20260929',
    },
  ],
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
  Operations?: unknown[];
  Components?: unknown[];
}

export interface WorkOrderConfiguredField {
  path: string;
  key: string;
  label: string;
  dataType: string;
  required: boolean;
  section: 'header' | 'operations' | 'components';
}

const readableFieldName = (key: string) => key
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
        label: String(field.uiFieldName || '').trim() || readableFieldName(key),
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
    if (key === 'OPERATIONS' || key === 'COMPONENTS') return;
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
  mapVisibleValues: (row: Record<string, unknown>) => Record<string, unknown>,
) => {
  const templates = Array.isArray(configuredRows) ? configuredRows.map(asRecord) : [];
  const rows = Array.isArray(screenRows) ? screenRows.map(asRecord) : [];
  if (rows.length === 0) return templates.map(cloneRecord);

  return rows.map((row, index) => cleanValue({
    ...(templates[index] || templates[0] || {}),
    ...mapVisibleValues(row),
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

  configured.OPERATIONS = mergeRows(configured.OPERATIONS, screen.Operations, row => ({
    ACTIVITY: row.OperationNumber,
    LTXA1: row.OperationText,
    LARNT: row.ActivityType,
    WORKHOURS: row.WorkHours,
    ANZZL: row.NumberOfPersons,
    ARBEH: row.Unit,
  }));
  configured.COMPONENTS = mergeRows(configured.COMPONENTS, screen.Components, row => ({
    ITEMNO: row.ItemNumber,
    MATNR: row.ComponentNumber,
    MATXT: row.Description,
    MENGE: row.Quantity,
    EINHEIT: row.Unit,
    PRODUCTTYPE: row.ProductType,
    LGORT: row.StorageLocation,
  }));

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

  const components = Array.isArray(source.COMPONENTS) ? source.COMPONENTS : CREATE_WORK_ORDER_SAMPLE_PAYLOAD.COMPONENTS;
  normalized.COMPONENTS = components.map(item => cleanValue(asRecord(item)));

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
  const message = String(failureRow?.MSGTXT || '').trim() || createdMessage || messages[0] || readableSapReply(parsed);
  const status = String(failureRow?.STATUS || successRow?.STATUS || first.STATUS || '').toUpperCase();
  const number = String(failureRow?.NUMBER || successRow?.NUMBER || first.NUMBER || '').trim();

  return {
    message,
    number,
    status,
    failed: !!failureRow,
    success: !failureRow && (status === 'TRUE' || number === '200' || /created successfully|saved with number/i.test(message)),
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

export const callCreateWorkOrder = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapCreateWorkOrderBusinessResult>; displayMessage: string }> => {
  const writeConfig = { ...config, method: 'POST' } as SapApiConfig;
  const normalizedPayload = normalizeCreateWorkOrderPayload(payload);
  const result = await callSapViaProxy(writeConfig, normalizedPayload);
  return {
    ...result,
    business: getSapCreateWorkOrderBusinessResult(result.body),
    displayMessage: formatCreateWorkOrderSuccessMessage(result.body, normalizedPayload),
  };
};

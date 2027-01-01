import { useAppBack } from '@/hooks/useAppBack';
import { calculateOperationWork } from '@/components/work-orders/workOrderOperationWork';
import { WORK_ORDER_MALFUNCTION_FIELDS } from '@/lib/workOrderMalfunctionPayload';
import { RingSpinner } from '@/components/shared/RingSpinner';
import { WorkOrderComponentPurchasing } from '@/components/work-orders/WorkOrderComponentPurchasing';
import { liveRowCellValue, liveRows } from '@/components/work-orders/workOrderLiveRowValue';
import { workOrderFieldLabel, humanizeSapField, displayFieldLabel } from '@/lib/sapFieldLabels';
import { OPERATION_COLUMNS, HIDDEN_OPERATION_KEYS } from '@/components/work-orders/workOrderOperationColumns';
import { COMPONENT_COLUMNS, HIDDEN_COMPONENT_KEYS } from '@/components/work-orders/workOrderComponentColumns';
import { withDefaultWorkOrderDates } from '@/lib/workOrderDefaultDates';
import { applyNotificationMalfunctionPrefill, applyWorkOrderPrefill, type WorkOrderPrefill } from '@/lib/notificationToWorkOrder';
import { applyWorkOrderComponentOperNos, unknownComponentOperNo } from '@/lib/workOrderComponentOperNo';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { arrangeOperationColumns, OPERATION_SUB_TABS } from '@/components/work-orders/workOrderOperationColumns';
import { arrangeComponentColumns } from '@/components/work-orders/workOrderComponentColumns';
import '@/styles/work-order-workspace.css';
import { controlKeyOptions, DEFAULT_WORK_ORDER_CONTROL_KEY, DEFAULT_WORK_ORDER_OPERATION_UNIT } from '@/lib/workOrderControlKeys';
import { calculationKeyOptions, DEFAULT_WORK_ORDER_CALCULATION_KEY } from '@/lib/workOrderCalculationKeys';
import { itemCategoryOptions } from '@/lib/workOrderItemCategories';
import { fetchWorkOrderControlKey } from '@/lib/sapWorkOrderControlKeyFetch';
import { fetchWorkOrderEquipment } from '@/lib/sapWorkOrderEquipmentFetch';
import { SapF4PickerButton, workOrderF4Field, workOrderF4Label } from '@/components/shared/SapF4PickerButton';
import { prefetchWorkOrderF4 } from '@/lib/sapWorkOrderF4';
import { WorkOrderUnitField } from '@/components/work-orders/WorkOrderUnitField';
import { WorkOrderDraftInput } from '@/components/work-orders/WorkOrderDraftInput';
import { SapTimeInput } from '@/components/shared/SapDateTimeInputs';
import { OperationExternalDialog, servicesForOperation } from '@/components/work-orders/OperationExternalDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BREAKDOWN_REQUIRED_SLOTS, currentMalfunctionStart, isBreakdownOrderType, isBreakdownRequiredKey, missingBreakdownFields } from '@/lib/workOrderBreakdownRequirements';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { WORK_ORDER_ORDER_TYPES } from '@/lib/workOrderOrderTypes';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle, Save, X, XCircle, Plus, Trash2, Play, ClipboardList, ListChecks, Package, Coins, Users, Boxes, FileText, MapPin, CalendarClock, SlidersHorizontal, Eye, type LucideIcon } from 'lucide-react';
const workOrderTabIcons: Record<string, LucideIcon> = { header: ClipboardList, operations: ListChecks, components: Package, costs: Coins, partner: Users, objects: Boxes, additional: FileText, location: MapPin, planning: CalendarClock, control: SlidersHorizontal };
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { workOrderToast as toast, workOrderMessage, workOrderFailureMessage } from '@/lib/workOrderFeedback';
import { fetchOrderTypeActivities } from '@/lib/sapWorkOrderOrderTypeActivity';
import { fetchComponentDetails, componentFetchIdentity, COMPONENT_POPUP_FIELDS, componentPopupDrafts, type ComponentPopupFetch } from '@/lib/sapWorkOrderComponentFetch';
import { componentPurchasingDrafts } from '@/lib/workOrderComponentPurchasing';
import { fetchServiceDetails } from '@/lib/sapWorkOrderServiceFetch';
import Swal from 'sweetalert2';
import { buildRequestBody, fetchSapConfigs, fetchSapSystems, fetchMiddlewareSettings, findActiveConfig, getActiveConfigs, getActiveSapSystem, type SapApiConfig, type SapFieldMapping } from '@/lib/sapConfig';
import { releaseWorkOrder, selectWorkOrderReleaseConfig } from '@/lib/sapWorkOrderRelease';
import { technicallyCompleteWorkOrder, selectWorkOrderTechCompleteConfig } from '@/lib/sapWorkOrderTechComplete';
import { currentCompleteReference } from '@/lib/sapNotificationComplete';
import { businessCompleteWorkOrder, selectWorkOrderBusinessCompleteConfig } from '@/lib/sapWorkOrderBusinessComplete';
import { cancelBusinessCompleteWorkOrder, selectWorkOrderCancelBusinessCompleteConfig } from '@/lib/sapWorkOrderCancelBusinessComplete';
import { showWorkOrderActionAlert as showNotificationActionAlert } from '@/lib/workOrderFeedback';
import { alignEditFieldsToCreate } from '@/components/work-orders/workOrderEditLayout';
import { buildCreateWorkOrderPayload, callCreateWorkOrder, extractCreatedWorkOrderNumber, formatCreateWorkOrderSuccessMessage, getConfiguredWorkOrderFields, getSapCreateWorkOrderBusinessResult, loadCreateWorkOrderTemplate, normalizeCreateWorkOrderPayload, saveCreateWorkOrderTemplate, type WorkOrderConfiguredField } from '@/lib/sapWorkOrderCreate';
import { buildChangeWorkOrderPayload, callChangeWorkOrder, formatChangeWorkOrderSuccessMessage, describeChangeWorkOrderFailure, getChangeWorkOrderConfig, getSapWorkOrderBusinessResult, verifyChangeWorkOrderApplied, isTechnicallyCompletedStatus, type ChangeWorkOrderEdits } from '@/lib/sapWorkOrderChange';

const OPERATION_SAP_KEYS: Partial<Record<keyof Operation, string>> = {
  OperationNumber: 'ACTIVITY', OperationText: 'LTXA1', ActivityType: 'LARNT', WorkHours: 'WORKHOURS', NumberOfPersons: 'ANZZL', Unit: 'ARBEH',
};
const COMPONENT_SAP_KEYS: Partial<Record<keyof Component, string>> = {
  ItemNumber: 'ITEMNO', ComponentNumber: 'MATNR', Description: 'MATXT', Quantity: 'MENGE', Unit: 'EINHEIT', ProductType: 'PRODUCTTYPE', StorageLocation: 'LGORT',
};
import { PRIORITY_LABELS } from '@/types/sap';
import type { WorkOrder, Operation, Component, Priority, OrderStatus } from '@/types/sap';
import { fetchWorkOrderLookupData } from '@/lib/sapWorkOrderLookup';
import { applyMainWorkCenterToOperations, applyEquipmentPlantToOperations } from '@/lib/workOrderOperationWorkCenter';
import type { SapWorkOrder } from '@/lib/sapWorkOrders';
import { workOrderTabs, workOrderGroups, workOrderFieldGroup, workOrderSapSections, workOrderSapTables, pickByAliases, sapTableRows, workOrderFetchDisplayFields, workOrderFetchDisplayValue, workOrderAbcIndicatorOptions } from '@/components/work-orders/workOrderPresentation';

type WorkOrderForm = Omit<WorkOrder, 'Operations' | 'Components'> & { MaintenanceActivityType: string };

const emptyWorkOrderForm: WorkOrderForm = {
  OrderNumber: '', NotificationNumber: '', OrderType: '', Description: '', Priority: '' as Priority, Status: '' as OrderStatus,
  PlanningPlant: '', PlannerGroup: '', WorkCenter: '', FunctionalLocation: '', Equipment: '',
  StartDate: '', EndDate: '', CreatedDate: '', MaintenanceActivityType: '',
};

const formatWorkOrderPriority = (value: unknown): string => {
  const code = String(value ?? '').trim();
  const description = PRIORITY_LABELS[code as Priority];
  return description ? `${code} - ${description}` : code;
};

const blankLeaves = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(blankLeaves);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, blankLeaves(v)]));
  return typeof value === 'string' ? '' : value;
};
const KEEP_ROW_KEYS = new Set(['ACTIVITY', 'VORNR', 'ITEMNO', 'POSNR']);
/** Visible serials never replace SAP component/operation identities. */
export const workOrderRowSerial = (index: number): string => String((index + 1) * 10).padStart(4, '0');
/** Allocate above existing item identities; deleting a component must not reuse a surviving number. */
export const nextComponentItemNumber = (numbers: unknown[]): string => {
  const highest = numbers.reduce<number>((max, value) => {
    const text = String(value ?? '').trim();
    return /^\d+$/.test(text) ? Math.max(max, Number(text)) : max;
  }, 0);
  return String(highest + 10).padStart(4, '0');
};
/** Only new Create template rows receive generated identities; live Change/Display rows never pass here. */
export const initializeCreateComponentNumbers = (payload: Record<string, unknown>): Record<string, unknown> => {
  const key = Object.keys(payload).find(k => k.toUpperCase() === 'COMPONENTS');
  if (!key || !Array.isArray(payload[key])) return payload;
  return { ...payload, [key]: (payload[key] as unknown[]).map((row, index) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return row;
    const component = row as Record<string, unknown>;
    const itemKey = Object.keys(component).find(k => ['ITEMNO', 'POSNR', 'ITEM_NUMBER'].includes(k.toUpperCase())) || 'ITEMNO';
    return String(component[itemKey] ?? '').trim() ? component : { ...component, [itemKey]: String((index + 1) * 10).padStart(4, '0') };
  }) };
};
/** SAP sends 0 for an unreleased operation's confirmation number; show it blank (display only). */
export const blankZeroConfirmation = (aliases: string[], v: string) => aliases.includes('RUECK') && /^0+(\.0+)?$/.test(v.trim()) ? '' : v;
/** Confirmation Number: skip all-zero keys (e.g. RUECK=0) so a later alias such as CONF_NO is used. */
export const readOnlyOperationCell = (row: Record<string, unknown> | undefined, aliases: string[]) => {
  if (!aliases.includes('RUECK')) return liveRowCellValue(row, aliases);
  for (const a of aliases) { const v = blankZeroConfirmation(aliases, liveRowCellValue(row, [a])); if (v) return v; }
  return '';
};
const visibleRowKeys = (columns: { aliases: string[] }[]) => new Set(columns.flatMap(c => c.aliases).filter(a => !KEEP_ROW_KEYS.has(a)));
const VISIBLE_OPERATION_KEYS = visibleRowKeys(OPERATION_COLUMNS);
/** First alias with a non-blank SAP value (OPER_QTY/MEINS before older operation keys). */
export const firstNonBlank = (row: Record<string, unknown> | undefined, keys: string[]) => { for (const k of keys) { const v = String(pickByAliases(row ?? {}, [k]) ?? '').trim(); if (v) return v; } return ''; };
const VISIBLE_COMPONENT_KEYS = visibleRowKeys(COMPONENT_COLUMNS);
/** Create screen: visible Operation/Component boxes start blank; hidden SAP-only keys keep their configured values. */
export const blankVisibleRowValues = (payload: Record<string, unknown>): Record<string, unknown> => {
  const next = { ...payload };
  const blank = (collection: string, keys: Set<string>, defaults: Record<string, unknown> = {}) => {
    const k = Object.keys(next).find(x => x.toUpperCase() === collection);
    if (!k || !Array.isArray(next[k])) return;
    next[k] = (next[k] as unknown[]).map(row => row && typeof row === 'object' && !Array.isArray(row)
      ? Object.fromEntries(Object.entries(row as Record<string, unknown>).map(([key, v]) => [key, keys.has(key.toUpperCase()) ? (defaults[key.toUpperCase()] ?? '') : v]))
      : row);
  };
  blank('OPERATIONS', VISIBLE_OPERATION_KEYS, { STEUS: DEFAULT_WORK_ORDER_CONTROL_KEY, ARBEH: DEFAULT_WORK_ORDER_OPERATION_UNIT, DAUNE: DEFAULT_WORK_ORDER_OPERATION_UNIT, DAUNORE: DEFAULT_WORK_ORDER_OPERATION_UNIT, DURATION_NORMAL_UNIT: DEFAULT_WORK_ORDER_OPERATION_UNIT, CALC_KEY: DEFAULT_WORK_ORDER_CALCULATION_KEY, INDET: DEFAULT_WORK_ORDER_CALCULATION_KEY });
  const opsKey = Object.keys(next).find(x => x.toUpperCase() === 'OPERATIONS');
  if (opsKey && Array.isArray(next[opsKey])) next[opsKey] = (next[opsKey] as unknown[]).map(row => row && typeof row === 'object' && !Array.isArray(row)
    && !Object.keys(row).some(k => ['DAUNE', 'DAUNORE', 'DURATION_NORMAL_UNIT'].includes(k.toUpperCase()))
    ? { ...(row as Record<string, unknown>), DAUNE: DEFAULT_WORK_ORDER_OPERATION_UNIT } : row);
  blank('COMPONENTS', VISIBLE_COMPONENT_KEYS);
  return initializeCreateComponentNumbers(next);
};
/** Create screen: Operations start empty; the template's first row is kept aside so Add can reuse its hidden SAP-only fields. */
export const splitCreateOperations = (payload: Record<string, unknown>): { payload: Record<string, unknown>; templateRow: Record<string, unknown> } => {
  const rows = Array.isArray(payload.OPERATIONS) ? payload.OPERATIONS as Record<string, unknown>[] : [];
  return { payload: Array.isArray(payload.OPERATIONS) ? { ...payload, OPERATIONS: [] } : payload, templateRow: rows[0] && typeof rows[0] === 'object' ? rows[0] : {} };
};
/** Create screen: Components start empty; Add reuses the first template row's hidden SAP-only fields. */
export const splitCreateComponents = (payload: Record<string, unknown>): { payload: Record<string, unknown>; templateRow: Record<string, unknown> } => {
  const rows = Array.isArray(payload.COMPONENTS) ? payload.COMPONENTS as Record<string, unknown>[] : [];
  return { payload: Array.isArray(payload.COMPONENTS) ? { ...payload, COMPONENTS: [] } : payload, templateRow: rows[0] && typeof rows[0] === 'object' ? rows[0] : {} };
};
/** Builds a new Create operation row from the template row with screen defaults (PM01, H/H). */
export const buildNewCreateOperationRow = (templateRow: Record<string, unknown>, num: string): Record<string, unknown> => ({
  ...((blankVisibleRowValues({ OPERATIONS: [templateRow] }).OPERATIONS as Record<string, unknown>[])[0]),
  ACTIVITY: num, LTXA1: '', LARNT: '', WORKHOURS: '', ANZZL: '', ARBEH: DEFAULT_WORK_ORDER_OPERATION_UNIT,
  ...(Object.keys(templateRow).some(k => ['DAUNORE', 'DURATION_NORMAL_UNIT'].includes(k.toUpperCase())) ? {} : { DAUNE: DEFAULT_WORK_ORDER_OPERATION_UNIT }),
});
export const buildNewCreateComponentRow = (templateRow: Record<string, unknown>, num: string): Record<string, unknown> => ({
  ...((blankVisibleRowValues({ COMPONENTS: [templateRow] }).COMPONENTS as Record<string, unknown>[])[0]),
  ITEMNO: num, MATNR: '', MATXT: '', MENGE: '', EINHEIT: '', PRODUCTTYPE: '', LGORT: '',
});

const blankOrNumber = (v: unknown) => (v === '' || v === null || v === undefined ? '' : Number(v)) as number;
const hasValues = (row: Record<string, unknown>) => Object.values(row).some(v => v !== '' && v !== null && v !== undefined);

const createDefaultOperation = (): Operation => ({
  OperationNumber: '', OperationText: '', ActivityType: '', WorkHours: 0, NumberOfPersons: 0, Unit: '',
});

const createDefaultComponent = (): Component => ({
  ItemNumber: '', ComponentNumber: '', Description: '', Quantity: 0, Unit: '', ProductType: '', StorageLocation: '',
});

const cloneOperations = (operations: Operation[] = []) => operations.map(op => ({ ...op }));
const cloneComponents = (components: Component[] = []) => components.map(comp => ({ ...comp }));
const SAVED_WORK_ORDERS_KEY = 'saved_work_orders';

const loadSavedWorkOrders = (): WorkOrder[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVED_WORK_ORDERS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveUpdatedWorkOrder = (workOrder: WorkOrder) => {
  const saved = loadSavedWorkOrders();
  const next = saved.some(item => item.OrderNumber === workOrder.OrderNumber)
    ? saved.map(item => item.OrderNumber === workOrder.OrderNumber ? workOrder : item)
    : [...saved, workOrder];
  localStorage.setItem(SAVED_WORK_ORDERS_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent('saved-work-orders-change'));
};

const createFormFromCreatePayload = (payload: Record<string, unknown>): WorkOrderForm => ({
  OrderNumber: String(payload.AUFNR || ''),
  NotificationNumber: String(payload.QMNUM || ''),
  OrderType: String(payload.AUART || ''),
  Description: String(payload.KTEXT || ''),
  Priority: String(payload.PRIOK || '') as Priority,
  Status: '' as OrderStatus,
  PlanningPlant: String(payload.IWERK || payload.VAWRK || ''),
  PlannerGroup: String(payload.INGPR || ''),
  WorkCenter: String(payload.VAPLZ || payload.GEWRK || ''),
  FunctionalLocation: String(payload.TPLNR || ''),
  Equipment: String(payload.EQUNR || ''),
  StartDate: String(payload.GSTRP || '').replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3'),
  EndDate: String(payload.GLTRP || '').replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3'),
  CreatedDate: '',
  MaintenanceActivityType: String(payload.ILART || ''),
});

const createOperationsFromPayload = (payload: Record<string, unknown>): Operation[] => {
  const rows = Array.isArray(payload.OPERATIONS) ? payload.OPERATIONS as Record<string, unknown>[] : [];
  return rows.filter(hasValues).length ? rows.filter(hasValues).map(op => ({
    OperationNumber: String(op.ACTIVITY || ''),
    OperationText: String(op.LTXA1 || ''),
    ActivityType: String(op.LARNT || ''),
    WorkHours: blankOrNumber(op.WORKHOURS),
    NumberOfPersons: blankOrNumber(op.ANZZL),
    Unit: String(op.ARBEH || ''),
  })) : [];
};

const createComponentsFromPayload = (payload: Record<string, unknown>): Component[] => {
  const rows = Array.isArray(payload.COMPONENTS) ? payload.COMPONENTS as Record<string, unknown>[] : [];
  return rows.filter(hasValues).length ? rows.filter(hasValues).map(comp => ({
    ItemNumber: String(comp.ITEMNO || ''),
    ComponentNumber: String(comp.MATNR || ''),
    Description: String(comp.MATXT || ''),
    Quantity: blankOrNumber(comp.MENGE),
    Unit: String(comp.EINHEIT || ''),
    ProductType: String(comp.PRODUCTTYPE || ''),
    StorageLocation: String(comp.LGORT || ''),
  })) : [];
};

const isCreateWorkOrderConfig = (cfg: SapApiConfig) => {
  const searchable = `${cfg.name || ''} ${cfg.endpointPath || ''}`.toLowerCase().trim();
  const isCreate = /create|add/.test(searchable);
  const isWorkOrder = /work[\s_-]*order|workorder/.test(searchable);
  const isChange = /change|update|modify|edit/.test(searchable);
  const isConfirmation = /confirmation|iw41/.test(searchable);
  return cfg.status === 'Active' && cfg.method === 'POST' && isCreate && isWorkOrder && !isChange && !isConfirmation;
};

const findCreateWorkOrderConfig = (configs: SapApiConfig[]) => {
  const matches = configs.filter(isCreateWorkOrderConfig);
  return matches.find(c => (c.username && c.password) || c.connectionModePassword) || matches[0];
};

const retryDelay = (attempt: number) => new Promise(resolve => window.setTimeout(resolve, attempt * 700));

const isRetryableStatus = (status: number) => status === 0 || status === 408 || status === 429 || status >= 500;

const callCreateWorkOrderWithRetry = async (
  config: SapApiConfig,
  payload: unknown,
  maxAttempts = 3,
) => {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const result = await callCreateWorkOrder(config, payload);
      const business = getSapCreateWorkOrderBusinessResult(result.body);
      if (business.failed || !isRetryableStatus(result.status) || attempt === maxAttempts) return result;
      await retryDelay(attempt);
    } catch (err) {
      lastError = err;
      if (attempt === maxAttempts) throw err;
      await retryDelay(attempt);
    }
  }
  throw lastError;
};

const CreateWorkOrder = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { orderNumber } = useParams();
  const isEditMode = Boolean(orderNumber);
  const isDisplayMode = isEditMode && location.pathname.endsWith('/display');
  const passedWorkOrder = (location.state as { workOrder?: WorkOrder } | null)?.workOrder;
  const closeTarget = (location.state as { returnTo?: string } | null)?.returnTo === '/notifications' ? '/notifications' : '/work-orders';
  const returnToPrevious = useAppBack(closeTarget);
  const notificationPrefill = isEditMode ? null : (location.state as { fromNotification?: WorkOrderPrefill } | null)?.fromNotification ?? null;
  const decodedOrderNumber = useMemo(() => decodeURIComponent(orderNumber || ''), [orderNumber]);
  const [releaseAvailable, setReleaseAvailable] = useState(false);
  const [operationView, setOperationView] = useState<string>('General');
  const [componentView, setComponentView] = useState<string>('Gen. Data');
  const [releasing, setReleasing] = useState(false);
  const [techCompleteAvailable, setTechCompleteAvailable] = useState(false);
  const [techCompleting, setTechCompleting] = useState(false);
  const [businessCompleteAvailable, setBusinessCompleteAvailable] = useState(false);
  const [businessCompleting, setBusinessCompleting] = useState(false);
  const [cancelBusinessAvailable, setCancelBusinessAvailable] = useState(false);
  const [cancellingBusiness, setCancellingBusiness] = useState(false);

  useEffect(() => {
    if (!isEditMode) return;
    let active = true;
    Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()])
      .then(() => {
        if (!active) return;
        setReleaseAvailable(Boolean(selectWorkOrderReleaseConfig(getActiveConfigs('POST'), getActiveSapSystem())));
        setTechCompleteAvailable(Boolean(selectWorkOrderTechCompleteConfig(getActiveConfigs('PUT'), getActiveSapSystem())));
        setBusinessCompleteAvailable(Boolean(selectWorkOrderBusinessCompleteConfig(getActiveConfigs('POST'), getActiveSapSystem())));
        setCancelBusinessAvailable(Boolean(selectWorkOrderCancelBusinessCompleteConfig(getActiveConfigs('PUT'), getActiveSapSystem())));
      })
      .catch(() => { if (active) { setReleaseAvailable(false); setTechCompleteAvailable(false); setBusinessCompleteAvailable(false); setCancelBusinessAvailable(false); } });
    return () => { active = false; };
  }, [isEditMode]);

  const handleRelease = async () => {
    const order = decodedOrderNumber.trim();
    if (!order || releasing) return;
    const confirmation = await Swal.fire({
      title: 'Release Work Order',
      text: `Release Work Order ${order} in SAP?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Release',
      cancelButtonText: 'Cancel',
    });
    if (!confirmation.isConfirmed) return;
    setReleasing(true);
    try {
      const business = await releaseWorkOrder(order);
      await showNotificationActionAlert({ success: business.success && !business.failed, message: business.message, data: business });
    } catch (err) {
      await showNotificationActionAlert({ success: false, message: err instanceof Error ? err.message : 'Work Order Release failed', data: {} });
    } finally {
      setReleasing(false);
    }
  };

  const handleTechComplete = async () => {
    const order = decodedOrderNumber.trim();
    if (!order || techCompleting) return;
    const confirmation = await Swal.fire({
      title: 'Technical Completion',
      text: `Technically complete Work Order ${order} in SAP?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Technical Completion',
      cancelButtonText: 'Cancel',
    });
    if (!confirmation.isConfirmed) return;
    setTechCompleting(true);
    try {
      const business = await technicallyCompleteWorkOrder({
        orderNumber: order,
        notificationNumber: form.NotificationNumber,
        reference: currentCompleteReference(),
      });
      await showNotificationActionAlert({ success: business.success && !business.failed, message: business.message, data: business });
    } catch (err) {
      await showNotificationActionAlert({ success: false, message: err instanceof Error ? err.message : 'Work Order Technical Completion failed', data: {} });
    } finally {
      setTechCompleting(false);
    }
  };

  const handleBusinessComplete = async () => {
    const order = decodedOrderNumber.trim();
    if (!order || businessCompleting) return;
    const confirmation = await Swal.fire({
      title: 'Business Completion',
      text: `Complete Work Order ${order} for business in SAP?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Business Completion',
      cancelButtonText: 'Cancel',
    });
    if (!confirmation.isConfirmed) return;
    setBusinessCompleting(true);
    try {
      const business = await businessCompleteWorkOrder(order);
      await showNotificationActionAlert({ success: business.success && !business.failed, message: business.message, data: business });
    } catch (err) {
      await showNotificationActionAlert({ success: false, message: err instanceof Error ? err.message : 'Work Order Business Completion failed', data: {} });
    } finally {
      setBusinessCompleting(false);
    }
  };

  const handleCancelBusinessComplete = async () => {
    const order = decodedOrderNumber.trim();
    if (!order || cancellingBusiness) return;
    const confirmation = await Swal.fire({
      title: 'Cancel Business Completion',
      text: `Cancel the business completion of Work Order ${order} in SAP?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Cancel Business Completion',
      cancelButtonText: 'Back',
    });
    if (!confirmation.isConfirmed) return;
    setCancellingBusiness(true);
    try {
      const business = await cancelBusinessCompleteWorkOrder(order);
      await showNotificationActionAlert({ success: business.success && !business.failed, message: business.message, data: business });
    } catch (err) {
      await showNotificationActionAlert({ success: false, message: err instanceof Error ? err.message : 'Work Order Cancel Business Completion failed', data: {} });
    } finally {
      setCancellingBusiness(false);
    }
  };
  const savedWorkOrder = passedWorkOrder;
  const createTemplateSplit = useMemo(() => {
    const operations = splitCreateOperations(blankVisibleRowValues(blankLeaves(loadCreateWorkOrderTemplate()) as Record<string, unknown>));
    const components = splitCreateComponents(operations.payload);
    return { payload: components.payload, templateRow: operations.templateRow, componentTemplateRow: components.templateRow };
  }, []);
  const createTemplate = createTemplateSplit.payload;
  const operationTemplateRow = useRef<Record<string, unknown>>(createTemplateSplit.templateRow);
  const componentTemplateRow = useRef<Record<string, unknown>>(createTemplateSplit.componentTemplateRow);

  const [form, setForm] = useState<WorkOrderForm>(() => savedWorkOrder ? {
    OrderNumber: savedWorkOrder.OrderNumber,
    NotificationNumber: savedWorkOrder.NotificationNumber,
    OrderType: savedWorkOrder.OrderType,
    Description: savedWorkOrder.Description,
    Priority: savedWorkOrder.Priority,
    Status: savedWorkOrder.Status,
    PlanningPlant: savedWorkOrder.PlanningPlant,
    PlannerGroup: savedWorkOrder.PlannerGroup,
    WorkCenter: savedWorkOrder.WorkCenter,
    FunctionalLocation: savedWorkOrder.FunctionalLocation,
    Equipment: savedWorkOrder.Equipment,
    StartDate: savedWorkOrder.StartDate,
    EndDate: savedWorkOrder.EndDate,
    CreatedDate: savedWorkOrder.CreatedDate,
    MaintenanceActivityType: 'YB1',
  } : isEditMode ? { ...emptyWorkOrderForm, OrderNumber: decodedOrderNumber, NotificationNumber: '', OrderType: '', Description: '', PlanningPlant: '', PlannerGroup: '', WorkCenter: '', FunctionalLocation: '', Equipment: '', StartDate: '', EndDate: '', MaintenanceActivityType: '' } : withDefaultWorkOrderDates(applyWorkOrderPrefill(createFormFromCreatePayload(createTemplate), notificationPrefill)));
  const [operations, setOperations] = useState<Operation[]>(() => {
    const initial = cloneOperations(savedWorkOrder?.Operations);
    return initial.length ? initial : isEditMode ? [] : createOperationsFromPayload(createTemplate);
  });
  const [components, setComponents] = useState<Component[]>(() => {
    const initial = cloneComponents(savedWorkOrder?.Components);
    return initial.length ? initial : isEditMode ? [] : createComponentsFromPayload(createTemplate);
  });
  const [uiFields, setUiFields] = useState<Record<string, string>>({});
  // Presentation only: retain a description from the existing F4 selection, never in SAP drafts.
  const [mainWorkCenterText, setMainWorkCenterText] = useState<{ order: string; code: string; text: string } | null>(null);
  const [uiTables, setUiTables] = useState<Record<string, Record<string, unknown>[]>>({});
  const [changeTemplateBody, setChangeTemplateBody] = useState<unknown>(null);
  useEffect(() => {
    if (isEditMode) return;
    let active = true;
    getChangeWorkOrderConfig().then(cfg => { if (active && cfg) setChangeTemplateBody(buildRequestBody(cfg)); }).catch(() => {});
    return () => { active = false; };
  }, [isEditMode]);
  const [liveDetails, setLiveDetails] = useState<Record<string, unknown>>((savedWorkOrder as SapWorkOrder | undefined)?.SapResponse || {});
  const [equipmentLoading, setEquipmentLoading] = useState(false);
  const [equipmentError, setEquipmentError] = useState('');
  const lookupSequence = useRef(0);
  const lookupPending = useRef('');
  const [controlKeyLoading, setControlKeyLoading] = useState(false);
  const [controlKeyError, setControlKeyError] = useState('');
  const controlKeySequence = useRef(0);
  const controlKeyPending = useRef('');
  const fieldVersions = useRef<Record<string, number>>({});
  const hydrationOverlays = useRef<Record<string, unknown>>({});
  const equipmentInput = useRef<string | undefined>();
  useEffect(() => () => { lookupSequence.current += 1; controlKeySequence.current += 1; }, []);
  // SAP's search lists take ~40-75 s; start loading them as soon as an editable screen opens.
  useEffect(() => { if (!isDisplayMode) prefetchWorkOrderF4(); }, [isDisplayMode]);
  const noteField = (key: string) => { fieldVersions.current[key.toUpperCase()] = (fieldVersions.current[key.toUpperCase()] || 0) + 1; };
  const touchedForm = useRef(new Set<keyof WorkOrderForm>());
  const touchedOperations = useRef(false);
  const touchedComponents = useRef(false);
  // First-row operation/component fields the user changed, keyed by SAP field name, for the Change request.
  const rowEdits = useRef<{ operations: Record<string, unknown>; components: Record<string, unknown> }>({ operations: {}, components: {} });
  const [saving, setSaving] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(isEditMode);
  const [createConfig, setCreateConfig] = useState<SapApiConfig>();
  const notificationMalfunction = !isEditMode ? notificationPrefill?.Malfunction : undefined;
  // UI-only edits made before configuration arrives must survive alias-based hydration.
  const notificationMalfunctionEdits = useRef<Record<string, string>>({});
  const [configuredPayload, setConfiguredPayload] = useState<Record<string, unknown>>(isEditMode ? {} : applyNotificationMalfunctionPrefill(createTemplate, notificationMalfunction));
  const [detailFields, setDetailFields] = useState<SapFieldMapping[]>([]);
  const createConfigRef = useRef<SapApiConfig>();
  const formRef = useRef(form);
  const operationsRef = useRef(operations);
  const componentsRef = useRef(components);

  // Edit/Display load the Create configuration for layout only; it is never used for their writes.
  const [createLayoutConfig, setCreateLayoutConfig] = useState<SapApiConfig>();
  useEffect(() => {
    if (!isEditMode) return;
    let active = true;
    fetchSapConfigs().then(configs => { if (active) setCreateLayoutConfig(findCreateWorkOrderConfig(configs) || undefined); })
      .catch(error => console.error('Failed to load Create Work Order layout:', error));
    return () => { active = false; };
  }, [isEditMode]);

  useEffect(() => {
    if (isEditMode) return;
    let active = true;
    fetchSapConfigs().then(configs => {
      if (!active) return;
      const config = findCreateWorkOrderConfig(configs);
      if (!config) return;
      createConfigRef.current = config;
      setCreateConfig(config);
      const template = blankLeaves(buildRequestBody(config));
      const rootKey = (config.bodyRootKey || '').trim();
      const root = template && typeof template === 'object' && !Array.isArray(template)
        ? template as Record<string, unknown>
        : {};
      const operationSplit = splitCreateOperations(blankVisibleRowValues(rootKey && root[rootKey] && typeof root[rootKey] === 'object' && !Array.isArray(root[rootKey])
        ? root[rootKey] as Record<string, unknown>
        : root));
      const componentSplit = splitCreateComponents(operationSplit.payload);
      const payload = componentSplit.payload;
      operationTemplateRow.current = operationSplit.templateRow;
      componentTemplateRow.current = componentSplit.templateRow;
      const nextForm = withDefaultWorkOrderDates(applyWorkOrderPrefill(createFormFromCreatePayload(payload), notificationPrefill));
      const nextOperations = createOperationsFromPayload(payload);
      const nextComponents = touchedComponents.current ? componentsRef.current : createComponentsFromPayload(payload);
      touchedForm.current.forEach(key => Object.assign(nextForm, { [key]: formRef.current[key] }));
      formRef.current = nextForm;
      operationsRef.current = nextOperations;
      componentsRef.current = nextComponents;
      setForm(nextForm);
      setOperations(nextOperations);
      setComponents(nextComponents);
      setConfiguredPayload(previous => ({
        ...applyNotificationMalfunctionPrefill(payload, notificationMalfunction ? { ...notificationMalfunction, ...notificationMalfunctionEdits.current } : undefined),
        ...hydrationOverlays.current,
        ...(touchedComponents.current ? { COMPONENTS: Array.isArray(previous.COMPONENTS) ? previous.COMPONENTS : [] } : {}),
      }));
    }).catch(error => console.error('Failed to load Create Work Order configuration:', error));
    return () => { active = false; };
  }, [isEditMode]);

  useEffect(() => {
    if (!isEditMode || !decodedOrderNumber) return;
    let active = true;
    setLoadingDetails(true);
    Promise.all([fetchWorkOrderLookupData(decodedOrderNumber), getChangeWorkOrderConfig()]).then(([{ row, fields }, changeConfig]) => {
      if (!active) return;
      const sapRow = row as SapWorkOrder;
      const payload = sapRow.SapResponse || {};
      const nextForm: WorkOrderForm = {
        OrderNumber: sapRow.OrderNumber,
        NotificationNumber: sapRow.NotificationNumber,
        OrderType: sapRow.OrderType,
        Description: sapRow.Description,
        Priority: sapRow.Priority,
        Status: sapRow.Status,
        PlanningPlant: sapRow.PlanningPlant,
        PlannerGroup: sapRow.PlannerGroup,
        // Detail replies carry the Main Work Center code in VAPLZ; GEWRK there is SAP's internal numeric object ID.
        WorkCenter: String(pickByAliases(payload, ['VAPLZ', 'MWRK_CENT']) ?? '') || sapRow.WorkCenter,
        FunctionalLocation: sapRow.FunctionalLocation,
        Equipment: sapRow.Equipment,
        StartDate: sapRow.StartDate,
        EndDate: sapRow.EndDate,
        CreatedDate: sapRow.CreatedDate,
        MaintenanceActivityType: String(payload.ILART ?? ''),
      };
      setLiveDetails(payload);
      touchedForm.current.forEach(key => { Object.assign(nextForm, { [key]: formRef.current[key] }); });
      formRef.current = nextForm;
      operationsRef.current = touchedOperations.current ? operationsRef.current : sapRow.Operations;
      componentsRef.current = touchedComponents.current ? componentsRef.current : sapRow.Components;
      setForm(nextForm);
      setOperations(operationsRef.current);
      setComponents(componentsRef.current);
      const changeRootKey = String(changeConfig?.bodyRootKey || '').trim();
      // The template row is already the base inside the builder; passing it again as
      // "configured" would let its blank defaults overwrite live SAP values.
      const hydratedChange = changeConfig ? buildChangeWorkOrderPayload(changeConfig, {
        ...nextForm,
        ConfiguredPayload: {},
        SapResponse: payload,
        Operations: sapRow.Operations,
        Components: sapRow.Components,
      }) : payload;
      const hydratedRoot = changeRootKey && hydratedChange && typeof hydratedChange === 'object' && !Array.isArray(hydratedChange)
        ? (hydratedChange as Record<string, unknown>)[changeRootKey]
        : hydratedChange;
      const hydratedPayload = Array.isArray(hydratedRoot)
        ? (hydratedRoot[0] && typeof hydratedRoot[0] === 'object' ? hydratedRoot[0] as Record<string, unknown> : {})
        : (hydratedRoot && typeof hydratedRoot === 'object' ? hydratedRoot as Record<string, unknown> : {});
      setConfiguredPayload({ ...hydratedPayload, ...hydrationOverlays.current });
      setDetailFields(changeConfig?.fields?.length ? changeConfig.fields : fields);
    }).catch(error => {
      if (active) toast.error(error instanceof Error ? error.message : 'Failed to load Work Order details from SAP');
    }).finally(() => {
      if (active) setLoadingDetails(false);
    });
    return () => { active = false; };
  }, [decodedOrderNumber, isEditMode]);

  // Order Type → Maintenance Activity values from SAP (user picks only; null = full F4 list).
  const [orderTypeActivities, setOrderTypeActivities] = useState<string[] | null>(null);
  const orderTypeActivitySeq = useRef(0);
  const loadOrderTypeActivities = (orderType: string) => {
    const seq = ++orderTypeActivitySeq.current;
    setOrderTypeActivities(null);
    if (!orderType.trim()) return;
    fetchOrderTypeActivities(orderType).then(values => {
      if (seq !== orderTypeActivitySeq.current || !values) return;
      setOrderTypeActivities(values.length ? values : null);
      if (values.length === 1) updateForm('MaintenanceActivityType', values[0]);
    }).catch(error => { if (seq === orderTypeActivitySeq.current) toast.error(error instanceof Error ? error.message : 'Unable to load Maintenance Activity for this Order Type'); });
  };
  const updateForm = <K extends keyof WorkOrderForm>(key: K, value: WorkOrderForm[K]) => {
    noteField(String(key));
    if (key === 'Equipment') equipmentInput.current = String(value);
    touchedForm.current.add(key);
    setForm(prev => {
      const next = { ...prev, [key]: value };
      formRef.current = next;
      return next;
    });
  };

  const updateOperation = (idx: number, field: keyof Operation, value: string | number) => {
    touchedOperations.current = true;
    const sapKey = OPERATION_SAP_KEYS[field];
    if (idx === 0 && sapKey) rowEdits.current.operations[sapKey] = value;
    setOperations(prev => {
      const next = prev.map((op, i) => i === idx ? { ...op, [field]: value } : op);
      operationsRef.current = next;
      return next;
    });
  };

  const updateConfiguredValue = (section: WorkOrderConfiguredField['section'], key: string, value: string | number, rowIndex = 0) => {
    noteField(key);
    if (section === 'header') hydrationOverlays.current[key] = value;
    else if (rowIndex === 0) rowEdits.current[section === 'operations' ? 'operations' : 'components'][key] = value;
    setConfiguredPayload(previous => {
      const next = JSON.parse(JSON.stringify(previous)) as Record<string, unknown>;
      if (section === 'header') next[key] = value;
      else {
        const collectionKey = section === 'operations' ? 'OPERATIONS' : 'COMPONENTS';
        const rows = Array.isArray(next[collectionKey]) ? next[collectionKey] as Record<string, unknown>[] : [];
        while (rows.length <= rowIndex) rows.push({});
        rows[rowIndex] = { ...rows[rowIndex], [key]: value };
        next[collectionKey] = rows;
      }
      return next;
    });
  };

  /** Work = No. of Capacities × Duration; written through the Work column's existing edit path. */
  const recalcOperationWork = (idx: number, editedAliases: string[], editedValue: unknown) => {
    const CAP = ['ANZMA', 'ANZZL'], DUR = ['DAUNO'];
    const isCap = editedAliases.some(a => CAP.includes(a)), isDur = editedAliases.some(a => DUR.includes(a));
    if (!isCap && !isDur) return;
    const colFor = (keys: string[]) => operationColumns.find(c => (c.aliases ?? []).some(a => keys.includes(a)) && c.field && !c.field.path.startsWith('ui.'));
    const cellValue = (c: ReturnType<typeof colFor>) => {
      if (!c?.field) return undefined;
      const bk = operationBindings[c.field.key];
      return bk ? operationsRef.current[idx]?.[bk] : (configuredRows('operations')[idx]?.[c.field.key] ?? pickByAliases(configuredRows('operations')[idx] || {}, [c.field.key]));
    };
    const workCol = colFor(['ARBEI']);
    if (!workCol?.field) return;
    const work = calculateOperationWork(isCap ? editedValue : cellValue(colFor(CAP)), isDur ? editedValue : cellValue(colFor(DUR)));
    if (work === null) return;
    const wf = workCol.field;
    const wv = normalizedFieldValue(wf, String(work));
    const wbk = operationBindings[wf.key];
    if (wbk) updateOperation(idx, wbk, wv as string | number); else updateConfiguredValue('operations', wf.key, wv, idx);
  };

  const updateComponent = (idx: number, field: keyof Component, value: string | number) => {
    touchedComponents.current = true;
    const sapKey = COMPONENT_SAP_KEYS[field];
    if (idx === 0 && sapKey) rowEdits.current.components[sapKey] = value;
    setComponents(prev => {
      const next = prev.map((comp, i) => i === idx ? { ...comp, [field]: value } : comp);
      componentsRef.current = next;
      return next;
    });
  };

  const componentFetchSeq = useRef<Record<number, number>>({});
  const componentFetchedInputs = useRef<Record<number, string>>({});
  const [componentPopupFetches, setComponentPopupFetches] = useState<Record<number, ComponentPopupFetch>>({});
  const componentCellValue = (idx: number, aliases: string[]) => {
    const col = componentColumns.find(c => c.aliases?.some(a => aliases.includes(a)));
    if (!col) return '';
    if (!col.field) return String(uiFields[`components.${idx}.${col.id}`] ?? (isEditMode ? liveRowCellValue(liveRows(liveDetails, 'COMPONENTS')[idx], col.aliases ?? []) : '') ?? '');
    const bound = componentBindings[col.field.key];
    if (bound) return String(components[idx]?.[bound] ?? '');
    if (col.field.path.startsWith('ui.')) return String(uiFields[`components.${idx}.${col.field.key}`] ?? pickByAliases(configuredRows('components')[idx], [col.field.key]) ?? '');
    return String(configuredRows('components')[idx]?.[col.field.key] ?? pickByAliases(configuredRows('components')[idx] || {}, [col.field.key]) ?? '');
  };
  const currentComponentCellValue = useRef(componentCellValue);
  currentComponentCellValue.current = componentCellValue;
  const componentLookupRow = (idx: number, picked?: string) => {
    const cell = (aliases: string[]) => currentComponentCellValue.current(idx, aliases);
    return { MATNR: (picked ?? cell(['MATNR'])).trim(), ITEMNO: cell(['ITEMNO']), ACTIVITY: cell(['ACTIVITY', 'VORNR']), ITEM_CAT: cell(['ITEM_CAT']), MENGE: cell(['MENGE', 'BDMNG', 'REQUIREMENT_QUANTITY']), PLANT: String(formRef.current?.PlanningPlant || cell(['WERKS', 'PLANT']) || '') };
  };
  const setComponentCell = (idx: number, alias: string, value: string) => {
    const col = componentColumns.find(c => c.aliases?.includes(alias));
    if (!col || col.readOnly) return;
    if (!col.field) { const key = `components.${idx}.${col.id}`; setUiFields(prev => ({ ...prev, [key]: value })); return; }
    const bound = componentBindings[col.field.key];
    if (bound) updateComponent(idx, bound, value);
    else if (col.field.path.startsWith('ui.')) { const key = `components.${idx}.${col.field.key}`; setUiFields(prev => ({ ...prev, [key]: value })); }
    else updateConfiguredValue('components', col.field.key, normalizedFieldValue(col.field, value), idx);
  };
  const lookupComponent = async (idx: number, picked?: string) => {
    if (isDisplayMode) return;
    const row = componentLookupRow(idx, picked);
    const matnr = row.MATNR;
    const identity = componentFetchIdentity(row);
    if (!matnr || componentFetchedInputs.current[idx] === identity) return;
    const sameMaterial = componentPopupFetches[idx]?.material === matnr;
    if (!sameMaterial) {
      setComponentPopupFetches(previous => ({ ...previous, [idx]: { material: matnr, values: Object.fromEntries(Object.keys(COMPONENT_POPUP_FIELDS).map(key => [key, ''])) } }));
      setUiFields(previous => {
        const next = { ...previous };
        for (const key of Object.keys(COMPONENT_POPUP_FIELDS)) delete next[`components.${idx}.ext.${key}`];
        return next;
      });
    }
    componentFetchedInputs.current[idx] = identity;
    const seq = (componentFetchSeq.current[idx] ?? 0) + 1;
    componentFetchSeq.current[idx] = seq;
    try {
      const result = await fetchComponentDetails(row);
      if (componentFetchSeq.current[idx] !== seq || componentFetchIdentity(componentLookupRow(idx)) !== identity) {
        if (componentFetchedInputs.current[idx] === identity) componentFetchedInputs.current[idx] = '';
        return;
      }
      if (!result.success) { componentFetchedInputs.current[idx] = ''; toast.error(result.message); return; }
      setComponentPopupFetches(previous => ({ ...previous, [idx]: { material: matnr, values: { ...Object.fromEntries(Object.keys(COMPONENT_POPUP_FIELDS).map(key => [key, ''])), ...result.popupValues } } }));
      for (const [alias, value] of Object.entries(result.values)) setComponentCell(idx, alias, value);
    } catch (error) {
      if (componentFetchSeq.current[idx] === seq && componentFetchIdentity(componentLookupRow(idx)) === identity) { componentFetchedInputs.current[idx] = ''; toast.error(error instanceof Error ? error.message : 'Component fetch failed'); }
    }
  };

  /** Only the fields the user changed on the Edit screen, keyed by their SAP screen names. */
  const collectChangeEdits = (): ChangeWorkOrderEdits => {
    const header: Record<string, unknown> = { ...hydrationOverlays.current };
    const operations: Record<string, unknown> = { ...rowEdits.current.operations };
    const components: Record<string, unknown> = { ...rowEdits.current.components };
    const operationRows: Record<string, unknown>[] = [];
    const componentRows: Record<string, unknown>[] = [];
    Object.entries(uiFields).forEach(([key, value]) => {
      const row = key.match(/^(operations|components)\.(\d+)\.(.+)$/);
      if (row) {
        if (row[3].startsWith('ext.')) return; // External Processing popup drafts stay screen-only
        if (row[2] === '0') (row[1] === 'operations' ? operations : components)[row[3]] = value;
        const lines = row[1] === 'operations' ? operationRows : componentRows;
        (lines[Number(row[2])] ||= {})[row[3]] = value;
        return;
      }
      if (key !== 'ORDER_ID') header[key] = value;
    });
    return { header, operations, components, operationRows, componentRows };
  };

  // Operation Work Center (ARBPL) defaults to the Main Work Center; user-edited rows keep their own value.
  const opWorkCenterEdited = useRef(new Set<number>());
  const previousMainWorkCenter = useRef('');
  const operationRowCount = Array.isArray(configuredPayload.OPERATIONS) ? (configuredPayload.OPERATIONS as unknown[]).length : 0;
  useEffect(() => {
    if (isDisplayMode) return;
    const nextMain = String(form.WorkCenter ?? '').trim();
    const prevMain = previousMainWorkCenter.current;
    previousMainWorkCenter.current = nextMain;
    if (!nextMain) return;
    setConfiguredPayload(previous => {
      const rows = Array.isArray(previous.OPERATIONS) ? previous.OPERATIONS as Record<string, unknown>[] : null;
      if (!rows) return previous;
      const updated = applyMainWorkCenterToOperations(rows, prevMain, nextMain, opWorkCenterEdited.current);
      return updated ? { ...previous, OPERATIONS: updated } : previous;
    });
  }, [form.WorkCenter, operationRowCount, isDisplayMode]);

  // Equipment Fetch WERKS fills only blank Operation Plant cells (current and later rows).
  const [equipmentPlant, setEquipmentPlant] = useState('');
  useEffect(() => {
    if (isDisplayMode || !equipmentPlant) return;
    setConfiguredPayload(previous => {
      const rows = Array.isArray(previous.OPERATIONS) ? previous.OPERATIONS as Record<string, unknown>[] : null;
      const updated = rows ? applyEquipmentPlantToOperations(rows, equipmentPlant) : null;
      return updated ? { ...previous, OPERATIONS: updated } : previous;
    });
  }, [equipmentPlant, operationRowCount, isDisplayMode]);

  const addOperation = () => {
    touchedOperations.current = true;
    const num = String((operationsRef.current.length + 1) * 10).padStart(4, '0');
    const next = [...operationsRef.current, { OperationNumber: num, OperationText: '', ActivityType: '', WorkHours: '' as unknown as number, NumberOfPersons: '' as unknown as number, Unit: DEFAULT_WORK_ORDER_OPERATION_UNIT }];
    operationsRef.current = next;
    setOperations(next);
    setConfiguredPayload(previous => {
      const payload = JSON.parse(JSON.stringify(previous)) as Record<string, unknown>;
      const rows = Array.isArray(payload.OPERATIONS) ? payload.OPERATIONS as Record<string, unknown>[] : [];
      const newRow = buildNewCreateOperationRow(isEditMode ? (rows[0] || {}) : (rows[0] || operationTemplateRow.current), num);
      const wcKey = Object.keys(newRow).find(k => k.toUpperCase() === 'ARBPL');
      const mainWc = String(formRef.current?.WorkCenter ?? '').trim();
      if (wcKey && mainWc) (newRow as Record<string, unknown>)[wcKey] = mainWc;
      payload.OPERATIONS = [...rows, newRow];
      return payload;
    });
  };

  const addComponent = () => {
    touchedComponents.current = true;
    const num = nextComponentItemNumber(componentsRef.current.map(component => component.ItemNumber));
    const next = [...componentsRef.current, { ItemNumber: num, ComponentNumber: '', Description: '', Quantity: '' as unknown as number, Unit: '', ProductType: '', StorageLocation: '' }];
    componentsRef.current = next;
    setComponents(next);
    setConfiguredPayload(previous => {
      const payload = JSON.parse(JSON.stringify(previous)) as Record<string, unknown>;
      const rows = Array.isArray(payload.COMPONENTS) ? payload.COMPONENTS as Record<string, unknown>[] : [];
      const templateRow = isEditMode ? (rows[0] || {}) : (rows[0] || componentTemplateRow.current);
      payload.COMPONENTS = [...rows, buildNewCreateComponentRow(templateRow, num)];
      return payload;
    });
  };

  const breakdownPrefillRef = useRef<() => void>(() => {});
  const breakdownMissingRef = useRef<() => string[]>(() => []);
  const handleSave = async () => {
    if (saving) return;
    if (!isDisplayMode) {
      const missingBreakdown = breakdownMissingRef.current();
      if (missingBreakdown.length) {
        toast.error(`Breakdown order: ${missingBreakdown.join(', ')} ${missingBreakdown.length > 1 ? 'are' : 'is'} required`);
        return;
      }
    }
    const latestForm = formRef.current;
    const latestOperations = operationsRef.current;
    const latestComponents = componentsRef.current;
    const malfunction = Object.fromEntries(WORK_ORDER_MALFUNCTION_FIELDS.map(({ key, aliases }) => [key, slotIO(aliases).value]));
    const componentExternals = latestComponents.map((component, idx) => {
      const prefix = `components.${idx}.ext.`;
      const saved = Object.fromEntries(Object.entries(uiFields).filter(([key]) => key.startsWith(prefix)).map(([key, value]) => [key.slice(prefix.length), String(value ?? '')]));
      return componentPurchasingDrafts(String(component.ComponentNumber ?? '').trim(), componentPopupFetches[idx], saved);
    });
    const liveComps = (() => { const l: any = liveDetails || {}; const k = Object.keys(l).find(x => x.toUpperCase() === 'COMPONENTS'); return Array.isArray(l[k as string]) ? l[k as string] : []; })();
    const componentOperNos = latestComponents.map((_, idx) => (componentCellValue(idx, ['OPER_NO']).trim()
      || componentCellValue(idx, ['ACTIVITY', 'VORNR']).trim()
      || String(pickByAliases(liveComps[idx] || {}, ['OPER_NO', 'ACTIVITY', 'VORNR']) ?? '').trim()));
    const missingOper = componentOperNos.findIndex(v => !v);
    if (!isDisplayMode && missingOper >= 0) {
      const item = String((latestComponents[missingOper] as any)?.ItemNumber || (missingOper + 1) * 10);
      toast.error(`Component item ${item}: Operation Number is required`);
      return;
    }
    const unknownOper = isDisplayMode ? -1 : unknownComponentOperNo(componentOperNos, latestOperations.map((o: any) => o?.OperationNumber));
    if (unknownOper >= 0) {
      const item = String((latestComponents[unknownOper] as any)?.ItemNumber || (unknownOper + 1) * 10);
      const op = /^\d+$/.test(componentOperNos[unknownOper]) ? componentOperNos[unknownOper].padStart(4, '0') : componentOperNos[unknownOper];
      toast.error(`Component item ${item}: Operation No. ${op} does not exist in Operations`);
      return;
    }
    const applyComponentOperNos = (payload: Record<string, unknown>) => applyWorkOrderComponentOperNos(payload, componentOperNos);
    if (!isEditMode) {
      const configs = await fetchSapConfigs();
      const createConfig = createConfigRef.current || findCreateWorkOrderConfig(configs) || findActiveConfig('Create Work Order', 'POST') || findActiveConfig('Create Workorder', 'POST');
      if (!createConfig) {
        toast.error('No active "Create Work Order" API configured. Open API Settings and add an Active POST config named Create Work Order.');
        return;
      }

      const payload = buildCreateWorkOrderPayload(createConfig, {
        ...latestForm,
        ConfiguredPayload: configuredPayload,
        Location: collectLocationValues(),
        Malfunction: malfunction,
        Operations: latestOperations,
        Components: latestComponents,
        ComponentExternals: componentExternals,
        OperationExternals: latestOperations.map((_, i) => Object.fromEntries(Object.entries(uiFields).filter(([k]) => k.startsWith(`operations.${i}.ext.`)).map(([k, v]) => [k.slice(`operations.${i}.ext.`.length), String(v ?? '')]))),
      });
      const createHeader = createConfig.bodyRootKey?.trim()
        ? (payload as Record<string, any>)[createConfig.bodyRootKey.trim()]
        : payload;
      if (!createHeader?.ZUSER_ID) {
        toast.error('Sign in with your SAP account before creating a Work Order.');
        return;
      }
      applyComponentOperNos(payload as Record<string, unknown>);
      console.log('Create Work Order SAP payload:', payload);

      setSaving(true);
      try {
        const result = await callCreateWorkOrderWithRetry(createConfig as any, payload);
        const business = getSapCreateWorkOrderBusinessResult(result.body);
        if (result.status >= 200 && result.status < 300 && !business.failed) {
          const createdNumber = extractCreatedWorkOrderNumber(result.body) || latestForm.OrderNumber;
          saveCreateWorkOrderTemplate(payload, result.body);
          saveUpdatedWorkOrder({ ...latestForm, OrderNumber: createdNumber, Operations: latestOperations, Components: latestComponents });
          toast.success(formatCreateWorkOrderSuccessMessage(result.body, payload));
          navigate('/work-orders');
        } else {
          console.warn('Create Work Order SAP reply:', result.body);
          toast.error(workOrderFailureMessage(result.body, business.message || `SAP rejected the work order but gave no reason (reply code ${result.status}).`));
        }
      } catch (err) {
        console.error('Create Work Order failed:', err);
        toast.error(err instanceof Error ? err.message : 'Failed to create work order');
      } finally {
        setSaving(false);
      }
      return;
    }

    const postConfig = await getChangeWorkOrderConfig();

    if (!postConfig) {
      toast.error('No active "Change Work Order" PUT API configured. Open API Settings and add an Active PUT config named Change Work Order.');
      return;
    }

    const edits = collectChangeEdits();
    const payload = buildChangeWorkOrderPayload(postConfig, {
      ...latestForm,
      OrderNumber: latestForm.OrderNumber || decodedOrderNumber,
      ConfiguredPayload: configuredPayload,
      // Compare against the order as SAP returned it, so lines added on screen are CREATE.
      SapResponse: Object.keys(liveDetails || {}).length ? liveDetails : configuredPayload,
      Edits: edits,
      Location: collectLocationValues(),
      Malfunction: malfunction,
      Operations: latestOperations,
      Components: latestComponents,
      ComponentExternals: componentExternals,
      ComponentOperationNumbers: componentOperNos,
      OperationExternals: latestOperations.map((_, i) => Object.fromEntries(Object.entries(uiFields).filter(([k]) => k.startsWith(`operations.${i}.ext.`)).map(([k, v]) => [k.slice(`operations.${i}.ext.`.length), String(v ?? '')]))),
    });

    setSaving(true);
    try {
      const result = await callChangeWorkOrder(postConfig as any, payload);
      const business = getSapWorkOrderBusinessResult(result.body);
      if (result.status >= 200 && result.status < 300 && business.success && !business.failed) {
        const sapMessage = formatChangeWorkOrderSuccessMessage(result.body, payload);
        const order = String(latestForm.OrderNumber || decodedOrderNumber || '').trim();
        let readback: { applied: boolean; mismatched: string[] } | undefined;
        try {
          const { row } = await fetchWorkOrderLookupData(order);
          readback = verifyChangeWorkOrderApplied(edits, payload, row.SapResponse);
        } catch (readError) {
          console.warn('Change Work Order readback failed:', readError);
        }
        if (!readback) {
          toast.warning(`${sapMessage} — but the order could not be re-read to confirm the change. Open it again to check before saving again.`);
        } else if (!readback.applied) {
          toast.warning(`SAP replied "${sapMessage}" but the order still shows the old value (${readback.mismatched.join(', ')}). SAP did not apply the change${isTechnicallyCompletedStatus(headerValue('TXT04')) ? ' — the order is technically completed' : ''}.`, { duration: 10000 });
        } else {
          toast.success(sapMessage);
          navigate('/work-orders');
        }
      } else {
        console.warn('Change Work Order SAP reply:', result.body);
        toast.error(workOrderFailureMessage(result.body, describeChangeWorkOrderFailure(result.status, business)));
      }
    } catch (err) {
      console.error('Change Work Order failed:', err);
      toast.error(err instanceof Error && /abort|failed to fetch|network/i.test(err.message) ? 'The connection server did not respond. Check that it is running, then open the order to confirm before saving again.' : err instanceof Error ? err.message : 'Failed to update work order');
    } finally {
      setSaving(false);
    }
  };

  const configuredFields = useMemo(() => {
    if (!isEditMode) return getConfiguredWorkOrderFields({ fields: createConfig?.fields || [] }, configuredPayload).filter(field => field.key.toUpperCase() !== 'ZUSER_ID');
    const detail = getConfiguredWorkOrderFields({ fields: detailFields }, configuredPayload);
    if (!createLayoutConfig?.fields?.length) return detail.filter(field => field.key.toUpperCase() !== 'ZUSER_ID');
    return alignEditFieldsToCreate(getConfiguredWorkOrderFields({ fields: createLayoutConfig.fields }, createTemplate), detail).filter(field => field.key.toUpperCase() !== 'ZUSER_ID');
  }, [createConfig, createLayoutConfig, createTemplate, configuredPayload, detailFields, isEditMode]);
  const runEquipmentLookup = async (equipment: string) => {
    const entered = equipment.trim();
    if (!entered || lookupPending.current === entered || saving) return;
    const sequence = ++lookupSequence.current;
    lookupPending.current = entered;
    equipmentInput.current = entered;
    const versions = { ...fieldVersions.current };
    setEquipmentLoading(true);
    setEquipmentError('');
    try {
      const values = await fetchWorkOrderEquipment(entered);
      if (sequence !== lookupSequence.current || equipmentInput.current?.trim() !== entered) return;
      const targets: Record<string, { aliases: string[]; form?: keyof WorkOrderForm }> = {
        TPLNR: { aliases: ['TPLNR', 'FUNCT_LOC'], form: 'FunctionalLocation' },
        ARBPL: { aliases: ['ARBPL', 'VAPLZ', 'MWRK_CENT'], form: 'WorkCenter' },
        INGRP: { aliases: ['INGRP', 'INGPR', 'PLNGRP'], form: 'PlannerGroup' },
        IWERK: { aliases: ['IWERK', 'PLANT'], form: 'PlanningPlant' },
        VAWRK: { aliases: ['VAWRK'] },
        TPLNR_DESCRIPTION: { aliases: ['PLTXT', 'TPLNR_DESCRIPTION'] },
        EQUNR_DESCRIPTION: { aliases: ['EQKTX', 'EQUNR_DESCRIPTION'] },
      };
      if (values.WERKS) setEquipmentPlant(values.WERKS);
      Object.entries(values).forEach(([source, value]) => {
        const target = targets[source];
        if (!target || value === undefined) return;
        const keys = [...target.aliases, ...(target.form ? [target.form] : [])];
        if (keys.some(key => (fieldVersions.current[key.toUpperCase()] || 0) !== (versions[key.toUpperCase()] || 0))) return;
        const fields = configuredFields.filter(field => field.section === 'header' && target.aliases.includes(field.key.toUpperCase()));
        if (fields.length) {
          if (target.form) updateForm(target.form, value as never);
          fields.forEach(field => updateConfiguredValue('header', field.key, value));
        } else {
          const draftKey = source === 'ARBPL' ? 'VAPLZ' : source === 'INGRP' ? 'INGPR' : source === 'TPLNR_DESCRIPTION' ? 'PLTXT' : source === 'EQUNR_DESCRIPTION' ? 'EQKTX' : source;
          setUiFields(previous => ({ ...previous, [draftKey]: value }));
        }
      });
    } catch (error) {
      if (sequence === lookupSequence.current && equipmentInput.current?.trim() === entered) setEquipmentError(workOrderMessage(error instanceof Error ? error.message : 'Equipment lookup failed'));
    } finally {
      if (sequence === lookupSequence.current) { lookupPending.current = ''; setEquipmentLoading(false); }
    }
  };
  const equipmentKeyDown: React.KeyboardEventHandler<HTMLInputElement> = event => {
    if (event.key !== 'Enter') return;
    event.preventDefault(); event.stopPropagation();
    void runEquipmentLookup(event.currentTarget.value);
  };
  const equipmentFeedback = <>{equipmentLoading && <span role="status" className="flex items-center gap-1 text-xs"><RingSpinner className="h-3 w-3 " />Loading Equipment details…</span>}{equipmentError && <p role="alert" className="text-xs text-destructive">{equipmentError}</p>}</>;
  const runControlKeyLookup = async (workCenter: string) => {
    const entered = workCenter.trim();
    if (!entered || controlKeyPending.current === entered || saving) return;
    const sequence = ++controlKeySequence.current;
    controlKeyPending.current = entered;
    const versions = { ...fieldVersions.current };
    setControlKeyLoading(true);
    setControlKeyError('');
    try {
      const values = await fetchWorkOrderControlKey(entered);
      if (sequence !== controlKeySequence.current || values.STEUS === undefined) return;
      const value = values.STEUS;
      if ((fieldVersions.current.STEUS || 0) !== (versions.STEUS || 0)) return;
      const headerSteus = configuredFields.filter(field => field.section === 'header' && field.key.toUpperCase() === 'STEUS');
      if (headerSteus.length) headerSteus.forEach(field => updateConfiguredValue('header', field.key, value));
      else setUiFields(previous => ({ ...previous, STEUS: value }));
      const opSteus = configuredFields.find(field => field.section === 'operations' && field.key.toUpperCase() === 'STEUS');
      const opRows = Array.isArray(configuredPayload.OPERATIONS) ? configuredPayload.OPERATIONS as Record<string, unknown>[] : [];
      if (opSteus) opRows.forEach((row, index) => { if (!String(row?.[opSteus.key] ?? '').trim()) updateConfiguredValue('operations', opSteus.key, value, index); });
    } catch (error) {
      if (sequence === controlKeySequence.current) setControlKeyError(workOrderMessage(error instanceof Error ? error.message : 'Control Key lookup failed'));
    } finally {
      if (sequence === controlKeySequence.current) { controlKeyPending.current = ''; setControlKeyLoading(false); }
    }
  };
  const controlKeyKeyDown: React.KeyboardEventHandler<HTMLInputElement> = event => {
    if (event.key !== 'Enter') return;
    event.preventDefault(); event.stopPropagation();
    void runControlKeyLookup(event.currentTarget.value);
  };
  const controlKeyFeedback = <>{controlKeyLoading && <span role="status" className="flex items-center gap-1 text-xs"><RingSpinner className="h-3 w-3 " />Loading Control Key…</span>}{controlKeyError && <p role="alert" className="text-xs text-destructive">{controlKeyError}</p>}</>;
  const isWorkCenterKey = (key: string) => ['VAPLZ', 'GEWRK', 'MWRK_CENT', 'ARBPL'].includes(key.toUpperCase());
  const lookupKeyDown = (key: string) => ['EQUNR', 'EQUIPMET'].includes(key.toUpperCase()) ? equipmentKeyDown : isWorkCenterKey(key) ? controlKeyKeyDown : undefined;
  const lookupFeedback = (key: string) => ['EQUNR', 'EQUIPMET'].includes(key.toUpperCase()) ? equipmentFeedback : isWorkCenterKey(key) ? controlKeyFeedback : null;
  const changeUiField = (key: string, value: string) => {
    noteField(key);
    if (notificationMalfunction && key in notificationMalfunction) notificationMalfunctionEdits.current[key] = value;
    if (isEditMode && !isDisplayMode && ['VAPLZ', 'GEWRK', 'MWRK_CENT'].includes(key.toUpperCase())) setMainWorkCenterText(null);
    if (['EQUNR', 'EQUIPMET'].includes(key)) equipmentInput.current = value;
    setUiFields(previous => ({ ...previous, [key]: value }));
  };
  const referenceColumns = {
    operations: [['ACTIVITY', 'Operation'], ['LTXA1', 'Operation Text'], ['LARNT', 'Activity Type'], ['WORKHOURS', 'Work'], ['ANZZL', 'Number'], ['ARBEH', 'Unit'], ['ARBPL', 'Work Center'], ['WERKS', 'Plant'], ['STEUS', 'Control Key'], ['DAUNO', 'Duration']],
    components: [['ITEMNO', 'Item'], ['MATNR', 'Material'], ['MATXT', 'Description'], ['MENGE', 'Quantity'], ['EINHEIT', 'Unit'], ['PRODUCTTYPE', 'Product Type'], ['LGORT', 'Storage Location'], ['WERKS', 'Plant'], ['BDTER', 'Requirement Date']],
  };
  const fieldsBySection = (section: WorkOrderConfiguredField['section']): WorkOrderConfiguredField[] => {
    const configured = configuredFields.filter(field => field.section === section);
    if (!isEditMode || section === 'header' || createLayoutConfig?.fields?.length) return configured;
    const missing = referenceColumns[section].filter(([key]) => !configured.some(field => field.key.toUpperCase() === key));
    return [...configured, ...missing.map(([key, label]) => ({ key, label, path: `ui.${section}.${key}`, section, dataType: key === 'BDTER' ? 'date' : 'string', required: false }))];
  };
  const configuredRows = (section: 'operations' | 'components') => {
    const key = section === 'operations' ? 'OPERATIONS' : 'COMPONENTS';
    const configured = Array.isArray(configuredPayload[key]) ? configuredPayload[key] as Record<string, unknown>[] : [];
    if (!isEditMode) return configured;
    // Edit/Display: the Change template is flat, so live SAP rows supply cell values; screen edits stay on top.
    const live = pickByAliases(liveDetails, [key]);
    const liveRows = Array.isArray(live) ? live as Record<string, unknown>[] : [];
    return Array.from({ length: Math.max(configured.length, liveRows.length) }, (_, i) => ({ ...(liveRows[i] || {}), ...(configured[i] || {}) }));
  };
  // Work center and unit fields accept free text even when the configured sample value looks numeric.
  const isFreeTextKey = (key: string) => ['GEWRK', 'ARBEH', 'DAUNE', 'UN_WORK', 'DURATION_NORMAL_UNIT', 'OP_INCR', 'AUFKT'].includes(key.toUpperCase());
  const fieldInputType = (field: WorkOrderConfiguredField) => {
    if (isFreeTextKey(field.key)) return 'text';
    if (/date/i.test(field.dataType) || ['GSTRP', 'GLTRP', 'BDTER', 'AUSVN', 'STRMLFNDATE', 'AUSBS', 'ENDMLFNDATE', 'STRMN', 'DESSTDATE', 'LTRMN', 'DESENDDATE', 'QMDAT', 'NOTIF_DATE'].includes(field.key.toUpperCase())) return 'date';
    if (/time|tims/i.test(field.dataType) || /time/i.test(field.key) || ['MZEIT', 'AUZTV', 'AUZTB'].includes(field.key.toUpperCase())) return 'time';
    if (/int|decimal|number|float/i.test(field.dataType)) return 'number';
    return 'text';
  };
  const displayFieldValue = (field: WorkOrderConfiguredField, value: unknown) => {
    const raw = String(value ?? '');
    if (/^0000-?00-?00$/.test(raw) || (isEditMode && raw === '00:00:00')) return '';
    if (fieldInputType(field) === 'date') return raw.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
    return fieldInputType(field) === 'time' ? raw.replace(/^(\d{2})(\d{2})(\d{2})$/, '$1:$2:$3') : raw;
  };
  const normalizedFieldValue = (field: WorkOrderConfiguredField, value: string) => {
    if (fieldInputType(field) === 'date') return value.replace(/-/g, '');
    if (!isFreeTextKey(field.key) && /int|decimal|number|float/i.test(field.dataType)) return value === '' ? '' : Number(value);
    return value;
  };
  const notificationEyeButton = (qmnum: string) => <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" aria-label="View notification" title={`View notification ${qmnum}`} onClick={() => navigate(`/notifications/${encodeURIComponent(qmnum)}/display`)}><Eye className="h-4 w-4" /></Button>;
  const headerBindings: Record<string, { value: unknown; update: (value: string) => void }> = {
    AUFNR: { value: form.OrderNumber, update: value => updateForm('OrderNumber', value) },
    AUART: { value: form.OrderType, update: value => { updateForm('OrderType', value); if (!isDisplayMode) { loadOrderTypeActivities(value); if (isBreakdownOrderType(value)) breakdownPrefillRef.current(); } } },
    KTEXT: { value: form.Description, update: value => updateForm('Description', value) },
    PRIOK: { value: form.Priority, update: value => updateForm('Priority', value as Priority) },
    QMNUM: { value: form.NotificationNumber, update: value => updateForm('NotificationNumber', value) },
    TPLNR: { value: form.FunctionalLocation, update: value => updateForm('FunctionalLocation', value) },
    EQUNR: { value: form.Equipment, update: value => updateForm('Equipment', value) },
    INGPR: { value: form.PlannerGroup, update: value => updateForm('PlannerGroup', value) },
    IWERK: { value: form.PlanningPlant, update: value => updateForm('PlanningPlant', value) },
    VAPLZ: { value: form.WorkCenter, update: value => updateForm('WorkCenter', value) },
    // Main Work Center shows the selected order's live value; edits still update the configured GEWRK key.
    GEWRK: { value: form.WorkCenter, update: value => { updateForm('WorkCenter', value); if (Object.keys(configuredPayload).some(key => key.toUpperCase() === 'GEWRK')) updateConfiguredValue('header', 'GEWRK', value); } },
    ILART: { value: form.MaintenanceActivityType, update: value => updateForm('MaintenanceActivityType', value) },
    GSTRP: { value: form.StartDate, update: value => updateForm('StartDate', value) },
    GLTRP: { value: form.EndDate, update: value => updateForm('EndDate', value) },
    number: { value: form.OrderNumber, update: value => updateForm('OrderNumber', value) },
    text: { value: form.Description, update: value => updateForm('Description', value) },
    plngrp: { value: form.PlannerGroup, update: value => updateForm('PlannerGroup', value) },
    mwrk_cent: { value: form.WorkCenter, update: value => updateForm('WorkCenter', value) },
    plant: { value: form.PlanningPlant, update: value => updateForm('PlanningPlant', value) },
    priok: { value: form.Priority, update: value => updateForm('Priority', value as Priority) },
    equipmet: { value: form.Equipment, update: value => updateForm('Equipment', value) },
    funct_loc: { value: form.FunctionalLocation, update: value => updateForm('FunctionalLocation', value) },
    ilart: { value: form.MaintenanceActivityType, update: value => updateForm('MaintenanceActivityType', value) },
    gstrp: { value: form.StartDate, update: value => updateForm('StartDate', value) },
    gltrp: { value: form.EndDate, update: value => updateForm('EndDate', value) },
  };
  const operationColumns = arrangeOperationColumns(fieldsBySection('operations'));
  // Create screen only: Activity Type is not shown; its value still travels in the payload unchanged.
  const isActivityTypeKey = (key: string) => ['LARNT', 'ACTTYPE', 'ACTIVITY_TYPE'].includes(key.toUpperCase());
  const operationControlKey = (idx: number) => {
    const col = operationColumns.find(c => (c.aliases ?? []).includes('STEUS'));
    if (!col) return '';
    const draft = uiFields[`operations.${idx}.${col.id}`];
    const configured = col.field ? pickByAliases(configuredRows('operations')[idx] || {}, col.aliases ?? []) : '';
    const live = isEditMode ? liveRowCellValue(liveRows(liveDetails, 'OPERATIONS')[idx], col.aliases ?? []) : '';
    return String(draft ?? (configured || live) ?? '').trim().toUpperCase();
  };
  const hasPm03Operation = operations.some((_, idx) => operationControlKey(idx) === 'PM03');
  const baseOperationColumns = hasPm03Operation ? operationColumns : operationColumns.filter(c => !c.pm03Only);
  const visibleOperationColumns = isEditMode ? baseOperationColumns : baseOperationColumns.filter(c => !(c.aliases ?? []).some(isActivityTypeKey) && !(c.field && isActivityTypeKey(c.field.key)));
  const componentColumns = arrangeComponentColumns(fieldsBySection('components'), isEditMode);
  // Operations tab shows only the fixed SAP layout columns; other keys stay in the payload.
  const extraOperationKeys: string[] = [];
  void HIDDEN_OPERATION_KEYS;
  const extraComponentKeys: string[] = [];
  const [externalOpIndex, setExternalOpIndex] = useState<number | null>(null);
  const [externalCompIndex, setExternalCompIndex] = useState<number | null>(null);
  const operationBindings: Record<string, keyof Operation> = {
    ACTIVITY: 'OperationNumber', LTXA1: 'OperationText', LARNT: 'ActivityType',
    WORKHOURS: 'WorkHours', ANZZL: 'NumberOfPersons', ARBEH: 'Unit',
  };
  const componentBindings: Record<string, keyof Component> = {
    ITEMNO: 'ItemNumber', MATNR: 'ComponentNumber', MATXT: 'Description', MENGE: 'Quantity',
    EINHEIT: 'Unit', PRODUCTTYPE: 'ProductType', LGORT: 'StorageLocation',
  };


  const headerFields = fieldsBySection('header');
  const centralOrder = ['AUART', 'AUFNR', 'NUMBER', 'KTEXT', 'TEXT'];
  const centralFields = headerFields.filter(field => workOrderFieldGroup(field) === 'central')
    .sort((a, b) => centralOrder.indexOf(a.key.toUpperCase()) - centralOrder.indexOf(b.key.toUpperCase()));
  if (isEditMode && !createLayoutConfig?.fields?.length) {
    for (const [key, label, aliases] of [['AUART', 'Order Type', ['AUART']], ['AUFNR', 'Order Number', ['AUFNR', 'NUMBER']], ['KTEXT', 'Description', ['KTEXT', 'TEXT']]] as const) {
      if (!centralFields.some(field => aliases.some(alias => alias === field.key.toUpperCase()))) centralFields.push({ key, label, path: `ui.header.${key}`, section: 'header', dataType: 'string', required: false });
    }
  }
  // Edit and Display both show the live SAP detail row; template values only fill gaps and user edits win.
  const editedHeader = Object.fromEntries(Object.keys(hydrationOverlays.current).map(key => [key, configuredPayload[key]]));
  const liveSource: Record<string, unknown> = isEditMode
    ? { ...((savedWorkOrder as unknown as Record<string, unknown>) || {}), ...configuredPayload, ...liveDetails, ...editedHeader }
    : { ...((savedWorkOrder as unknown as Record<string, unknown>) || {}), ...configuredPayload };
  const headerValue = (key: string) => isEditMode && !(key in hydrationOverlays.current) ? pickByAliases(liveDetails, [key]) ?? configuredPayload[key] : configuredPayload[key];
  // Maintenance Plant (SWERK) follows the Plant box until the user sets it directly; a non-blank SAP value is never overwritten.
  const swerkTouched = useRef(false);
  const plantForSwerk = String(headerValue('VAWRK') ?? headerValue('IWERK') ?? form.PlanningPlant ?? '').trim();
  const currentSwerk = String(headerValue('SWERK') ?? '').trim();
  useEffect(() => {
    if (isDisplayMode || swerkTouched.current || !plantForSwerk || currentSwerk === plantForSwerk) return;
    if (currentSwerk && !('SWERK' in hydrationOverlays.current)) return;
    updateConfiguredValue('header', 'SWERK', plantForSwerk);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plantForSwerk, isDisplayMode]);
  const fieldForAliases = (aliases: string[]) => {
    const locationAliases = aliases[0] === 'ABCKZ' ? [...aliases, 'ABCINDIC', 'ABCIND'] : isDisplayMode ? aliases : aliases[0] === 'EQFNR' ? [...aliases, 'SORTFIELD'] : aliases;
    return headerFields.find(field => workOrderFieldGroup(field) !== 'central' && locationAliases.some(alias => alias.toUpperCase() === field.key.toUpperCase()));
  };
  const incrementInitialized = useRef(false);
  useEffect(() => {
    if (isDisplayMode || incrementInitialized.current || (isEditMode ? loadingDetails : !createConfig)) return;
    const field = fieldForAliases(['OP_INCR', 'AUFKT']);
    const key = field?.key ?? 'OP_INCR';
    if (key in hydrationOverlays.current || 'OP_INCR' in uiFields) {
      incrementInitialized.current = true;
      return;
    }
    const current = isEditMode ? pickByAliases(liveDetails, ['OP_INCR', 'AUFKT']) ?? configuredPayload[key] : configuredPayload[key];
    if (current != null && String(current).trim() !== '') {
      incrementInitialized.current = true;
      return;
    }
    let initial = '0010';
    if (!isEditMode && createConfig) {
      const body = buildRequestBody(createConfig) as Record<string, unknown>;
      const rootKey = (createConfig.bodyRootKey || '').trim();
      const source = rootKey && body?.[rootKey] && typeof body[rootKey] === 'object' ? body[rootKey] as Record<string, unknown> : body;
      const configured = pickByAliases(source || {}, ['OP_INCR', 'AUFKT']);
      if (configured != null && typeof configured !== 'object' && String(configured).trim()) initial = String(configured);
    }
    incrementInitialized.current = true;
    if (field && !field.path.startsWith('ui.')) updateConfiguredValue('header', key, initial);
    else changeUiField('OP_INCR', initial);
  }, [isDisplayMode, isEditMode, loadingDetails, createConfig, configuredFields, liveDetails, configuredPayload, uiFields]);
  const mainWorkCenterField = fieldForAliases(['VAPLZ', 'GEWRK', 'MWRK_CENT']);
  // Match the Person responsible card's control, including its UI-only fallback and current edits.
  const mainWorkCenterRaw = mainWorkCenterField
    ? mainWorkCenterField.path.startsWith('ui.')
      ? uiFields[mainWorkCenterField.key.toUpperCase()] ?? headerBindings[mainWorkCenterField.key]?.value ?? pickByAliases(liveSource, [mainWorkCenterField.key])
      : headerBindings[mainWorkCenterField.key]?.value ?? headerValue(mainWorkCenterField.key)
    : uiFields.VAPLZ ?? pickByAliases(liveSource, ['VAPLZ', 'GEWRK', 'MWRK_CENT']);
  const mainWorkCenterValue = mainWorkCenterRaw == null || typeof mainWorkCenterRaw === 'object' ? '' : String(mainWorkCenterRaw).trim();
  const mainWorkCenterDescription = mainWorkCenterText?.order === decodedOrderNumber && mainWorkCenterText.code === mainWorkCenterValue ? mainWorkCenterText.text : '';
  // Read/write a Malfunction slot through the same path the box itself uses.
  const slotIO = (aliases: readonly string[]) => {
    const list = [...aliases];
    const field = fieldForAliases(list);
    if (!field) {
      const key = list[0].toUpperCase();
      const raw = uiFields[key] ?? pickByAliases(notificationMalfunction || {}, list) ?? pickByAliases(liveSource, list);
      return { value: raw === undefined || raw === null || typeof raw === 'object' ? '' : String(raw), set: (next: string) => changeUiField(key, next) };
    }
    const binding = headerBindings[field.key];
    const uiOnly = field.path.startsWith('ui.');
    const draftKey = field.key.toUpperCase();
    let raw = uiOnly ? uiFields[draftKey] ?? binding?.value ?? pickByAliases(notificationMalfunction || {}, list) ?? pickByAliases(liveSource, [field.key]) : binding?.value ?? headerValue(field.key);
    const malfunctionSlot = WORK_ORDER_MALFUNCTION_FIELDS.some(({ aliases }) => aliases.some(alias => list.includes(alias)));
    if (malfunctionSlot && isEditMode && !(field.key in hydrationOverlays.current) && !(draftKey in uiFields) && (raw === undefined || raw === null || String(raw).trim() === '')) {
      raw = list.map(alias => pickByAliases(liveDetails, [alias])).find(value => value !== undefined && value !== null && String(value).trim() !== '' && typeof value !== 'object') ?? raw;
    }
    const value = raw === undefined || raw === null || typeof raw === 'object' ? '' : String(raw);
    return { value, set: (next: string) => uiOnly ? changeUiField(draftKey, next) : binding ? binding.update(next) : updateConfiguredValue('header', field.key, normalizedFieldValue(field, next)) };
  };
  breakdownPrefillRef.current = () => {
    const now = currentMalfunctionStart();
    const [start, time] = [slotIO(BREAKDOWN_REQUIRED_SLOTS[0].aliases), slotIO(BREAKDOWN_REQUIRED_SLOTS[1].aliases)];
    if (!start.value.trim() || /^0+$/.test(start.value.replace(/-/g, ''))) start.set(now.date);
    if (!time.value.trim() || (isEditMode && time.value === '00:00:00')) time.set(now.time);
  };
  breakdownMissingRef.current = () => missingBreakdownFields(formRef.current.OrderType, {
    start: slotIO(BREAKDOWN_REQUIRED_SLOTS[0].aliases).value,
    time: isEditMode && slotIO(BREAKDOWN_REQUIRED_SLOTS[1].aliases).value === '00:00:00' ? '' : slotIO(BREAKDOWN_REQUIRED_SLOTS[1].aliases).value,
    breakdown: slotIO(BREAKDOWN_REQUIRED_SLOTS[2].aliases).value,
  });
  const slottedPaths = new Set(workOrderSapSections.flatMap(section => section.slots.map(slot => fieldForAliases(slot.aliases)?.path).filter(Boolean) as string[]));
  const locationInputValue = (aliases: string[]) => {
    const field = fieldForAliases(aliases);
    const touched = aliases[0] in uiFields || (field && field.key in hydrationOverlays.current);
    return isEditMode && !touched ? workOrderFetchDisplayValue(liveDetails, aliases) : slotIO(aliases).value;
  };
  const collectLocationValues = () => ({ ABCINDIC: locationInputValue(['ABCKZ']), SORTFIELD: locationInputValue(['EQFNR']) });
  if (isEditMode) headerFields.forEach(field => {
    if (Object.values(workOrderFetchDisplayFields).some(mapping => mapping.key === field.key.toUpperCase()) || field.key.toUpperCase() === 'ABCIND') slottedPaths.add(field.path);
  });
  const placedPaths = new Set<string>();
  const sapSlotControl = (aliases: string[], label: string, id: string, size: string, readOnlyText = false, checkbox = false, choice?: { kind: 'radio' | 'select'; options: { value: string; label: string }[] }) => {
    const field = readOnlyText ? undefined : fieldForAliases(aliases);
    // Both controls own the same SAP header value, even when layout mappings omit it.
    if (aliases.includes('ORDPLANID')) {
      const key = field?.key ?? Object.keys(configuredPayload).find(key => key.toUpperCase() === 'ORDPLANID') ?? 'ORDPLANID';
      const raw = headerValue(key) ?? pickByAliases(liveSource, aliases);
      const value = raw === undefined || raw === null || typeof raw === 'object' ? '' : String(raw).trim();
      const onChange = (next: string) => updateConfiguredValue('header', key, next);
      if (choice?.kind === 'select') return <select id={id} aria-label={label} value={['1', '2'].includes(value) ? value : ''} onChange={event => onChange(event.target.value)} className="h-7 text-xs w-48 rounded-md border border-input bg-background px-2"><option value="" />{choice.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select>;
      if (choice?.kind === 'radio') return <div role="radiogroup" aria-label={label} className="work-order-planning-options">{choice.options.map(option => <label key={option.value} className="work-order-planning-option"><input type="radio" name={id} value={option.value} checked={value === option.value} disabled={isDisplayMode} onChange={() => onChange(option.value)} />{option.label}</label>)}</div>;
      return <Input id={id} aria-label={label} value={value} onChange={event => onChange(event.target.value)} className="h-7 text-xs w-32" />;
    }
    const mapped = field && !field.path.startsWith('ui.');
    const draftKey = aliases[0].toUpperCase();
    const binding = mapped ? headerBindings[field.key] : undefined;
    const raw = mapped ? binding?.value ?? headerValue(field.key) : uiFields[draftKey] ?? pickByAliases(notificationMalfunction || {}, aliases) ?? pickByAliases(liveSource, aliases);
    const liveAlt = isEditMode && (raw === undefined || raw === null || String(raw).trim() === '') && !(field && field.key in hydrationOverlays.current) && !(draftKey === 'OP_INCR' && draftKey in uiFields)
      ? aliases.map(alias => pickByAliases(liveDetails, [alias])).find(v => v !== undefined && v !== null && String(v).trim() !== '' && typeof v !== 'object')
      : undefined;
    const rawText = liveAlt !== undefined ? String(liveAlt) : raw === undefined || raw === null || typeof raw === 'object' ? '' : String(raw);
    // SAP blank dates/times (0000-00-00, 00:00:00) show as empty, never as fake values.
    // Process Group 0 is SAP's empty placeholder, shown blank (display only).
    const value = /^0000-?00-?00$/.test(rawText) || (isEditMode && rawText === '00:00:00') || (draftKey === 'PROCESS_GROUP' && /^0+$/.test(rawText.trim())) ? '' : rawText;
    const onChange = (next: string) => mapped ? (binding ? binding.update(next) : updateConfiguredValue('header', field.key, normalizedFieldValue(field, next))) : changeUiField(draftKey, next);
    if (checkbox) return <Checkbox id={id} aria-label={label} checked={['X', 'TRUE', '1'].includes(value.toUpperCase())} onCheckedChange={checked => onChange(checked ? 'X' : '')} />;
    if (choice?.kind === 'radio') return <div role="radiogroup" aria-label={label} className="grid gap-1">{choice.options.map(option => <label key={option.value} className="flex items-center gap-2 text-xs"><input type="radio" name={id} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />{option.label}</label>)}</div>;
    if (choice?.kind === 'select') return <select id={id} aria-label={label} value={value} onChange={event => onChange(event.target.value)} className="h-7 text-xs w-48 rounded-md border border-input bg-background px-2"><option value="" />{choice.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select>;
    const width = { xs: 'w-20', sm: 'w-32', md: 'w-48', lg: 'w-72' }[size] ?? 'w-48';
    const isTime = mapped ? fieldInputType(field) === 'time' : /time/i.test(label);
    const fetchDisplay = isEditMode && workOrderFetchDisplayFields[draftKey];
    const fetchDisplayTouched = draftKey in uiFields || (field && field.key in hydrationOverlays.current);
    const shownInputValue = !isDisplayMode && ['ABCKZ', 'EQFNR'].includes(draftKey) ? locationInputValue(aliases) : fetchDisplay
      ? !fetchDisplayTouched
        ? workOrderFetchDisplayValue(liveDetails, aliases)
        : String(mapped ? displayFieldValue(field, raw) : uiFields[draftKey] ?? '')
      : String(mapped ? displayFieldValue(field, liveAlt ?? raw) : value);
    const inputValue = isTime && !mapped ? shownInputValue.replace(/^(\d{2})(\d{2})(\d{2})$/, '$1:$2:$3') : shownInputValue;
    const inputClass = `h-7 text-xs ${readOnlyText ? 'flex-1 min-w-[160px]' : width}`;
    if (!isDisplayMode && draftKey === 'ABCKZ') return <Select value={inputValue === '' ? '__blank__' : inputValue} onValueChange={next => onChange(next === '__blank__' ? '' : next)}>
      <SelectTrigger id={id} aria-label={label} className={inputClass}><SelectValue><span>{inputValue}</span></SelectValue></SelectTrigger>
      <SelectContent>
        <SelectItem value="__blank__">Clear selection</SelectItem>
        {inputValue && !workOrderAbcIndicatorOptions.some(option => option.value === inputValue) ? <SelectItem value={inputValue}>{inputValue}</SelectItem> : null}
        {workOrderAbcIndicatorOptions.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>;
    const input = isTime
      ? <SapTimeInput id={id} aria-label={label} value={inputValue} onChange={onChange} onKeyDown={lookupKeyDown(draftKey)} className={inputClass} triggerClassName="h-7 w-7" />
      : <Input id={id} aria-label={label} value={inputValue} onChange={event => onChange(event.target.value)} onKeyDown={lookupKeyDown(draftKey)} className={inputClass} />;
    const f4 = readOnlyText || isDisplayMode ? null : workOrderF4Field(draftKey);
    const shownValue = inputValue.trim();
    if (draftKey.toUpperCase() === 'QMNUM' && shownValue) return <span className="work-order-notification-value inline-flex items-center gap-1">{input}{notificationEyeButton(shownValue)}</span>;
    return f4 ? <span className="inline-flex items-center gap-1">{input}<SapF4PickerButton field={f4} label={workOrderF4Label(f4)} onSelect={onChange} allowedValues={f4 === 'ilart' ? orderTypeActivities : null} /></span> : input;
  };
  const renderSapRows = (section: typeof workOrderSapSections[number]) => <section key={section.key} className={`work-order-section work-order-sap-box${section.key === 'sap-planning-indicator' ? ' work-order-planning-indicator' : ''}`} aria-label={section.title}>
    <h2 className="work-order-section-title">{section.title}</h2>
    <fieldset disabled={!isDisplayMode && ['sap-admin', 'sap-parameters'].includes(section.key)} className="m-0 min-w-0 border-0 p-0"><div className={section.key === 'sap-cockpit' ? 'flex flex-wrap items-center gap-x-8 gap-y-2' : section.rowCols === 2 ? 'grid gap-1.5 md:grid-cols-2 md:gap-x-8' : 'grid gap-1.5'}>{section.slots.map((slot, index) => {
      // Organization presentation only; preserve PROCESS_GROUP data and mappings.
      if (slot.aliases.includes('PROCESS_GROUP')) return null;
      // Control presentation only; retain NETWORK_PROFILE values and SAP mappings.
      if (slot.aliases.includes('NETWORK_PROFILE')) return null;
      const id = `work-order-sap-${section.key}-${index}`;
      const label = isEditMode ? workOrderFetchDisplayFields[slot.aliases[0]]?.label ?? slot.label : slot.label;
      return <div key={id} className="flex flex-wrap items-center gap-2">
        {slot.kind !== 'radio' && <Label htmlFor={id} className="text-xs w-40 shrink-0">{label}</Label>}
        {sapSlotControl(slot.aliases, label, id, slot.size ?? 'md', false, slot.kind === 'checkbox', (slot.kind === 'radio' || slot.kind === 'select') && slot.options ? { kind: slot.kind, options: slot.options } : undefined)}
        {slot.pairAliases && <><span className="text-xs text-muted-foreground">/</span>{sapSlotControl(slot.pairAliases, `${slot.label} operation`, `${id}-pair`, 'xs')}</>}
        {slot.textAliases && sapSlotControl(slot.textAliases, `${slot.label} description`, `${id}-text`, 'lg', true)}
        {slot.inline && <><Label htmlFor={`${id}-inline`} className="text-xs ml-4">{slot.inline.label}</Label>{sapSlotControl(slot.inline.aliases, slot.inline.label, `${id}-inline`, slot.inline.size ?? 'xs')}</>}
        {lookupFeedback(slot.aliases[0].toUpperCase())}
      </div>;
    })}</div></fieldset>
  </section>;
  const renderPrioritySelect = (id: string, value: unknown, onChange: (value: string) => void) => <Select value={String(value ?? '')} onValueChange={onChange}><SelectTrigger id={id}><SelectValue placeholder="Select priority" /></SelectTrigger><SelectContent>{value && !['1', '2', '3', '4'].includes(String(value)) ? <SelectItem value={String(value)}>{String(value)}</SelectItem> : null}<SelectItem value="1">1 - Very High</SelectItem><SelectItem value="2">2 - High</SelectItem><SelectItem value="3">3 - Medium</SelectItem><SelectItem value="4">4 - Low</SelectItem></SelectContent></Select>;
  const renderSapSlot = (section: typeof workOrderSapSections[number], slot: typeof section.slots[number], index: number) => {
      // Hide Previous Call visually only; retain slot metadata and SAP values/mappings.
      if (slot.aliases.includes('PREV_CALL')) return null;
      const field = fieldForAliases(slot.aliases);
      if (section.key === 'sap-malfunction' && WORK_ORDER_MALFUNCTION_FIELDS.some(({ aliases }) => aliases.some(alias => slot.aliases.includes(alias)))) {
        const control = slotIO(slot.aliases);
        const id = `work-order-sap-${section.key}-${index}`;
        return <div key={id} className="work-order-field">
          <Label htmlFor={id} className="text-xs">{slot.label}{field?.required || (!isDisplayMode && isBreakdownRequiredKey(form.OrderType, slot.aliases[0])) ? ' *' : ''}</Label>
          <WorkOrderDraftInput id={id} label={slot.label} value={control.value} onChange={control.set} />
        </div>;
      }
      // Description boxes are filled by lookups/SAP only; locked so users cannot type in them (values and payloads unchanged).
      const lockedText = slot.aliases.some(a => ['PLTXT', 'TPLNR_DESCRIPTION', 'EQKTX', 'EQUNR_DESCRIPTION'].includes(a.toUpperCase()));
      if (lockedText) return <fieldset key={`${section.key}-${index}`} disabled className="m-0 min-w-0 border-0 p-0 [&_input]:bg-muted [&_input]:opacity-100 [&_input]:cursor-not-allowed">{field ? renderHeaderField(field, `${section.key}-${index}`) : <div className="work-order-field"><Label htmlFor={`work-order-sap-${section.key}-${index}`} className="text-xs">{slot.label}</Label><WorkOrderDraftInput id={`work-order-sap-${section.key}-${index}`} label={slot.label} value={uiFields[slot.aliases[0].toUpperCase()] ?? (() => { const r = pickByAliases(liveSource, slot.aliases); return r === undefined || typeof r === 'object' ? '' : String(r); })()} onChange={() => undefined} /></div>}</fieldset>;
      if (field) return <div key={`${section.key}-${index}`}>{renderHeaderField(field, `${section.key}-${index}`, section.tab === 'planning' ? slot.aliases : undefined)}</div>;
      const raw = uiFields[slot.aliases[0].toUpperCase()] ?? (isEditMode && section.tab === 'planning' ? pickByAliases(liveDetails, slot.aliases) : undefined) ?? pickByAliases(notificationMalfunction || {}, slot.aliases) ?? pickByAliases(liveSource, slot.aliases);
      const shown = raw === undefined || typeof raw === 'object' ? '' : String(raw);
      const draftKey = slot.aliases[0].toUpperCase();
      const shownValue = uiFields[draftKey] ?? shown;
      const id = `work-order-sap-${section.key}-${index}`;
      return <div key={id} className={`work-order-field${section.key === 'sap-person' && draftKey === 'QMNUM' ? ' work-order-notification-field' : ''}`}>
        <Label htmlFor={id} className="text-xs">{slot.label}{!isDisplayMode && isBreakdownRequiredKey(form.OrderType, draftKey) ? ' *' : ''}</Label>
        {isEditMode && !isDisplayMode && draftKey === 'PRIOK' ? renderPrioritySelect(id, shownValue, value => changeUiField(draftKey, value)) : <WorkOrderDraftInput id={id} label={slot.label} value={isDisplayMode && draftKey === 'PRIOK' ? formatWorkOrderPriority(shownValue) : shownValue} onChange={value => changeUiField(draftKey, value)} onKeyDown={lookupKeyDown(draftKey)} />}
        {lookupFeedback(draftKey)}
      </div>;
  };
  const renderSapSection = (section: typeof workOrderSapSections[number]) => {
    // Control presentation only; retain the section and RSORD binding metadata.
    if (section.key === 'sap-reservations') return null;
    return section.layout === 'sap-rows' ? renderSapRows(section) : <section key={section.key} className={`work-order-section work-order-sap-box work-order-cols-${section.cols ?? 2}`} aria-label={section.title}>
    <h2 className="work-order-section-title">{section.title}</h2>
    <fieldset disabled={isEditMode && !isDisplayMode && ['sap-damage', 'sap-notif-dates'].includes(section.key)} className="work-order-section-grid m-0 min-w-0 border-0">{section.slots.map((slot, index) => ({ slot, index })).sort((a, b) => section.key === 'sap-person' ? Number(a.slot.aliases.includes('QMNUM')) - Number(b.slot.aliases.includes('QMNUM')) : 0).map(({ slot, index }) => {
      // Presentation only: hide Plant in every Work Order mode while retaining VAWRK values, defaults and SAP mappings.
      if (section.key === 'sap-person' && slot.aliases.includes('VAWRK')) return null;
      if (section.key === 'sap-person' && index < 4) {
        if (index % 2) return null;
        const pairLabel = index === 0 ? 'Planner Group / Planning Plant' : 'Work Centre / Plant';
        const required = section.slots.slice(index, index + 2).some(item => fieldForAliases(item.aliases)?.required);
        return <div key={`${section.key}-pair-${index}`} role="group" aria-label={pairLabel} className="work-order-person-compact-pair">
          <span aria-hidden="true" className="work-order-person-pair-label">{pairLabel}{required ? ' *' : ''}</span>
          <div className="work-order-person-pair-field">{renderSapSlot(section, slot, index)}</div>
          <span aria-hidden="true" className="work-order-person-pair-separator">/</span>
          <div className="work-order-person-pair-field">{renderSapSlot(section, section.slots[index + 1], index + 1)}</div>
        </div>;
      }
      // Keep original slot identities/bindings; only the visible responsibility rows move.
      if (section.key === 'sap-person') return <div key={`${section.key}-${index}`} className="work-order-person-single-field">{renderSapSlot(section, slot, index)}</div>;
      return renderSapSlot(section, slot, index);
    })}</fieldset>
  </section>;
  };
  const renderSapTable = (table: typeof workOrderSapTables[number]) => {
    const rowsRaw = pickByAliases(liveSource, table.aliases);
    const liveRows = sapTableRows(rowsRaw);
    const rows = uiTables[table.title] ?? liveRows;
    const changeRows = (next: Record<string, unknown>[]) => setUiTables(previous => ({ ...previous, [table.title]: next }));
    return <section key={table.title} className="work-order-section" aria-label={table.title}>
      <div className="flex items-center justify-between gap-2"><h2 className="work-order-section-title">{table.title}</h2>{<Button size="sm" variant="outline" aria-label={`Add ${table.title} row`} onClick={() => changeRows([...rows, {}])}><Plus className="h-3 w-3 mr-1" />Add</Button>}</div>
      <div className="work-order-table-scroll"><Table><TableHeader><TableRow>{table.columns.map(col => <TableHead key={col.label}>{col.label}</TableHead>)}<TableHead /></TableRow></TableHeader>
        <TableBody>{rows.length ? rows.map((row, idx) => <TableRow key={idx}>{table.columns.map(col => { const v = pickByAliases(row, col.aliases); return <TableCell key={col.label}>{<WorkOrderDraftInput id={`work-order-${table.tab}-${table.title}-${idx}-${col.aliases[0]}`} label={`${col.label} ${idx + 1}`} value={v} onChange={value => changeRows(rows.map((current, index) => index === idx ? { ...current, [Object.keys(current).find(key => col.aliases.some(alias => alias.toUpperCase() === key.toUpperCase())) || col.aliases[0]]: value } : current))} />}</TableCell>; })}{<TableCell><Button size="icon" variant="ghost" aria-label={`Remove ${table.title} row ${idx + 1}`} onClick={() => changeRows(rows.filter((_, index) => index !== idx))}><Trash2 className="h-4 w-4" /></Button></TableCell>}</TableRow>)
          : <TableRow><TableCell colSpan={table.columns.length + 1} className="text-sm text-muted-foreground">{table.empty}</TableCell></TableRow>}</TableBody></Table></div>
    </section>;
  };
  const renderGroups = (tab: string) => {
    placedPaths.clear();
    const tabSections = workOrderSapSections.filter(section => section.tab === tab);
    const subSections = tabSections.filter(section => section.subTab);
    const splitMode = tab === 'header' && subSections.length > 0;
    const subTabs = subSections.length ? <div key="sub-cards" className="work-order-subcards">
      {subSections.map(section => <div key={section.key} className="work-order-subcard">{renderSapSection(section)}</div>)}
    </div> : null;
    const sections: ReactNode[] = [];
    const rightHalf: ReactNode[] = [];
    tabSections.forEach(section => {
      if (section.key === 'sap-first-operation') return; // hidden from Header Data; values unchanged
      else if (!section.subTab) sections.push(renderSapSection(section));
      else if (section === subSections[0] && !splitMode) sections.push(subTabs);
    });
    const tables = workOrderSapTables.filter(table => table.tab === tab).map(renderSapTable);
    const extras = workOrderGroups.filter(group => group.tab === tab).map(group => {
      const fields = headerFields.filter(field => workOrderFieldGroup(field) === group.key && !slottedPaths.has(field.path));
      if (!fields.length) return null;
      return <section key={group.key} className="work-order-section" aria-label={group.key === 'other' ? group.title : `${group.title} (more)`}>
        <h2 className="work-order-section-title">{group.key === 'other' ? group.title : `${group.title} – other fields`}</h2>
        <div className="work-order-section-grid">{fields.map(field => renderHeaderField(field))}</div>
      </section>;
    });
    if (splitMode) return <>{sections}<div key="split-row" className="work-order-split-row" style={rightHalf.length ? undefined : { gridTemplateColumns: '1fr' }}>
      <div className="work-order-split-left">{subTabs}</div>
      {rightHalf.length > 0 && <div className="work-order-split-right">{rightHalf}</div>}
    </div>{tables}</>;
    return <>{sections}{tables}{extras}</>;
  };
  const renderHeaderField = (field: WorkOrderConfiguredField, instance?: string, planningAliases?: string[]) => {
              if (['PREV_CALL', 'PROCESS_GROUP'].includes(field.key.toUpperCase())) return null;
              const binding = headerBindings[field.key];
              const identity = isEditMode && ['AUFNR', 'NUMBER'].includes(field.key.toUpperCase());
              const uiOnly = field.path.startsWith('ui.');
              const draftKey = identity ? 'ORDER_ID' : field.key.toUpperCase();
              // Planning aliases are read-only bindings; edits still use the configured write key.
              const planningLive = isEditMode && planningAliases && !(field.key in hydrationOverlays.current) && !(draftKey in uiFields)
                ? pickByAliases(liveDetails, planningAliases) : undefined;
              const value = planningLive ?? (identity || uiOnly ? uiFields[draftKey] ?? binding?.value ?? pickByAliases(liveSource, [field.key]) ?? (identity ? decodedOrderNumber : '') : binding?.value ?? headerValue(field.key));
              const onChange = (next: string) => { if (isEditMode && !isDisplayMode && field === mainWorkCenterField) setMainWorkCenterText(null); if (field.key.toUpperCase() === 'SWERK') swerkTouched.current = true; return identity || uiOnly ? changeUiField(draftKey, next) : binding
                ? binding.update(next)
                : updateConfiguredValue('header', field.key, normalizedFieldValue(field, next)); };
              const onF4Select = (next: string, text?: string) => {
                onChange(next);
                if (isEditMode && !isDisplayMode && field === mainWorkCenterField) setMainWorkCenterText({ order: decodedOrderNumber, code: next.trim(), text: (text ?? '').trim() });
              };
    return (
                <div key={field.path} className={`work-order-field ${field.key === 'KTEXT' ? 'work-order-description' : ''} ${field.key.toUpperCase() === 'QMNUM' ? 'work-order-notification-field' : ''}`}>
                  <Label htmlFor={`work-order-${instance || field.path}`} className="text-xs">{displayFieldLabel(field.label)}{field.required || (!isDisplayMode && isBreakdownRequiredKey(form.OrderType, field.key)) ? ' *' : ''}</Label>
                  {field.key.toUpperCase() === 'PRIOK' && (!isDisplayMode || field.key === 'PRIOK') ? renderPrioritySelect(`work-order-${instance || field.path}`, value, onChange) : isEditMode && (uiOnly || ['AUART', 'IWERK', 'INGPR'].includes(field.key)) ? <WorkOrderDraftInput id={`work-order-${instance || field.path}`} label={field.label} value={value} onChange={onChange} onKeyDown={lookupKeyDown(field.key)} /> : field.key === 'KTEXT' ? (
                    <Textarea id={`work-order-${instance || field.path}`} rows={3} value={String(value ?? '')} onChange={event => onChange(event.target.value)} />
                  ) : field.key === 'AUART' ? (
                    <Select value={String(value ?? '')} onValueChange={onChange}><SelectTrigger id={`work-order-${instance || field.path}`}><SelectValue placeholder="Select order type" /></SelectTrigger><SelectContent>{value && !WORK_ORDER_ORDER_TYPES.some(t => t.code === String(value)) ? <SelectItem value={String(value)}>{String(value)}</SelectItem> : null}{WORK_ORDER_ORDER_TYPES.map(t => <SelectItem key={t.code} value={t.code}>{t.code} - {t.description}</SelectItem>)}</SelectContent></Select>
                  ) : (
                    (() => { const shownValue = isDisplayMode && field.key.toUpperCase() === 'PRIOK' ? formatWorkOrderPriority(value) : displayFieldValue(field, value);
                      const input = fieldInputType(field) === 'time'
                      ? <SapTimeInput id={`work-order-${instance || field.path}`} aria-label={displayFieldLabel(field.label)} value={displayFieldValue(field, value)} onChange={onChange} onKeyDown={lookupKeyDown(field.key)} />
                      : <Input id={`work-order-${instance || field.path}`} type={fieldInputType(field)} value={shownValue} onChange={event => onChange(event.target.value)} onKeyDown={lookupKeyDown(field.key)} />;
                    const f4 = isDisplayMode ? null : workOrderF4Field(field.key); if (field.key.toUpperCase() === 'QMNUM' && String(value ?? '').trim()) return <div className="work-order-notification-value flex items-center gap-1">{input}{notificationEyeButton(String(value).trim())}</div>; return f4 ? <div className="flex items-center gap-1">{input}<SapF4PickerButton field={f4} label={workOrderF4Label(f4)} onSelect={onF4Select} allowedValues={f4 === 'ilart' ? orderTypeActivities : null} /></div> : input; })()
                  )}
                  {lookupFeedback(field.key)}
                </div>
              );

  };

  return (
    <div className={`work-order-screen work-order-modern min-w-0 space-y-3 ${isDisplayMode ? 'work-order-mode-display' : isEditMode ? 'work-order-mode-change' : 'work-order-mode-create'}`}>
      <div>
      <div className="work-order-page-heading flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between" role={isEditMode ? 'region' : undefined} aria-label={isEditMode ? (isDisplayMode ? 'Display Work Order header' : 'Change Work Order header') : undefined}>
        <div className="min-w-0">
          <p className="work-order-kicker">{isDisplayMode ? 'Display Maintenance Order' : isEditMode ? 'Change Maintenance Order' : 'Create Maintenance Order'}</p>
          <h1><span className="work-order-number">{decodedOrderNumber || 'New'}</span>{String(headerValue('KTEXT') ?? '').trim() && <span className="work-order-title-text">{String(headerValue('KTEXT'))}</span>}</h1>
          {notificationPrefill?.NotificationNumber && <p className="text-xs text-muted-foreground">Pre-filled from Notification {notificationPrefill.NotificationNumber.replace(/^0+/, '') || notificationPrefill.NotificationNumber} — review and save to create the Work Order.</p>}
          <dl className="work-order-facts">
            {(isEditMode
              ? [['Order Type', 'AUART'], ['Priority', 'PRIOK'], ['Company Code', 'BUKRS'], ['Equipment', 'EQUNR'], ['Maintenance Plant', 'SWERK'], ['Planning Plant', 'IWERK'], ['Main Work Center', 'GEWRK'], ['Functional Location', 'TPLNR'], ['System Status', 'TXT04'], ['User Status', 'STATUS']]
              : [['Order Type', 'AUART'], ['Priority', 'PRIOK'], ['System Status', 'TXT04'], ['User Status', 'STATUS'], ['Company Code', 'BUKRS'], ['Maintenance Plant', 'SWERK'], ['Plant', 'IWERK'], ['Main Work Center', 'GEWRK']]).map(([label, key]) => {
              const isChangeWorkCenter = isEditMode && !isDisplayMode && key === 'GEWRK';
              const isChangePlanningPlant = isEditMode && !isDisplayMode && key === 'IWERK';
              // Do not use the normalized PlanningPlant or template hydration: either can originate from PLANT.
              const planningPlant = 'IWERK' in hydrationOverlays.current ? configuredPayload.IWERK : pickByAliases(liveDetails, ['IWERK']);
              const v = isChangeWorkCenter ? mainWorkCenterValue : String((isChangePlanningPlant ? planningPlant : headerValue(key)) ?? '').trim();
              const displayValue = isEditMode && key === 'PRIOK' ? formatWorkOrderPriority(v) : v;
              // Response-only metadata: never source the inspection lot from a write template or draft.
              const lot = isEditMode && key === 'EQUNR' ? liveDetails.LOT_NO : undefined;
              const lotNumber = typeof lot === 'string' || typeof lot === 'number' ? String(lot).trim() : '';
              if (lotNumber) return <div key={key} data-header-field={key}><dl className="work-order-equipment-lot">
                {v && <div><dt>{label}</dt><dd>{displayValue}</dd></div>}
                <div data-header-field="LOT_NO"><dt>Inspection Lot</dt><dd>{lotNumber}</dd></div>
              </dl></div>;
              return v ? <div key={key} data-header-field={key}><dt>{label}</dt><dd>{displayValue}{isChangeWorkCenter && mainWorkCenterDescription ? <span className="block text-muted-foreground">{mainWorkCenterDescription}</span> : null}</dd></div> : null;
            })}
          </dl>
        </div>
        {!isEditMode && (String(headerValue('EQUNR') ?? '').trim() || String(headerValue('TPLNR') ?? '').trim()) && (
          <dl className="work-order-reference">
            {[['Equipment', 'EQUNR'], ['Functional Location', 'TPLNR']].map(([label, key]) => {
              const v = String(headerValue(key) ?? '').trim();
              return v ? <div key={key}><dt>{label}</dt><dd>{v}</dd></div> : null;
            })}
          </dl>
        )}
        <div className="work-order-heading-actions flex flex-wrap items-center justify-end gap-2">
        {isDisplayMode ? <div className="flex flex-wrap items-center gap-2">{decodedOrderNumber && <Button variant="default" onClick={() => navigate(`/work-orders/${encodeURIComponent(decodedOrderNumber)}`)}>Change</Button>}<Button variant="outline" onClick={returnToPrevious}><X className="h-4 w-4 mr-1" /> Close</Button></div> : <div className="flex flex-wrap items-center gap-2">
          <Button variant="success" onClick={handleSave} disabled={saving}>{saving ? <RingSpinner className="h-4 w-4 mr-1 " /> : <Save className="h-4 w-4 mr-1" />} {saving ? 'Saving...' : 'Save'}</Button>
          <Button variant="outline" onClick={returnToPrevious} disabled={saving}><X className="h-4 w-4 mr-1" /> Cancel</Button>
        </div>}</div>
      </div>
      {isEditMode && isTechnicallyCompletedStatus(headerValue('TXT04')) && (
        <p role="note" className="rounded-md border border-btn-warning/40 bg-btn-warning/10 px-3 py-1.5 text-xs text-foreground">
          This order is technically completed — SAP may not accept changes until technical completion is cancelled.
        </p>
      )}


      {loadingDetails && (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
          <RingSpinner className="h-4 w-4 " /> Loading Work Order details from SAP…
        </div>
      )}

      <fieldset disabled={isDisplayMode} className="work-order-readonly">
      <div className="work-order-central-header" aria-label="Order Details">
        <div className="work-order-central-fields">{centralFields.map(field => renderHeaderField(field))}</div>
      </div>
      </fieldset>

      <Tabs defaultValue="header" className="work-order-tab-workspace">
        <div className="work-order-tabs-scroll">
          <TabsList className="work-order-tabs">
            {workOrderTabs.filter(tab => tab.key !== 'partner').map(tab => {
              const count = tab.key === 'operations' ? operations.length : tab.key === 'components' ? components.length : null;
              return <TabsTrigger key={tab.key} value={tab.key} className="work-order-tab" aria-label={tab.label}>{(() => { const Icon = workOrderTabIcons[tab.key]; return Icon ? <Icon className="work-order-tab-icon h-3.5 w-3.5" aria-hidden="true" /> : null; })()}{tab.label}{count ? ` (${count})` : ''}</TabsTrigger>;
            })}
          </TabsList>
        </div>
        {externalCompIndex !== null && (() => {
          const idx = externalCompIndex;
          const comp: any = components[idx];
          const row = (isEditMode ? liveRows(liveDetails, 'COMPONENTS').find(row => String(pickByAliases(row, ['ITEMNO', 'POSNR']) ?? '').replace(/^0+/, '') === String(comp?.ItemNumber ?? '').replace(/^0+/, '')) : undefined) || {};
          const prefix = `components.${idx}.ext.`;
          const savedDrafts = Object.fromEntries(Object.entries(uiFields).filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k.slice(prefix.length), String(v ?? '')]));
          const material = componentCellValue(idx, ['MATNR']).trim();
          const requirementQuantity = componentCellValue(idx, ['MENGE', 'BDMNG', 'REQUIREMENT_QUANTITY']);
          const requirementUnit = componentCellValue(idx, ['EINHEIT', 'MEINS', 'UOM', 'REQUIREMENT_QUANTITY_UNIT']);
          const drafts = isDisplayMode ? componentPopupDrafts(material, componentPopupFetches[idx], savedDrafts) : { ...savedDrafts, ...componentPurchasingDrafts(material, componentPopupFetches[idx], savedDrafts), MENGE: requirementQuantity, MEINS: requirementUnit };
          const item = String(comp?.ItemNumber || pickByAliases(row, ['ITEMNO', 'POSNR']) || (idx + 1) * 10).padStart(4, '0');
          // Only the nine supported purchasing fields are submitted; other popup values stay screen-only.
          return <OperationExternalDialog open onOpenChange={o => { if (!o) setExternalCompIndex(null); }} readOnly={isDisplayMode}
            title={`${isDisplayMode ? 'Display' : isEditMode ? 'Change' : 'Create'} Maintenance Order${decodedOrderNumber ? ` ${decodedOrderNumber}` : ''}: External Processing – Component ${item}`}
            shortText={String(comp?.Description ?? '')} quantity={isDisplayMode ? '' : requirementQuantity} unit={isDisplayMode ? '' : requirementUnit} sapRow={row} sapServices={[]} drafts={drafts} hideServices
            componentFetchValues={componentPopupFetches[idx] ? (componentPopupFetches[idx]?.material === componentCellValue(idx, ['MATNR']).trim() ? componentPopupFetches[idx]?.values : {}) : undefined}
            onConfirm={(_text, values) => { setUiFields(previous => ({ ...previous, [`${prefix}_MATERIAL`]: componentCellValue(idx, ['MATNR']).trim(), ...Object.fromEntries(Object.entries(values).map(([k, v]) => [`${prefix}${k}`, v])) })); setExternalCompIndex(null); }} />;
        })()}
        {externalOpIndex !== null && (() => {
          const idx = externalOpIndex;
          const op = operations[idx];
          const liveOpsRaw = isEditMode ? pickByAliases(liveDetails, ['OPERATIONS']) : undefined;
          const liveOps = Array.isArray(liveOpsRaw) ? liveOpsRaw as Record<string, unknown>[] : [];
          const opNo = String(op?.OperationNumber ?? '').replace(/^0+/, '');
          // Popup shows only live SAP values (never saved template samples); screen drafts stay on top.
          const row = (opNo && liveOps.find(r => String(pickByAliases(r, ['ACTIVITY', 'VORNR']) ?? '').replace(/^0+/, '') === opNo)) || liveOps[idx] || {};
          const prefix = `operations.${idx}.ext.`;
          const drafts = Object.fromEntries(Object.entries(uiFields).filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k.slice(prefix.length), String(v ?? '')]));
          const text = String(op?.OperationText ?? pickByAliases(row, ['LTXA1']) ?? '');
          const number = String(op?.OperationNumber || pickByAliases(row, ['ACTIVITY', 'VORNR']) || (idx + 1) * 10).padStart(4, '0');
          return <OperationExternalDialog open onOpenChange={o => { if (!o) setExternalOpIndex(null); }} readOnly={isDisplayMode}
            title={`${isDisplayMode ? 'Display' : isEditMode ? 'Change' : 'Create'} Maintenance Order${decodedOrderNumber ? ` ${decodedOrderNumber}` : ''}: External Processing – Operation ${number}`}
            shortText={text} quantity={firstNonBlank(row, ['OPER_QTY', 'MENGE', 'ANZZL'])} unit={firstNonBlank(row, ['MEINS', 'MEINH', 'ARBEH'])}
            sapRow={row} sapServices={servicesForOperation(liveDetails, number)} drafts={drafts}
            onServiceLookup={isDisplayMode ? undefined : async ({ SERVICE_NUMBER, QUANTITY }) => {
              try {
                const result = await fetchServiceDetails({ SERVICE_NUMBER, QUANTITY, ACTIVITY: number });
                if (!result.success) { toast.error(result.message); return null; }
                return result.values;
              } catch (error) { toast.error(error instanceof Error ? error.message : 'Service fetch failed'); return null; }
            }}
            onConfirm={(nextText, values) => {
              if (op && nextText !== text) updateOperation(idx, 'OperationText', nextText);
              setUiFields(previous => { const next = { ...previous }; Object.entries(values).forEach(([k, v]) => { next[prefix + k] = v; }); return next; });
            }} />;
        })()}
        <fieldset disabled={isDisplayMode} className="work-order-readonly">
        <TabsContent value="header" className="work-order-tab-content">
          {renderGroups('header')}
        {isEditMode && !configuredFields.length && <section className="work-order-section" aria-label="Order Details">
          <h2 className="work-order-section-title"><span aria-hidden="true" />Order Details</h2>
          <div className="work-order-section-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"><div className="space-y-1.5">
              <Label className="text-xs">Work Center</Label>
              <Input placeholder="Work Center" value={form.WorkCenter} onChange={e => updateForm('WorkCenter', e.target.value)} onKeyDown={controlKeyKeyDown} />{controlKeyFeedback}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Functional Location</Label>
              <Input placeholder="Functional Location" value={form.FunctionalLocation} onChange={e => updateForm('FunctionalLocation', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Equipment</Label>
              <Input placeholder="Equipment Number" value={form.Equipment} onChange={e => updateForm('Equipment', e.target.value)} onKeyDown={equipmentKeyDown} />{equipmentFeedback}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Maintenance Activity Type</Label>
              <Input placeholder="YB1" value={form.MaintenanceActivityType} onChange={e => updateForm('MaintenanceActivityType', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Start Date</Label>
              <Input type="date" value={form.StartDate} onChange={e => updateForm('StartDate', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">End Date</Label>
              <Input type="date" value={form.EndDate} onChange={e => updateForm('EndDate', e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
              <Label className="text-xs">Description</Label>
              <Textarea placeholder="Work order description" rows={3} value={form.Description} onChange={e => updateForm('Description', e.target.value)} />
            </div>
          </div>
        </section>}
        </TabsContent>
        {['costs', 'partner', 'objects', 'additional', 'planning', 'control'].map(tab => <TabsContent key={tab} value={tab} className="work-order-tab-content">{renderGroups(tab)}</TabsContent>)}
        <TabsContent value="operations">
          <section className="work-order-section" aria-label="Operations">
            <div className="mb-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="work-order-section-title mb-0"><span aria-hidden="true" />Operations</h2>
                <Button size="sm" variant="outline" title="Add operation" onClick={addOperation}><Plus className="h-3 w-3 mr-1" /> Add</Button>
              </div>
            </div>
            {operationView !== 'General' ? <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">Not available in the current API.</p> : (
            <div className="work-order-table-scroll">
              <Table className="min-w-max text-xs">
                <TableHeader>
                  <TableRow>
                    {visibleOperationColumns.map((col, ci) => <TableHead key={col.id} title={col.title} style={{ minWidth: col.width }} className={`h-8 px-2 text-xs ${ci === 0 ? 'sticky left-0 z-10 bg-muted' : ''}`}>{col.label}</TableHead>)}
                    {extraOperationKeys.map(key => <TableHead key={`extra-${key}`} className="h-8 px-2 text-xs" style={{ minWidth: 130 }}>{workOrderFieldLabel(key) ?? humanizeSapField(key)}</TableHead>)}
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {operations.length === 0 && <TableRow><TableCell colSpan={visibleOperationColumns.length + extraOperationKeys.length + 1} className="text-center text-sm text-muted-foreground py-8">No operations added. Click "Add" to add operations.</TableCell></TableRow>}
                  {operations.map((op, idx) => (
                    <TableRow key={idx}>
                      {visibleOperationColumns.map((col, ci) => {
                        const field = col.field;
                        const unitInput = (input: ReactNode, onChange: (value: string) => void) => <WorkOrderUnitField aliases={col.aliases ?? []} label={`${col.title} ${idx + 1}`} readOnly={isDisplayMode} onChange={onChange}>{input}</WorkOrderUnitField>;
                        const cellClass = `px-1 py-1 ${ci === 0 ? 'sticky left-0 z-10 bg-background' : ''}`;
                        if ((col.aliases ?? []).some(alias => ['ACTIVITY', 'VORNR'].includes(alias))) return <TableCell key={col.id} className={cellClass}><Input readOnly aria-label={`${col.title} ${idx + 1}`} value={workOrderRowSerial(idx)} className="h-7 text-xs" style={{ minWidth: col.width - 8 }} /></TableCell>;
                        if (!isDisplayMode && (col.aliases ?? []).includes('INDET')) { const draftKey = `operations.${idx}.${col.id}`; const live = isEditMode ? liveRowCellValue(liveRows(liveDetails, 'OPERATIONS')[idx], col.aliases ?? []) : ''; const current = String(uiFields[draftKey] ?? (live || (field ? pickByAliases(configuredRows('operations')[idx] || {}, col.aliases ?? []) : '')) ?? '').trim(); return <TableCell key={col.id} className={cellClass}><select aria-label={`${col.title} ${idx + 1}`} value={current} onChange={e => { const next = e.target.value; setUiFields(previous => ({ ...previous, [draftKey]: next })); /* Create: the chosen code must reach the SAP operation row, not only the screen draft. */ if (!isEditMode && field) updateConfiguredValue('operations', field.key, next, idx); }} className="h-7 w-full rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-ring" style={{ minWidth: col.width - 8 }}><option value="">Select</option>{calculationKeyOptions(current).map(o => <option key={o.code} value={o.code}>{o.label ? `${o.code} ${o.label}` : o.code}</option>)}</select></TableCell>; }
                        if (col.readOnly) return <TableCell key={col.id} className={cellClass}><Input readOnly tabIndex={-1} aria-label={`${col.title} ${idx + 1}`} value={isEditMode && (!col.pm03Only || operationControlKey(idx) === 'PM03') ? readOnlyOperationCell(liveRows(liveDetails, 'OPERATIONS')[idx], col.aliases ?? []) : ''} className="h-7 text-xs bg-muted" style={{ minWidth: col.width - 8 }} /></TableCell>;
                        if (!field) { const draftKey = `operations.${idx}.${col.id}`; return <TableCell key={col.id} className={cellClass}>{unitInput(<WorkOrderDraftInput id={draftKey} label={`${col.title} ${idx + 1}`} value={uiFields[draftKey] ?? (isEditMode ? liveRowCellValue(liveRows(liveDetails, 'OPERATIONS')[idx], col.aliases ?? []) : '')} onChange={value => setUiFields(previous => ({ ...previous, [draftKey]: value }))} />, value => setUiFields(previous => ({ ...previous, [draftKey]: value })))}</TableCell>; }
                        const boundKey = operationBindings[field.key];
                        if (field.path.startsWith('ui.')) { const key = `operations.${idx}.${field.key}`; return <TableCell key={col.id} className={cellClass}>{unitInput(<WorkOrderDraftInput id={key} label={`${col.title} ${idx + 1}`} value={uiFields[key] ?? pickByAliases(configuredRows('operations')[idx], [field.key])} onChange={value => setUiFields(previous => ({ ...previous, [key]: value }))} />, value => setUiFields(previous => ({ ...previous, [key]: value })))}</TableCell>; }
                        const value = boundKey ? op[boundKey] : (configuredRows('operations')[idx]?.[field.key] ?? pickByAliases(configuredRows('operations')[idx] || {}, [field.key]));
                         if (isDisplayMode && field.key.toUpperCase() === 'STEUS') {
                           const open = () => setExternalOpIndex(idx);
                           return <TableCell key={col.id} className={cellClass}><div tabIndex={0} aria-label={`${col.title} ${idx + 1} – press Enter to open services`} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); open(); } }} className="flex items-center gap-1 rounded outline-none focus-visible:ring-2 focus-visible:ring-ring"><Input aria-label={`${col.title} ${idx + 1}`} value={displayFieldValue(field, value)} readOnly className="h-7 text-xs" style={{ minWidth: col.width - 40 }} /><span role="button" tabIndex={0} aria-label={`Open services for operation ${idx + 1}`} title="Open services" onClick={open} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); open(); } }} className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded border border-border bg-background text-primary hover:bg-muted"><Plus className="h-3.5 w-3.5" /></span></div></TableCell>;
                         }
                         if (field.key.toUpperCase() === 'STEUS') {
                           return <TableCell key={col.id} className={cellClass}><div className="flex items-center gap-1"><select aria-label={`${col.title} ${idx + 1}`} value={String(displayFieldValue(field, value) ?? '')} onChange={e => { if (boundKey) updateOperation(idx, boundKey, e.target.value); else updateConfiguredValue('operations', field.key, e.target.value, idx); if (e.target.value === 'PM03') { const row = configuredRows('operations')[idx] || {}; const calcKey = Object.keys(row).find(k => ['CALC_KEY', 'INDET'].includes(k.toUpperCase())) || 'CALC_KEY'; updateConfiguredValue('operations', calcKey, '0', idx); } }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); setExternalOpIndex(idx); } }} className="h-7 w-full rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-ring" style={{ minWidth: col.width - 40 }}><option value="">Select</option>{controlKeyOptions(displayFieldValue(field, value)).map(option => <option key={option} value={option}>{option}</option>)}</select><button type="button" aria-label={`Open services for operation ${idx + 1}`} title="Open services" onClick={() => setExternalOpIndex(idx)} className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border bg-background text-primary hover:bg-muted"><Plus className="h-3.5 w-3.5" /></button></div></TableCell>;
                         }
                         const update = (next: string) => { const v = normalizedFieldValue(field, next); if (field.key.toUpperCase() === 'ARBPL') opWorkCenterEdited.current.add(idx); if (boundKey) updateOperation(idx, boundKey, v as string | number); else updateConfiguredValue('operations', field.key, v, idx); recalcOperationWork(idx, col.aliases ?? [], v); };
                        const keyDown = field.key.toUpperCase() === 'STEUS' ? (e => { if (e.key === 'Enter') { e.preventDefault(); setExternalOpIndex(idx); } }) : undefined;
                        return <TableCell key={col.id} className={cellClass}><div className="flex items-center gap-1">{unitInput(fieldInputType(field) === 'time'
                          ? <SapTimeInput aria-label={`${col.title} ${idx + 1}`} value={displayFieldValue(field, value)} onChange={update} onKeyDown={keyDown} className="h-7 text-xs" triggerClassName="h-7 w-7" style={{ minWidth: Math.max(col.width - 40, 80) }} />
                          : <Input aria-label={`${col.title} ${idx + 1}`} type={fieldInputType(field)} value={displayFieldValue(field, value)} onChange={e => update(e.target.value)} onKeyDown={keyDown} className="h-7 text-xs" style={{ minWidth: col.width - 8 }} />, update)}{!isDisplayMode && field.key.toUpperCase() === 'ARBPL' && <SapF4PickerButton field="arbpl" label={workOrderF4Label('arbpl')} onSelect={picked => { opWorkCenterEdited.current.add(idx); const v = normalizedFieldValue(field, picked); if (boundKey) updateOperation(idx, boundKey, v as string | number); else updateConfiguredValue('operations', field.key, v, idx); }} />}</div></TableCell>;
                      })}
                      {extraOperationKeys.map(key => <TableCell key={`extra-${key}`} className="px-1 py-1"><Input readOnly aria-label={`${workOrderFieldLabel(key) ?? humanizeSapField(key)} ${idx + 1}`} value={liveRowCellValue(liveRows(liveDetails, 'OPERATIONS')[idx], [key])} className="h-7 text-xs" style={{ minWidth: 122 }} /></TableCell>)}
                      <TableCell>
                        <Button variant="ghost" size="icon" className="work-order-remove" aria-label={`Remove operation ${idx + 1}`} title="Remove operation" onClick={() => {
                          touchedOperations.current = true;
                          const next = operationsRef.current.filter((_, i) => i !== idx);
                          setUiFields(previous => { const next = { ...previous }; Object.keys(next).filter(key => key.startsWith('operations.')).forEach(key => delete next[key]); Object.entries(previous).forEach(([key, value]) => { const match = key.match(/^operations\.(\d+)\.(.+)$/); if (match && Number(match[1]) !== idx) next[`operations.${Number(match[1]) > idx ? Number(match[1]) - 1 : Number(match[1])}.${match[2]}`] = value; }); return next; });
                          operationsRef.current = next;
                          setOperations(next);
                          setConfiguredPayload(previous => ({ ...previous, OPERATIONS: configuredRows('operations').filter((_, i) => i !== idx) }));
                        }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            )}
          </section>
        </TabsContent>

        <TabsContent value="components">
          <section className="work-order-section" aria-label="Components">
            <div className="mb-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="work-order-section-title mb-0"><span aria-hidden="true" />Components</h2>
                <Button size="sm" variant="outline" title="Add component" onClick={addComponent}><Plus className="h-3 w-3 mr-1" /> Add</Button>
              </div>
              {isDisplayMode && <div role="tablist" aria-label="Component views" className="mt-3 flex gap-1 border-b border-border pb-2">
                {['Gen. Data', 'Purch.'].map(view => <Button key={view} asChild size="sm" variant={componentView === view ? 'secondary' : 'ghost'}><span role="tab" aria-selected={componentView === view} tabIndex={0} className="cursor-pointer" onClick={() => setComponentView(view)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setComponentView(view); } if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); setComponentView(view === 'Gen. Data' ? 'Purch.' : 'Gen. Data'); const sibling = view === 'Gen. Data' ? event.currentTarget.nextElementSibling : event.currentTarget.previousElementSibling; if (sibling instanceof HTMLElement) sibling.focus(); } }}>{view}</span></Button>)}
              </div>}
            </div>
            {isDisplayMode && componentView === 'Purch.' ? <WorkOrderComponentPurchasing rows={liveRows(liveDetails, 'COMPONENTS')} /> : componentView !== 'Gen. Data' ? <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">Not available in the current API.</p> : (
            <div className="work-order-table-scroll">
              <Table className="min-w-max text-xs">
                <TableHeader>
                  <TableRow>
                    {componentColumns.map((col, ci) => <TableHead key={col.id} title={col.title} style={{ minWidth: col.width }} className={`h-8 px-2 text-xs ${ci === 0 ? 'sticky left-0 z-10 bg-muted' : ''}`}>{col.label}</TableHead>)}
                    {extraComponentKeys.map(key => <TableHead key={`extra-${key}`} className="h-8 px-2 text-xs" style={{ minWidth: 130 }}>{workOrderFieldLabel(key) ?? humanizeSapField(key)}</TableHead>)}
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {components.length === 0 ? (
                    <TableRow><TableCell colSpan={componentColumns.length + extraComponentKeys.length + 1} className="text-center text-sm text-muted-foreground py-8">No components added. Click "Add" to add components.</TableCell></TableRow>
                  ) : components.map((comp, idx) => (
                    <TableRow key={idx} onBlur={event => {
                      const name = (event.target as HTMLElement).getAttribute('aria-label');
                      if (componentColumns.some(col => col.aliases?.some(alias => ['MATNR', 'MENGE', 'BDMNG', 'REQUIREMENT_QUANTITY'].includes(alias)) && name === `${col.title} ${idx + 1}`)) void lookupComponent(idx);
                    }} onKeyDown={event => {
                      const name = (event.target as HTMLElement).getAttribute('aria-label');
                      if (event.key === 'Enter' && componentColumns.some(col => col.aliases?.some(alias => ['MATNR', 'MENGE', 'BDMNG', 'REQUIREMENT_QUANTITY'].includes(alias)) && name === `${col.title} ${idx + 1}`)) { event.preventDefault(); void lookupComponent(idx); }
                    }}>
                      {componentColumns.map((col, ci) => {
                        const field = col.field;
                        const cellClass = `px-1 py-1 ${ci === 0 ? 'sticky left-0 z-10 bg-background' : ''}`;
                        if ((col.aliases ?? []).some(alias => ['ITEMNO', 'POSNR', 'ITEM_NUMBER'].includes(alias))) return <TableCell key={col.id} className={cellClass}><Input readOnly aria-label={`${col.title} ${idx + 1}`} value={workOrderRowSerial(idx)} className="h-7 text-xs" style={{ minWidth: col.width - 8 }} /></TableCell>;
                        const isItemCat = (col.aliases ?? []).some(a => ['ITEM_CAT', 'POSTP'].includes(a));
                        if (col.readOnly) { const v = isEditMode ? liveRowCellValue(liveRows(liveDetails, 'COMPONENTS')[idx], col.aliases ?? []) : ''; return <TableCell key={col.id} className={`${cellClass} text-xs text-muted-foreground`} style={{ minWidth: col.width }}>{v === undefined || v === null || v === '' ? '—' : String(v)}</TableCell>; }
                        if (isDisplayMode && isItemCat) {
                          // Display: the table sits in a disabled fieldset, so the view control is a focusable span, not a button.
                          const current = String(liveRowCellValue(liveRows(liveDetails, 'COMPONENTS')[idx], col.aliases ?? []) || (field ? displayFieldValue(field, comp[componentBindings[field.key]] ?? pickByAliases(configuredRows('components')[idx] || {}, [field.key])) : '') || '').trim();
                          const open = () => setExternalCompIndex(idx);
                          return <TableCell key={col.id} className={cellClass}><div className="flex items-center"><Input readOnly aria-label={`${col.title} ${idx + 1}`} value={current} className="h-7 text-xs" style={{ minWidth: col.width - 8 }} />{current === 'N' && <span role="button" tabIndex={0} aria-label={`View external processing for component ${idx + 1}`} title="View external processing" onClick={open} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }} className="ml-1 inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-input bg-background text-primary hover:bg-muted"><Eye className="h-3.5 w-3.5" /></span>}</div></TableCell>;
                        }
                        if (!field && !isDisplayMode && isItemCat) { const draftKey = `components.${idx}.${col.id}`; const current = String(uiFields[draftKey] ?? (isEditMode ? liveRowCellValue(liveRows(liveDetails, 'COMPONENTS')[idx], col.aliases ?? []) : '') ?? '').trim(); return <TableCell key={col.id} className={cellClass}><div className="flex items-center"><select aria-label={`${col.title} ${idx + 1}`} value={current} onChangeCapture={e => { if ((e.target as HTMLSelectElement).value === 'N') setExternalCompIndex(idx); }} onChange={e => setUiFields(previous => ({ ...previous, [draftKey]: e.target.value }))} className="h-7 w-full rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-ring" style={{ minWidth: col.width - 8 }}><option value="">Select</option>{itemCategoryOptions(current).map(o => <option key={o.code} value={o.code}>{o.label ? `${o.code} ${o.label}` : o.code}</option>)}</select>{current === 'N' && <Button type="button" variant="outline" size="icon" aria-label={`Open services for component ${idx + 1}`} title="Open services" onClick={() => setExternalCompIndex(idx)} className="ml-1 h-7 w-7 shrink-0 text-primary"><Plus className="h-3.5 w-3.5" /></Button>}</div></TableCell>; }
                        if (!field) { const draftKey = `components.${idx}.${col.id}`; return <TableCell key={col.id} className={cellClass}><WorkOrderDraftInput id={draftKey} label={`${col.title} ${idx + 1}`} value={uiFields[draftKey] ?? (isEditMode ? liveRowCellValue(liveRows(liveDetails, 'COMPONENTS')[idx], col.aliases ?? []) : '')} onChange={value => setUiFields(previous => ({ ...previous, [draftKey]: value }))} /></TableCell>; }
                        const boundKey = componentBindings[field.key];
                        if (field.path.startsWith('ui.')) { const key = `components.${idx}.${field.key}`; if (!isDisplayMode && isItemCat) { const current = String(uiFields[key] ?? pickByAliases(configuredRows('components')[idx], [field.key]) ?? '').trim(); return <TableCell key={col.id} className={cellClass}><div className="flex items-center"><select aria-label={`${col.title} ${idx + 1}`} value={current} onChangeCapture={e => { if ((e.target as HTMLSelectElement).value === 'N') setExternalCompIndex(idx); }} onChange={e => setUiFields(previous => ({ ...previous, [key]: e.target.value }))} className="h-7 w-full rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-ring" style={{ minWidth: col.width - 8 }}><option value="">Select</option>{itemCategoryOptions(current).map(o => <option key={o.code} value={o.code}>{o.label ? `${o.code} ${o.label}` : o.code}</option>)}</select>{current === 'N' && <Button type="button" variant="outline" size="icon" aria-label={`Open services for component ${idx + 1}`} title="Open services" onClick={() => setExternalCompIndex(idx)} className="ml-1 h-7 w-7 shrink-0 text-primary"><Plus className="h-3.5 w-3.5" /></Button>}</div></TableCell>; } return <TableCell key={col.id} className={cellClass}><WorkOrderDraftInput id={key} label={`${col.title} ${idx + 1}`} value={uiFields[key] ?? pickByAliases(configuredRows('components')[idx], [field.key])} onChange={value => setUiFields(previous => ({ ...previous, [key]: value }))} /></TableCell>; }
                        const value = boundKey ? comp[boundKey] : (configuredRows('components')[idx]?.[field.key] ?? pickByAliases(configuredRows('components')[idx] || {}, [field.key]));
                        if (col.multiline) return <TableCell key={col.id} className={cellClass}><Textarea aria-label={`${col.title} ${idx + 1}`} rows={1} value={String(displayFieldValue(field, value) ?? '')} onChange={e => { e.target.style.height = 'auto'; e.target.style.height = `${e.target.scrollHeight}px`; if (boundKey) updateComponent(idx, boundKey, normalizedFieldValue(field, e.target.value) as string | number); else updateConfiguredValue('components', field.key, normalizedFieldValue(field, e.target.value), idx); }} ref={el => { if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; } }} className="min-h-7 py-1 text-xs resize-none whitespace-pre-wrap break-words overflow-hidden" style={{ minWidth: col.width - 8 }} /></TableCell>;
                        if (!isDisplayMode && isItemCat) { const current = String(displayFieldValue(field, value) ?? '').trim(); return <TableCell key={col.id} className={cellClass}><div className="flex items-center"><select aria-label={`${col.title} ${idx + 1}`} value={current} onChangeCapture={e => { if ((e.target as HTMLSelectElement).value === 'N') setExternalCompIndex(idx); }} onChange={e => boundKey ? updateComponent(idx, boundKey, e.target.value) : updateConfiguredValue('components', field.key, e.target.value, idx)} className="h-7 w-full rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-ring" style={{ minWidth: col.width - 8 }}><option value="">Select</option>{itemCategoryOptions(current).map(o => <option key={o.code} value={o.code}>{o.label ? `${o.code} ${o.label}` : o.code}</option>)}</select>{current === 'N' && <Button type="button" variant="outline" size="icon" aria-label={`Open services for component ${idx + 1}`} title="Open services" onClick={() => setExternalCompIndex(idx)} className="ml-1 h-7 w-7 shrink-0 text-primary"><Plus className="h-3.5 w-3.5" /></Button>}</div></TableCell>; }
                        const isMaterialCell = col.aliases?.includes('MATNR');
                        const update = (next: string) => boundKey ? updateComponent(idx, boundKey, normalizedFieldValue(field, next) as string | number) : updateConfiguredValue('components', field.key, normalizedFieldValue(field, next), idx);
                        const keyDown = isMaterialCell ? e => { if (e.key === 'Enter') { e.preventDefault(); void lookupComponent(idx); } } : undefined;
                        const materialInput = fieldInputType(field) === 'time'
                          ? <SapTimeInput aria-label={`${col.title} ${idx + 1}`} value={displayFieldValue(field, value)} onKeyDown={keyDown} onChange={update} className="h-7 text-xs" triggerClassName="h-7 w-7" style={{ minWidth: Math.max(col.width - 40, 80) }} />
                          : <Input aria-label={`${col.title} ${idx + 1}`} type={fieldInputType(field)} value={displayFieldValue(field, value)} onKeyDown={keyDown} onBlur={isMaterialCell ? () => { void lookupComponent(idx); } : undefined} onChange={e => update(e.target.value)} className="h-7 text-xs" style={{ minWidth: col.width - 8 }} />;
                        if (isMaterialCell && !isDisplayMode) return <TableCell key={col.id} className={cellClass}><div className="flex items-center gap-1">{materialInput}<SapF4PickerButton field="matnr" label={workOrderF4Label('matnr')} onSelect={picked => { const v = normalizedFieldValue(field, picked); if (boundKey) updateComponent(idx, boundKey, v as string | number); else updateConfiguredValue('components', field.key, v, idx); void lookupComponent(idx, String(v ?? picked)); }} /></div></TableCell>;
                        return <TableCell key={col.id} className={cellClass}>{materialInput}</TableCell>;
                      })}
                      {extraComponentKeys.map(key => <TableCell key={`extra-${key}`} className="px-1 py-1"><Input readOnly aria-label={`${workOrderFieldLabel(key) ?? humanizeSapField(key)} ${idx + 1}`} value={liveRowCellValue(liveRows(liveDetails, 'COMPONENTS')[idx], [key])} className="h-7 text-xs" style={{ minWidth: 122 }} /></TableCell>)}
                      <TableCell>
                        <Button variant="ghost" size="icon" className="work-order-remove" aria-label={`Remove component ${idx + 1}`} title="Remove component" onClick={() => {
                          touchedComponents.current = true;
                          const next = componentsRef.current.filter((_, i) => i !== idx);
                          for (const key of Object.keys(componentFetchSeq.current)) componentFetchSeq.current[Number(key)] += 1;
                          componentFetchedInputs.current = {};
                          setComponentPopupFetches(previous => Object.fromEntries(Object.entries(previous).filter(([key]) => Number(key) !== idx).map(([key, value]) => [Number(key) > idx ? Number(key) - 1 : Number(key), value])));
                          setUiFields(previous => { const next = { ...previous }; Object.keys(next).filter(key => key.startsWith('components.')).forEach(key => delete next[key]); Object.entries(previous).forEach(([key, value]) => { const match = key.match(/^components\.(\d+)\.(.+)$/); if (match && Number(match[1]) !== idx) next[`components.${Number(match[1]) > idx ? Number(match[1]) - 1 : Number(match[1])}.${match[2]}`] = value; }); return next; });
                          componentsRef.current = next;
                          setComponents(next);
                          setConfiguredPayload(previous => ({ ...previous, COMPONENTS: configuredRows('components').filter((_, i) => i !== idx) }));
                        }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            )}
          </section>
        </TabsContent>
        </fieldset>
      </Tabs>
      </div>
    </div>
  );
};

export default function WorkOrderScreen() {
  const { orderNumber } = useParams();
  const location = useLocation();
  return <CreateWorkOrder key={`${orderNumber || 'create'}:${location.key}`} />;
}

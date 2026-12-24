import { beginSapRequest } from '@/lib/sapActivity';
import { useAppBack } from '@/hooks/useAppBack';
import { displayFieldLabel } from '@/lib/sapFieldLabels';
import { SapF4PickerButton } from '@/components/shared/SapF4PickerButton';
import { RingSpinner } from '@/components/shared/RingSpinner';
import { isNotificationCompleted } from '@/lib/notificationCompletedLock';
import { resolveCreateRevision } from '@/lib/notificationRevision';
import { shapeCreateNotificationPayload } from '@/lib/sapNotificationCreate';
import { getNotificationActionCandidates } from '@/lib/notificationActionCandidates';
import { NotificationDateInput as SapDateInput, NotificationTimeInput as SapTimeInput } from '@/components/shared/NotificationDateTimeInput';
import { applyDateTimeDefaults, currentDateTimeDefaults } from '@/lib/notificationDateDefaults';
import { groupFor as sapFieldGroup } from '@/lib/notificationFieldGroups';
import { NotificationActionToolbar } from '@/components/shared/NotificationActionToolbar';
import { callPostponeNotification, selectNotificationPostponeConfig } from '@/lib/sapNotificationPostpone';
import { callSetNotificationDeletionFlag, selectNotificationDeletionFlagConfig } from '@/lib/sapNotificationDeletionFlag';
import { callResetNotificationDeletionFlag, selectNotificationResetDeletionFlagConfig } from '@/lib/sapNotificationResetDeletionFlag';
import { callPutNotificationInProcess, getNotificationPutInProcessConfigs, selectNotificationPutInProcessConfig } from '@/lib/sapNotificationPutInProcess';
import { callCompleteNotification, selectNotificationCompleteConfig } from '@/lib/sapNotificationComplete';
import { useRole } from '@/lib/roles';
import { callReleaseNotificationTask, getNotificationTaskReleaseConfigs, selectNotificationTaskReleaseConfig } from '@/lib/sapNotificationTaskRelease';
import { isTaskStatusKey, taskStatusText } from '@/lib/notificationTaskStatus';
import { callCompleteNotificationTask, selectNotificationTaskCompleteConfig, notificationTaskSortNumber } from '@/lib/sapNotificationTaskComplete';
import { fillNotificationSortNumbers } from '@/lib/notificationSortNumbers';
import '@/styles/notification-workspace.css';
import { NotificationWorkspace } from '@/components/shared/NotificationWorkspace';
import { NotificationHeader } from '@/components/shared/NotificationHeader';
import { notificationHeaderValues } from '@/lib/notificationHeader';
import { notificationItemOrder } from '@/lib/notificationItemOrder';
import { notificationArraySchema } from '@/lib/notificationArraySchema';
import { NotificationCreateResult, type NotificationCreateResultData } from '@/components/shared/NotificationCreateResult';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { notificationOrderTypeValue } from '@/lib/notificationOrderType';
import { Calendar } from '@/components/ui/calendar';
import { format, isValid, parseISO } from 'date-fns';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { useNavigate, useSearchParams, useLocation, useParams } from 'react-router-dom';
import { sameNotificationId } from '@/lib/notificationId';
import { notificationTaskExists, uniqueNotificationTaskIds, selectedTaskIdsForRows, keepTaskRowsForIds, toggleTaskRow, notificationTaskKey, parseNotificationTaskKey } from '@/lib/notificationTaskSelection';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { QrCameraScanner } from '@/components/shared/QrCameraScanner';
import { parseQrEquipment } from '@/lib/qrEquipment';
import { Save, X, Plus, Trash2, Upload, ScanLine, QrCode, CheckCircle, MoreHorizontal, Play, CircleCheck, ChevronLeft, Search, CalendarIcon, Pencil, Eye } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { findActiveConfig, callSapViaProxy, fetchSapConfigs, loadSapConfigs, type SapApiConfig, type SapFieldMapping } from '@/lib/sapConfig';
import { blankChangeTemplateShape, liveValuesForSampleFields, buildChangeNotificationPayload, callChangeNotification, shapeChangeNotificationPayload, configuredChangeItemDescriptionKey, extractSapRows, preserveConfiguredBlankNotificationFields, stripSapLeadingZeros, withScreenValues } from '@/lib/sapNotificationChange';
import { buildCreateNotificationPayload, callCreateNotification, selectCreateNotificationConfig, validateCreateNotificationPayload, CREATE_NOTIFICATION_SAMPLE_PAYLOAD } from '@/lib/sapNotificationCreate';
import { liveSapValue } from '@/lib/notificationLiveValue';
import { pickNotificationFetchConfig, fetchNotificationDetail } from '@/lib/sapNotificationFetch';
import { getNotificationConfig, callNotificationDisplay, cleanDate as sapCleanDate, cleanTime as sapCleanTime } from '@/lib/sapNotifications';
import { fetchFunctionalLocationF4Options, type SapF4Option } from '@/lib/sapFunctionalLocationF4';
import { NOTIFICATION_TYPE_OPTIONS } from '@/lib/notificationTypes';
import { selectDowntimeConfig, fetchDowntime, downtimeInputsComplete, type DowntimeInputs } from '@/lib/sapNotificationDowntime';
import { selectPriorityTimingConfig, fetchPriorityTiming, applyPriorityTimes } from '@/lib/sapNotificationPriority';
import { fetchNotificationTechnicalObject } from '@/lib/sapNotificationTechnicalObjectFetch';
import { fetchNotificationCauseF4, validateNotificationObjectPartContract, validateNotificationActivityContract, notificationF4Targets, updateNotificationF4Row, type NotificationCauseF4Result } from '@/lib/sapNotificationCauseF4';
import { notificationEditRows, selectedNotificationEditRows } from '@/lib/sapNotificationEdit';
import { screenValues, isHiddenHeaderField, malfunctionEndValues } from '@/lib/notificationFieldGroups';

interface SapNotificationItem extends Record<string, string | number> {
  QLFDPOS: string;
  FETXT: string;
  OTGRP: string;
  OTEIL: string;
  FEGRP: string;
  FECOD: string;
  ITEM_CODE_TEXT: string;
  DAMAGE_CODE_TEXT: string;
}

type DynamicRow = Record<string, string | number>;

const CREATE_ARRAY_KEYS = ['ITEMS', 'CAUSE', 'TASK', 'ACTIVITY'] as const;
const EXISTING_HEADER_KEYS = new Set([
  'QMNUM', 'QMART', 'QMTXT', 'TPLNR', 'EQUNR', 'INGRP', 'IWERK', 'GEWRK', 'SWERK', 'MSAUS', 'QMNAM',
  'PRIOK', 'QMDAT', 'MZEIT', 'STRMN', 'LTRMN', 'AUSVN', 'AUZTV',
]);
const DATE_HEADER_KEYS = new Set(['QMDAT', 'STRMN', 'LTRMN', 'AUSVN', 'ENDMLFNDATE', 'ENDMLFENDATE']);
const TIME_HEADER_KEYS = new Set(['MZEIT', 'DESSTTIME', 'DESENDTM', 'DESSENDTM', 'STRMLFNTIME', 'ENDMLFNTIME', 'AUZTV']);

const parseConfiguredCreatePayload = (config?: SapApiConfig): Record<string, unknown> => {
  try {
    const parsed = JSON.parse(config?.bodyTemplate || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const rootKey = String(config?.bodyRootKey || '').trim();
    const root = parsed as Record<string, unknown>;
    const changeKey = Object.keys(root).find(key => key.toLowerCase() === 'change');
    if (changeKey && root[changeKey] && typeof root[changeKey] === 'object' && !Array.isArray(root[changeKey])) {
      return root[changeKey] as Record<string, unknown>;
    }
    return rootKey && root[rootKey] && typeof root[rootKey] === 'object'
      ? root[rootKey] as Record<string, unknown>
      : root;
  } catch {
    return {};
  }
};

const REQUEST_FIELD_LABELS: Record<string, string> = {
  LONG_TEXT: 'Long Text',
  DOWNTIME: 'Breakdown Duration', DESSTTIME: 'Required Start Time', DESENDTM: 'Required End Time', EFFECT: 'Effect',
  ENDMLFNDATE: 'End of Malfunction Date', ENDMLFENDATE: 'End of Malfunction Date', STRMLFNTIME: 'Start of Malfunction Time', ENDMLFNTIME: 'End of Malfunction Time',
  CAUSETEXT: 'Cause Text', CAUSE_CODEGRP: 'Cause Code Group', CAUSE_CODE: 'Cause Code', ITEM_SORT_NO: 'Item Sort Number',
  TASK_SORT_NO: 'Task Sort Number', TASK_TEXT: 'Task Text', TASK_CODEGRP: 'Task Code Group', TASK_CODE: 'Task Code',
  TASK_CODE_TEXT: 'Task Code Text', TASK_STATUS: 'Task Status',
  ACTTEXT: 'Activity Text', ACT_CODEGRP: 'Activity Code Group', ACT_CODE: 'Activity Code',
};

const findCreateNotificationConfigFromCache = (): SapApiConfig | undefined => {
  return selectCreateNotificationConfig(loadSapConfigs());
};

const findChangeNotificationConfigFromCache = (): SapApiConfig | undefined => {
  const configs = loadSapConfigs();
  return configs.find(cfg => cfg.status === 'Active' && cfg.method.toUpperCase() === 'PUT' && /^(change|update) notification$/i.test(cfg.name.trim()))
    || configs.find(cfg => cfg.status === 'Active' && cfg.method.toUpperCase() === 'PUT' && /\/dam\/notification\/notification/i.test(cfg.endpointPath));
};

const normalizedSapKey = (value: string) => value.replace(/[_\s-]/g, '').toLowerCase();
const matchingRowKey = (row: Record<string, unknown>, wanted: string) =>
  Object.keys(row).find(key => normalizedSapKey(key) === normalizedSapKey(wanted)) || wanted;

const getDynamicHeaderFields = (config: SapApiConfig | undefined, payload: Record<string, unknown>) =>
  Object.keys(payload)
    .filter(key => !CREATE_ARRAY_KEYS.includes(key.toUpperCase() as typeof CREATE_ARRAY_KEYS[number]) && !EXISTING_HEADER_KEYS.has(key.toUpperCase()))
    .map(key => {
      const mapping = config?.fields?.find(field => String(field.sapParameter || '').toLowerCase() === key.toLowerCase());
      const normalized = key.toUpperCase();
      return {
        key,
        label: mapping?.uiFieldName && mapping.uiFieldName.toUpperCase() !== key.toUpperCase() ? mapping.uiFieldName : REQUEST_FIELD_LABELS[normalized] || key,
        required: Boolean(mapping?.required),
        type: DATE_HEADER_KEYS.has(normalized) ? 'date' : TIME_HEADER_KEYS.has(normalized) ? 'time' : String(mapping?.dataType || '').toLowerCase() === 'decimal' ? 'number' : 'text',
      };
    });

const formatConfiguredInputValue = (key: string, value: unknown) => {
  const text = String(value ?? '');
  const normalized = key.toUpperCase();
  if (DATE_HEADER_KEYS.has(normalized) && /^\d{8}$/.test(text)) return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)}`;
  if (TIME_HEADER_KEYS.has(normalized) && /^\d{6}$/.test(text)) return `${text.slice(0, 2)}:${text.slice(2, 4)}:${text.slice(4, 6)}`;
  return text;
};

type NotificationFormSnapshot = {
  notifType: string;
  description: string;
  funcLocation: string;
  equipment: string;
  plannerGroup: string;
  planningPlant: string;
  workCentre: string;
  maintPlant: string;
  reportedBy: string;
  priority: string;
  notifDate: string;
  notifTime: string;
  reqStartDate: string;
  reqEndDate: string;
  malfuncStartDate: string;
  malfuncStartTime: string;
  breakdown: boolean;
  items: SapNotificationItem[];
};

const CHANGE_NOTIFICATION_TEMPLATE_KEY = 'sap_change_notification_working_payload';

const loadWorkingChangeTemplate = (): Record<string, unknown> | null => {
  try {
    const parsed = JSON.parse(localStorage.getItem(CHANGE_NOTIFICATION_TEMPLATE_KEY) || 'null');
    return parsed && typeof parsed === 'object' ? parsed as Record<string, unknown> : null;
  } catch {
    return null;
  }
};

const CreateNotification = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/notifications');
  const { isReadOnly } = useRole();
  const [searchParams] = useSearchParams();
  const { notificationNumber } = useParams();
  const location = useLocation();
  const editNotifNumber = notificationNumber || searchParams.get('edit');
  const isEditMode = !!editNotifNumber;
  const [orderTypeValue, setOrderTypeValue] = useState('');
  const isDisplayMode = isEditMode && /\/display\/?$/.test(location.pathname);
  // Screen-only Revision: never part of formData or SAP requests.
  const [screenRevision, setScreenRevision] = useState('');
  const [inspectionEdits, setInspectionEditsState] = useState<{ id: string; by?: string; on?: string }>({ id: '' });
  // Latest typed inspection values, read at Save time so the request never uses a stale copy.
  const inspectionEditsRef = useRef<{ id: string; by?: string; on?: string }>({ id: '' });
  const setInspectionEdits = (update: (prev: { id: string; by?: string; on?: string }) => { id: string; by?: string; on?: string }) => {
    const next = update(inspectionEditsRef.current);
    inspectionEditsRef.current = next;
    setInspectionEditsState(next);
  };
  // Typed inspection values belong to the open notification; clear them only when a different one opens.
  useEffect(() => {
    if (inspectionEditsRef.current.id && !sameNotificationId(inspectionEditsRef.current.id, editNotifNumber)) {
      inspectionEditsRef.current = { id: '' };
      setInspectionEditsState({ id: '' });
    }
  }, [editNotifNumber]);
  const displayRegion = useRef<HTMLDivElement>(null);
  const hydratingEdit = useRef(false);
  const editChanged = useRef(false);
  const verifiedEditNumber = useRef('');
  const [notificationActionPending, setNotificationActionPending] = useState(false);
  const notificationActionBusy = useRef(false);
  const notificationActionLock = useRef(false);
  const currentNotificationContext = useRef({ number: editNotifNumber, key: location.key, isReadOnly });
  currentNotificationContext.current = { number: editNotifNumber, key: location.key, isReadOnly };
  // Track setter calls synchronously, including portal selectors and array actions.
  function useFormState<T>(initial: T) {
    const [value, setValue] = useState(initial);
    const setField = useCallback((next: React.SetStateAction<T>) => {
      if (isEditMode && !hydratingEdit.current) editChanged.current = true;
      setValue(next);
    }, [isEditMode]);
    return [value, setField] as const;
  }

  const [activeTab, setActiveTab] = useState('Notification');
  const [formError, setFormError] = useState('');
  const [items, setItems] = useFormState<SapNotificationItem[]>([]);
  const [breakdown, setBreakdown] = useFormState(false);
  const [breakdownError, setBreakdownError] = useState(false);
  const [showQrDialog, setShowQrDialog] = useState(false);
  const [qrInput, setQrInput] = useState('');
  const [saving, setSaving] = useState(false);
  const submissionPending = useRef(false);
  const [creationResult, setCreationResult] = useState<NotificationCreateResultData>();
  const [fetchingTechnicalObject, setFetchingTechnicalObject] = useState(false);
  const [loadingLiveNotification, setLoadingLiveNotification] = useState(isEditMode);
  const [planningPlantOptions, setPlanningPlantOptions] = useState<SapF4Option[]>([]);
  const [unitOptions, setUnitOptions] = useState<SapF4Option[]>([]);
  const [unitOptionsLoading, setUnitOptionsLoading] = useState(false);
  const [unitOptionsError, setUnitOptionsError] = useState('');
  const [screenUnit, setScreenUnit] = useState('');
  const [effectOptions, setEffectOptions] = useState<SapF4Option[]>([]);
  const [effectOptionsLoading, setEffectOptionsLoading] = useState(false);
  const [effectOptionsError, setEffectOptionsError] = useState('');
  const [reporterOptions, setReporterOptions] = useState<SapF4Option[]>([]);
  const [reporterOptionsLoading, setReporterOptionsLoading] = useState(false);
  const [reporterOptionsError, setReporterOptionsError] = useState('');
  const [reporterOpen, setReporterOpen] = useState(false);
  const [planningPlantOptionsLoading, setPlanningPlantOptionsLoading] = useState(true);
  const [planningPlantOptionsError, setPlanningPlantOptionsError] = useState('');
  const [maintenancePlantOptions, setMaintenancePlantOptions] = useState<SapF4Option[]>([]);
  const [maintenancePlantOptionsLoading, setMaintenancePlantOptionsLoading] = useState(true);
  const [maintenancePlantOptionsError, setMaintenancePlantOptionsError] = useState('');
  const initialFormConfig = isEditMode ? findChangeNotificationConfigFromCache() : findCreateNotificationConfigFromCache();
  const [createConfig, setCreateConfig] = useState<SapApiConfig | undefined>(() => initialFormConfig);
  const [apiFieldValues, setApiFieldValues] = useFormState<Record<string, unknown>>({});
  const [headerRow, setHeaderRow] = useState<Record<string, unknown>>({});
  const [headerMappings, setHeaderMappings] = useState<SapFieldMapping[]>([]);
  const headerValues = notificationHeaderValues(headerRow, [...headerMappings, ...(createConfig?.fields || [])]);
  const isCompletedLocked = isEditMode && !isDisplayMode && isNotificationCompleted(headerValues.status);
  const isLocked = isDisplayMode || isCompletedLocked;
  const [causes, setCauses] = useFormState<DynamicRow[]>([]);
  const [tasks, setTasks] = useFormState<DynamicRow[]>([]);
  // Checkboxes are per row (tasks may share a Task Sort Number); actions use the ticked rows' unique task numbers.
  const [selectedTaskRows, setSelectedTaskRows] = useState<number[]>([]);
  const selectedTasks = useMemo(() => selectedTaskIdsForRows(tasks.map(row => notificationTaskKey(row)), selectedTaskRows), [tasks, selectedTaskRows]);
  const setSelectedTasks = (update: string[] | ((prev: string[]) => string[])) => setSelectedTaskRows(prevRows => {
    const ids = tasks.map(row => notificationTaskKey(row));
    const prevIds = selectedTaskIdsForRows(ids, prevRows);
    const next = typeof update === 'function' ? update(prevIds) : update;
    return keepTaskRowsForIds(ids, prevRows, next);
  });
  const selectedTask = selectedTasks.length ? selectedTasks.join(', ') : undefined;
  const [taskActionPending, setTaskActionPending] = useState(false);
  const taskActionLock = useRef(false);
  const taskBaseline = useRef('[]');
  const verifiedTasks = useRef<DynamicRow[]>([]);
  const currentTaskContext = useRef({ number: editNotifNumber, tasks, selectedTask, isReadOnly });
  currentTaskContext.current = { number: editNotifNumber, tasks, selectedTask, isReadOnly };
  const currentSelectedTasks = useRef<string[]>([]);
  currentSelectedTasks.current = selectedTasks;
  const collectTasks = (sap: Record<string, unknown>, rows: Record<string, unknown>[] = []) =>
    (rows.length ? rows : [sap]).flatMap(row => {
      const key = Object.keys(row).find(key => key.toUpperCase() === 'TASK');
      return key && Array.isArray(row[key]) ? row[key] as DynamicRow[] : [];
    });
  // Tasks may share a Task Sort Number; a task is selectable when its number exists at least once.
  const taskExistsOnce = (rows: DynamicRow[], id: string | undefined) => notificationTaskExists(rows.map(row => notificationTaskKey(row)), id);
  const taskRowsDirty = JSON.stringify(tasks) !== taskBaseline.current;
  const taskActionsDisabled = isReadOnly || saving || loadingLiveNotification || taskActionPending || notificationActionPending
    || verifiedEditNumber.current !== editNotifNumber || taskRowsDirty;
  useEffect(() => {
    setSelectedTasks(prev => { const next = prev.filter(id => taskExistsOnce(tasks, id) && taskExistsOnce(verifiedTasks.current, id)); return next.length === prev.length ? prev : next; });
  }, [tasks, selectedTasks, loadingLiveNotification]);
  const runSelectedTaskAction = async (action: 'release' | 'complete', number: string, joined: string, apiId?: string) => {
    const ids = joined.split(',').map(id => id.trim()).filter(Boolean);
    const messages: string[] = []; const refresh: string[] = [];
    let last: Awaited<ReturnType<typeof runTaskAction>> | undefined;
    for (const id of ids) {
      const result = await runTaskAction(action, number, id, apiId);
      last = result;
      messages.push(ids.length > 1 ? `Item ${parseNotificationTaskKey(id).item} Task ${parseNotificationTaskKey(id).task}: ${result.message}` : result.message);
      const r = (result as { refreshMessage?: string }).refreshMessage; if (r) refresh.push(r);
      if (!result.success) break;
    }
    return { success: Boolean(last?.success), message: messages.join('\n'), data: last?.data, ...(refresh.length ? { refreshMessage: refresh.join('\n') } : {}) } as Awaited<ReturnType<typeof runTaskAction>>;
  };

  const runTaskAction = async (action: 'release' | 'complete' | 'postpone' | 'setDeletion' | 'resetDeletion', number: string, taskNumber: string, apiId?: string) => {
    const current = currentTaskContext.current;
    if (current.isReadOnly || submissionPending.current || loadingLiveNotification || taskActionLock.current || notificationActionBusy.current
      || number !== current.number || verifiedEditNumber.current !== number || !currentSelectedTasks.current.includes(taskNumber)
      || JSON.stringify(current.tasks) !== taskBaseline.current || !taskExistsOnce(current.tasks, taskNumber)
      || !taskExistsOnce(verifiedTasks.current, taskNumber)) throw new Error('Select a verified saved task. Save task changes before running an action.');
    const config = action === 'release' ? selectNotificationTaskReleaseConfig(undefined, apiId) : selectNotificationTaskCompleteConfig();
    if (!config) throw new Error('Configure an active Notification PUT API for this task action in API Settings.');
    taskActionLock.current = true;
    try {
      // The ticked row's own item and task numbers, so a shared task number never targets another item.
      const { item: itemSortNumber, task: taskSortNumber } = parseNotificationTaskKey(taskNumber);
      const result = action === 'release' ? await callReleaseNotificationTask(config, number, taskSortNumber, itemSortNumber)
        : await callCompleteNotificationTask(config, number, taskSortNumber, itemSortNumber);
      if (!result.success) return result;
      try {
        const getConfig = await getNotificationConfig();
        const live = await findSapNotificationRow(number, getConfig, true);
        if (!live.row) throw new Error(live.reason || 'The notification was not returned.');
        const rows = live.rows?.length ? live.rows : [live.row];
        if (!rows.some(row => Object.keys(row).some(key => key.toUpperCase() === 'TASK' && Array.isArray(row[key])))) throw new Error('The task collection was not returned.');
        if (currentTaskContext.current.number !== number) return result;
        verifiedTasks.current = collectTasks(live.row, rows);
        if (JSON.stringify(currentTaskContext.current.tasks) === taskBaseline.current) {
          hydratingEdit.current = true;
          try { setTasks(verifiedTasks.current); taskBaseline.current = JSON.stringify(verifiedTasks.current); }
          finally { hydratingEdit.current = false; }
        }
        if (!taskExistsOnce(verifiedTasks.current, taskNumber)) setSelectedTasks(prev => prev.filter(id => id !== taskNumber));
        return result;
      } catch (error) {
        if (currentTaskContext.current.number === number) { verifiedTasks.current = []; setSelectedTasks([]); }
        return { ...result, refreshMessage: `The task action was confirmed, but task data could not be refreshed: ${error instanceof Error ? error.message : 'Refresh the notification before another task action.'}` };
      }
    } finally { taskActionLock.current = false; }
  };
  const runNotificationAction = async (action: 'release' | 'complete' | 'postpone' | 'setDeletion' | 'resetDeletion', number: string, apiId?: string) => {
    if (isDisplayMode) return;
    const current = currentNotificationContext.current;
    if (current.isReadOnly || !number || number !== current.number || verifiedEditNumber.current !== number
      || loadingLiveNotification || submissionPending.current || taskActionLock.current || taskActionPending
      || notificationActionLock.current || editChanged.current) {
      throw new Error('Select a verified saved notification. Save or discard changes before running this action.');
    }
    const config = action === 'release' ? selectNotificationPutInProcessConfig(undefined, apiId) : action === 'postpone' ? selectNotificationPostponeConfig(undefined, apiId) : action === 'setDeletion' ? selectNotificationDeletionFlagConfig(undefined, apiId) : action === 'resetDeletion' ? selectNotificationResetDeletionFlagConfig(undefined, apiId) : selectNotificationCompleteConfig(undefined, apiId);
    if (!config) throw new Error('Configure an active Notification PUT API for this action in API Settings.');
    notificationActionLock.current = true;
    const stillSelected = () => currentNotificationContext.current.number === number && currentNotificationContext.current.key === current.key;
    try {
      const result = action === 'release' ? await callPutNotificationInProcess(config, number) : action === 'postpone' ? await callPostponeNotification(config, number) : action === 'setDeletion' ? await callSetNotificationDeletionFlag(config, number) : action === 'resetDeletion' ? await callResetNotificationDeletionFlag(config, number) : await callCompleteNotification(config, number);
      if (!result.success || !stillSelected()) return result;
      try {
        const getConfig = await getNotificationConfig();
        const live = await findSapNotificationRow(number, getConfig, true);
        if (!live.row) throw new Error(live.reason || 'The notification was not returned.');
        if (!stillSelected()) return result;
        setHeaderMappings(getConfig?.fields || []);
        if (!editChanged.current) {
          hydratingEdit.current = true;
          try { setApiFieldValues({}); applySapRowToForm(live.row, live.rows || []); }
          finally { hydratingEdit.current = false; }
        } else {
          // Preserve edits entered while SAP was processing; refresh only the read-only header.
          setHeaderRow(live.row);
        }
        verifiedTasks.current = collectTasks(live.row, live.rows || []);
        setSelectedTasks([]);
        return result;
      } catch (error) {
        if (stillSelected()) { verifiedEditNumber.current = ''; verifiedTasks.current = []; setSelectedTasks([]); }
        return { ...result, refreshMessage: `The notification action was confirmed, but data could not be refreshed: ${error instanceof Error ? error.message : 'Reopen the notification before another action.'}` };
      }
    } finally { notificationActionLock.current = false; }
  };
  const [activities, setActivities] = useFormState<DynamicRow[]>([]);
  type F4Section = 'CAUSE' | 'TASK' | 'DAMAGE' | 'ACTIVITY' | 'OBJECT_PART';
  const [f4Lookup, setF4Lookup] = useState<Record<F4Section, NotificationCauseF4Result | null>>({ CAUSE: null, TASK: null, DAMAGE: null, ACTIVITY: null, OBJECT_PART: null });
  const [f4Loading, setF4Loading] = useState<Record<F4Section, boolean>>({ CAUSE: false, TASK: false, DAMAGE: false, ACTIVITY: false, OBJECT_PART: false });
  const [f4Error, setF4Error] = useState<Record<F4Section, string>>({ CAUSE: '', TASK: '', DAMAGE: '', ACTIVITY: '', OBJECT_PART: '' });
  const f4Cache = useRef<Record<F4Section, Map<string, NotificationCauseF4Result>>>({ CAUSE: new Map(), TASK: new Map(), DAMAGE: new Map(), ACTIVITY: new Map(), OBJECT_PART: new Map() });
  const f4RequestId = useRef<Record<F4Section, number>>({ CAUSE: 0, TASK: 0, DAMAGE: 0, ACTIVITY: 0, OBJECT_PART: 0 });

  // SAP fields
  const [notifType, setNotifType] = useFormState('');
  const [description, setDescription] = useFormState('');
  const [funcLocation, setFuncLocation] = useFormState('');
  const [equipment, setEquipment] = useFormState('');
  const [plannerGroup, setPlannerGroup] = useFormState('');
  const [planningPlant, setPlanningPlant] = useFormState('');
  const [workCentre, setWorkCentre] = useFormState('');
  const [maintPlant, setMaintPlant] = useFormState('');
  const [fetchedCompanyCode, setFetchedCompanyCode] = useState<string | null>(null);
  const [reportedBy, setReportedBy] = useFormState('');
  const [priority, setPriority] = useFormState('');
  const createDefaults = useMemo(() => isEditMode ? null : currentDateTimeDefaults(), [isEditMode]);
  const [notifDate, setNotifDate] = useFormState(createDefaults?.date ?? '');
  const [notifTime, setNotifTime] = useFormState(createDefaults?.time ?? '');
  const [reqStartDate, setReqStartDate] = useFormState(createDefaults?.date ?? '');
  const [reqEndDate, setReqEndDate] = useFormState('');
  const [malfuncStartDate, setMalfuncStartDate] = useFormState(createDefaults?.date ?? '');
  const [malfuncStartTime, setMalfuncStartTime] = useFormState(createDefaults?.time ?? '');
  const defaultedApiKeys = useRef(new Set<string>());
  useEffect(() => {
    if (isEditMode || !createDefaults) return;
    setApiFieldValues(prev => {
      const next = applyDateTimeDefaults(prev, createDefaults, defaultedApiKeys.current);
      return next === prev ? prev : next;
    });
  }, [isEditMode, createDefaults, apiFieldValues]);
  const [downtimeInfo, setDowntimeInfo] = useState<{ loading?: boolean; unit?: string; error?: string }>({});
  const downtimeSeq = useRef(0);
  const downtimeSignature = useRef<string | null>(isEditMode ? 'pending-hydration' : null);
  const fieldValue = (key: string) => {
    const k = Object.keys(apiFieldValues).find(x => normalizedSapKey(x) === normalizedSapKey(key));
    return k ? String(apiFieldValues[k] ?? '') : '';
  };
  const downtimeInputs: DowntimeInputs = {
    startDate: malfuncStartDate,
    startTime: malfuncStartTime || fieldValue('STRMLFNTIME'),
    ...malfunctionEndValues(apiFieldValues),
  };
  const downtimeKey = `${breakdown}|${downtimeInputs.startDate}|${downtimeInputs.startTime}|${downtimeInputs.endDate}|${downtimeInputs.endTime}`;
  useEffect(() => {
    if (isLocked || !breakdown || !downtimeInputsComplete(downtimeInputs)) return;
    // Edit: don't overwrite the saved duration with the values SAP loaded; recalc only after a change.
    if (downtimeSignature.current === 'pending-hydration') { downtimeSignature.current = downtimeKey; if (fieldValue('DOWNTIME')) return; }
    if (downtimeSignature.current === downtimeKey) return;
    downtimeSignature.current = downtimeKey;
    const cfg = selectDowntimeConfig(loadSapConfigs());
    if (!cfg) return;
    const seq = ++downtimeSeq.current;
    const timer = setTimeout(async () => {
      setDowntimeInfo({ loading: true });
      try {
        const result = await fetchDowntime(cfg, downtimeInputs);
        if (seq !== downtimeSeq.current) return;
        if (result.ok) {
          setApiFieldValues(prev => {
            const k = Object.keys(prev).find(x => normalizedSapKey(x) === 'downtime') || 'DOWNTIME';
            const next = { ...prev, [k]: String(result.downtime) };
            const unitKey = Object.keys(prev).find(x => ['maueh', 'downtimeunit'].includes(normalizedSapKey(x)));
            if (unitKey && result.unit) next[unitKey] = result.unit;
            return next;
          });
          setDowntimeInfo({ unit: result.unit });
        } else setDowntimeInfo({ error: result.message });
      } catch (e) {
        if (seq === downtimeSeq.current) setDowntimeInfo({ error: e instanceof Error ? e.message : 'Downtime calculation failed' });
      }
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [downtimeKey, isLocked]);
  const [priorityInfo, setPriorityInfo] = useState<{ loading?: boolean; error?: string }>({});
  const prioritySeq = useRef(0);
  const [priorityTimes, setPriorityTimes] = useState<{ start?: string; end?: string; seq: number }>({ seq: 0 });
  const runPriorityTiming = async (priok: string) => {
    if (isLocked || !priok || !notifType.trim()) return;
    const cfg = selectPriorityTimingConfig(loadSapConfigs());
    if (!cfg) return;
    const seq = ++prioritySeq.current;
    setPriorityInfo({ loading: true });
    try {
      const r = await fetchPriorityTiming(cfg, notifType, priok);
      if (seq !== prioritySeq.current) return;
      if (!r.ok) { setPriorityInfo({ error: r.message }); return; }
      if (r.reqStartDate) setReqStartDate(r.reqStartDate);
      if (r.reqEndDate) setReqEndDate(r.reqEndDate);
      if (r.malfStartDate) setMalfuncStartDate(r.malfStartDate);
      if (r.malfStartTime) setMalfuncStartTime(r.malfStartTime);
      setPriorityTimes({ start: r.reqStartTime, end: r.reqEndTime, seq });
      setApiFieldValues(prev => applyPriorityTimes(prev, getDynamicHeaderFields(createConfig, { ...parseConfiguredCreatePayload(createConfig), ...prev }).map(f => f.key), r.reqStartTime, r.reqEndTime));
      setPriorityInfo({});
    } catch (e) {
      if (seq === prioritySeq.current) setPriorityInfo({ error: e instanceof Error ? e.message : 'Priority timing fetch failed' });
    }
  };
  const [scannedFrom, setScannedFrom] = useState(false);
  const snapshotRef = useRef<NotificationFormSnapshot | null>(null);
  const liveNotificationRef = useRef<Record<string, unknown>>({});

  const loadF4Lookup = useCallback(async (section: F4Section, notificationType: string, refresh = false) => {
    const qmart = notificationType.trim();
    const requestId = ++f4RequestId.current[section];
    const setFor = <T,>(setter: React.Dispatch<React.SetStateAction<Record<F4Section, T>>>, value: T) =>
      setter(current => ({ ...current, [section]: value }));
    if (!qmart) {
      setFor(setF4Lookup, null);
      setFor(setF4Error, '');
      return;
    }
    const cached = f4Cache.current[section].get(qmart);
    if (cached && !refresh) {
      setFor(setF4Lookup, cached);
      setFor(setF4Error, '');
      return;
    }
    setFor(setF4Loading, true);
    setFor(setF4Error, '');
    try {
      const result = await fetchNotificationCauseF4(qmart, section);
      if (requestId !== f4RequestId.current[section]) return;
      f4Cache.current[section].set(qmart, result);
      setFor(setF4Lookup, result);
    } catch (error) {
      if (requestId !== f4RequestId.current[section]) return;
      setFor(setF4Lookup, null);
      setFor(setF4Error, error instanceof Error ? error.message : `Unable to load ${section === 'OBJECT_PART' ? 'Object Part' : section === 'DAMAGE' ? 'Damage' : section === 'TASK' ? 'Task' : section === 'ACTIVITY' ? 'Activity' : 'Cause'} values from SAP`);
    } finally {
      if (requestId === f4RequestId.current[section]) setFor(setF4Loading, false);
    }
  }, []);

  useEffect(() => {
    f4RequestId.current.CAUSE += 1;
    f4RequestId.current.TASK += 1;
    f4RequestId.current.DAMAGE += 1;
    f4RequestId.current.ACTIVITY += 1;
    f4RequestId.current.OBJECT_PART += 1;
    setF4Lookup({ CAUSE: null, TASK: null, DAMAGE: null, ACTIVITY: null, OBJECT_PART: null });
    setF4Error({ CAUSE: '', TASK: '', DAMAGE: '', ACTIVITY: '', OBJECT_PART: '' });
    setF4Loading({ CAUSE: false, TASK: false, DAMAGE: false, ACTIVITY: false, OBJECT_PART: false });
    if (!notifType.trim()) return;
    const timer = window.setTimeout(() => {
      void loadF4Lookup('CAUSE', notifType);
      void loadF4Lookup('TASK', notifType);
      void loadF4Lookup('DAMAGE', notifType);
      void loadF4Lookup('ACTIVITY', notifType);
      void loadF4Lookup('OBJECT_PART', notifType);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [notifType, loadF4Lookup]);

  const f4Targets = (section: F4Section) => f4Lookup[section]?.targetFields || notificationF4Targets(section);
  const objectPartDescriptionKey = f4Targets('OBJECT_PART').codeTextField;

  const updateF4Selection = (section: F4Section, rowIndex: number, selection: 'group' | 'code', value: string) => {
    const lookup = f4Lookup[section] || { groups: [], targetFields: f4Targets(section), message: '' };
    if (section === 'DAMAGE' || section === 'OBJECT_PART') {
      setItems(current => current.map((row, index) => {
        if (index !== rowIndex) return row;
        return updateNotificationF4Row(row, lookup, selection, value);
      }));
      return;
    }
    const setRows = section === 'CAUSE' ? setCauses : section === 'TASK' ? setTasks : setActivities;
    setRows(current => current.map((row, index) => index === rowIndex ? updateNotificationF4Row(row, lookup, selection, value) : row));
  };
  const updateF4Group = (section: F4Section, rowIndex: number, value: string) => updateF4Selection(section, rowIndex, 'group', value);
  const updateF4Code = (section: F4Section, rowIndex: number, value: string) => updateF4Selection(section, rowIndex, 'code', value);

  const renderItemSelector = (section: 'DAMAGE' | 'OBJECT_PART', row: SapNotificationItem, rowIndex: number, selection: 'group' | 'code') => {
    const targets = f4Targets(section);
    const groupValue = String(row[matchingRowKey(row, targets.groupField)] ?? '');
    const currentValue = String(row[matchingRowKey(row, selection === 'group' ? targets.groupField : targets.codeField)] ?? '');
    const groups = f4Lookup[section]?.groups || [];
    const options = selection === 'group'
      ? groups.map(group => ({ value: group.value, text: group.text }))
      : (groups.find(group => group.value === groupValue)?.codes || []).map(code => ({ value: code.code, text: code.text }));
    return (
      <Select value={currentValue} onValueChange={value => updateF4Selection(section, rowIndex, selection, value)} disabled={f4Loading[section] || (selection === 'group' ? !notifType.trim() : !groupValue)}>
        <SelectTrigger aria-label={`${section === 'OBJECT_PART' ? 'Object Part' : 'Damage'} ${selection} ${rowIndex + 1}`} className={`h-8 min-w-48 text-sm${section === 'OBJECT_PART' ? ' notification-object-part-selector' : ' notification-damage-selector'}`}>
          <SelectValue placeholder={f4Loading[section] ? 'Loading…' : selection === 'code' && !groupValue ? 'Select group first' : options.length ? `Select ${selection}` : `No ${selection === 'group' ? 'groups' : 'codes'} available`} />
        </SelectTrigger>
        <SelectContent>
          {currentValue && !options.some(option => option.value === currentValue) && <SelectItem value={currentValue}>{currentValue}</SelectItem>}
          {options.map(option => <SelectItem key={option.value} value={option.value}>{option.text ? `${option.value} — ${option.text}` : option.value}</SelectItem>)}
        </SelectContent>
      </Select>
    );
  };

  const loadPlanningPlantOptions = useCallback(async () => {
    setPlanningPlantOptionsLoading(true);
    setPlanningPlantOptionsError('');
    try {
      setPlanningPlantOptions(await fetchFunctionalLocationF4Options('iwerk'));
    } catch (error) {
      setPlanningPlantOptionsError(error instanceof Error ? error.message : 'Unable to load Planning Plant values');
    } finally {
      setPlanningPlantOptionsLoading(false);
    }
  }, []);

  const loadMaintenancePlantOptions = useCallback(async () => {
    setMaintenancePlantOptionsLoading(true);
    setMaintenancePlantOptionsError('');
    try {
      setMaintenancePlantOptions(await fetchFunctionalLocationF4Options('swerk'));
    } catch (error) {
      setMaintenancePlantOptionsError(error instanceof Error ? error.message : 'Unable to load Maintenance Plant values');
    } finally {
      setMaintenancePlantOptionsLoading(false);
    }
  }, []);

  const [equipmentOptions, setEquipmentOptions] = useState<SapF4Option[]>([]);
  const [equipmentOptionsLoading, setEquipmentOptionsLoading] = useState(false);
  const [equipmentOptionsError, setEquipmentOptionsError] = useState('');
  const [equipmentPickerOpen, setEquipmentPickerOpen] = useState(false);
  const loadEquipmentOptions = useCallback(async () => {
    setEquipmentOptionsLoading(true);
    setEquipmentOptionsError('');
    try {
      setEquipmentOptions(await fetchFunctionalLocationF4Options('equnr'));
    } catch (error) {
      setEquipmentOptionsError(error instanceof Error ? error.message : 'Unable to load Equipment values');
    } finally {
      setEquipmentOptionsLoading(false);
    }
  }, []);

  const [funcLocationOptions, setFuncLocationOptions] = useState<SapF4Option[]>([]);
  const [funcLocationOptionsLoading, setFuncLocationOptionsLoading] = useState(false);
  const [funcLocationOptionsError, setFuncLocationOptionsError] = useState('');
  const [funcLocationPickerOpen, setFuncLocationPickerOpen] = useState(false);
  const loadFuncLocationOptions = useCallback(async () => {
    setFuncLocationOptionsLoading(true);
    setFuncLocationOptionsError('');
    try {
      setFuncLocationOptions(await fetchFunctionalLocationF4Options('tplnr'));
    } catch (error) {
      setFuncLocationOptionsError(error instanceof Error ? error.message : 'Unable to load Functional Location values');
    } finally {
      setFuncLocationOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (notifType.trim().toUpperCase() !== 'R2') setBreakdownError(false);
  }, [notifType]);
  const [notifTypeOptions, setNotifTypeOptions] = useState<SapF4Option[]>(NOTIFICATION_TYPE_OPTIONS);
  const [notifTypeOptionsLoading, setNotifTypeOptionsLoading] = useState(false);
  const [notifTypeOptionsError, setNotifTypeOptionsError] = useState('');
  const [notifTypePickerOpen, setNotifTypePickerOpen] = useState(false);
  // Notification Types are a fixed list; they are not fetched from SAP.
  const loadNotifTypeOptions = useCallback(async () => {
    setNotifTypeOptionsError('');
    setNotifTypeOptions(NOTIFICATION_TYPE_OPTIONS);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setUnitOptionsLoading(true);
    fetchFunctionalLocationF4Options('units')
      .then(options => { if (!cancelled) { setUnitOptions(options); setUnitOptionsError(''); } })
      .catch(error => { if (!cancelled) setUnitOptionsError(error instanceof Error ? error.message : 'Unable to load Unit values'); })
      .finally(() => { if (!cancelled) setUnitOptionsLoading(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => { if (downtimeInfo.unit) setScreenUnit(downtimeInfo.unit); }, [downtimeInfo.unit]);

  useEffect(() => {
    let cancelled = false;
    setReporterOptionsLoading(true);
    fetchFunctionalLocationF4Options('reportedBy')
      .then(options => { if (!cancelled) { setReporterOptions(options); setReporterOptionsError(''); } })
      .catch(error => { if (!cancelled) setReporterOptionsError(error instanceof Error ? error.message : 'Unable to load Reported By values'); })
      .finally(() => { if (!cancelled) setReporterOptionsLoading(false); });
    return () => { cancelled = true; };
  }, []);
  const loadReporterOptions = useCallback(async () => {
    setReporterOptionsLoading(true);
    setReporterOptionsError('');
    try {
      setReporterOptions(await fetchFunctionalLocationF4Options('reportedBy'));
    } catch (error) {
      setReporterOptionsError(error instanceof Error ? error.message : 'Unable to load Reported By values');
    } finally {
      setReporterOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setEffectOptionsLoading(true);
    fetchFunctionalLocationF4Options('effect')
      .then(options => { if (!cancelled) { setEffectOptions(options); setEffectOptionsError(''); } })
      .catch(error => { if (!cancelled) setEffectOptionsError(error instanceof Error ? error.message : 'Unable to load Effect values'); })
      .finally(() => { if (!cancelled) setEffectOptionsLoading(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    loadPlanningPlantOptions();
    loadMaintenancePlantOptions();
    loadEquipmentOptions();
    loadFuncLocationOptions();
    loadNotifTypeOptions();
  }, [loadPlanningPlantOptions, loadMaintenancePlantOptions, loadEquipmentOptions, loadFuncLocationOptions, loadNotifTypeOptions]);

  useEffect(() => {
    if (isEditMode) return;
    let cancelled = false;
    fetchSapConfigs().then(() => {
      if (cancelled) return;
      const synced = findCreateNotificationConfigFromCache();
      if (!synced) return;
      setCreateConfig(synced);
    });
    return () => { cancelled = true; };
  }, [isEditMode]);

  const displayedPlanningPlantOptions = useMemo(() => {
    if (!planningPlant || planningPlantOptions.some(option => option.value === planningPlant)) return planningPlantOptions;
    return [{ value: planningPlant, text: '' }, ...planningPlantOptions];
  }, [planningPlant, planningPlantOptions]);

  const displayedMaintenancePlantOptions = useMemo(() => {
    if (!maintPlant || maintenancePlantOptions.some(option => option.value === maintPlant)) return maintenancePlantOptions;
    return [{ value: maintPlant, text: '' }, ...maintenancePlantOptions];
  }, [maintPlant, maintenancePlantOptions]);

  useEffect(() => {
    snapshotRef.current = {
      notifType, description, funcLocation, equipment, plannerGroup, planningPlant, workCentre, maintPlant,
      reportedBy, priority, notifDate, notifTime, reqStartDate, reqEndDate, malfuncStartDate, malfuncStartTime,
      breakdown, items,
    };
  }, [notifType, description, funcLocation, equipment, plannerGroup, planningPlant, workCentre, maintPlant, reportedBy, priority, notifDate, notifTime, reqStartDate, reqEndDate, malfuncStartDate, malfuncStartTime, breakdown, items]);

  const getSnapshot = (): NotificationFormSnapshot => snapshotRef.current || {
    notifType, description, funcLocation, equipment, plannerGroup, planningPlant, workCentre, maintPlant,
    reportedBy, priority, notifDate, notifTime, reqStartDate, reqEndDate, malfuncStartDate, malfuncStartTime,
    breakdown, items,
  };

  const applySapRowToForm = (sap: Record<string, unknown>, allRows: Record<string, unknown>[] = []) => {
    setOrderTypeValue(notificationOrderTypeValue(sap));
    liveNotificationRef.current = sap;
    setHeaderRow(sap);
    setNotifType(String(sap.QMART || ''));
    setDescription(String(sap.QMTXT || ''));
    setFuncLocation(String(sap.TPLNR || ''));
    setEquipment(String(sap.EQUNR || ''));
    setPlannerGroup(String(sap.INGRP || ''));
    setPlanningPlant(String(sap.IWERK || ''));
    setWorkCentre(String(sap.GEWRK || ''));
    setMaintPlant(String(sap.SWERK || ''));
    setReportedBy(String(sap.QMNAM || ''));
    setPriority(String(sap.PRIOK || ''));
    setNotifDate(sapCleanDate(String(sap.QMDAT || '')));
    setNotifTime(sapCleanTime(String(sap.MZEIT || '')));
    setReqStartDate(sapCleanDate(String(sap.STRMN || '')));
    setReqEndDate(sapCleanDate(String(sap.LTRMN || '')));
    setMalfuncStartDate(sapCleanDate(liveSapValue(sap, 'STRMLFNDATE', 'AUSVN')));
    setMalfuncStartTime(sapCleanTime(liveSapValue(sap, 'STRMLFNTIME', 'AUZTV')));
    setBreakdown(['X', '1', 'TRUE'].includes(String(sap.MSAUS || '').trim().toUpperCase()));
    {
      const unitEntry = Object.entries(sap).find(([key, value]) => ['unit', 'maueh'].includes(key.toLowerCase()) && String(value ?? '').trim());
      const liveUnit = String(unitEntry?.[1] ?? '').trim();
      if (liveUnit) setScreenUnit(liveUnit);
    }
    setApiFieldValues(previous => {
      const next = { ...previous };
      const normalizeSapKey = (key: string) => key.replace(/[_\s]/g, '').toLowerCase();
      // Capture live scalar fields the configured payload predates (e.g. newly
      // added API fields) so they flow into Create/Change payloads dynamically.
      // Prefer the Create contract's casing (e.g. LONG_TEXT) when the live GET
      // key only differs by underscores (e.g. LONGTEXT).
      Object.entries(sap).forEach(([liveKey, liveValue]) => {
        if (Array.isArray(liveValue) || (liveValue && typeof liveValue === 'object')) return;
        if (EXISTING_HEADER_KEYS.has(liveKey.toUpperCase())) return;
        if (Object.keys(next).some(key => normalizeSapKey(key) === normalizeSapKey(liveKey))) return;
        const contractKey = Object.keys(CREATE_NOTIFICATION_SAMPLE_PAYLOAD).find(
          key => normalizeSapKey(key) === normalizeSapKey(liveKey),
        );
        next[contractKey || liveKey] = liveValue;
      });
      return next;
    });
    const liveArray = (key: string) => {
      return (allRows.length ? allRows : [sap]).flatMap(row => {
        const match = Object.keys(row).find(candidate => candidate.toLowerCase() === key.toLowerCase());
        return match && Array.isArray(row[match]) ? row[match] as DynamicRow[] : [];
      });
    };
    const liveCauses = liveArray('CAUSE');
    const liveTasks = liveArray('TASK');
    const liveActivities = liveArray('ACTIVITY');
    setCauses(liveCauses);
    setTasks(liveTasks);
    taskBaseline.current = JSON.stringify(liveTasks);
    setActivities(liveActivities);
    // SAP returns one row per notification item — keep every item row.
    const nestedItems = liveArray('ITEMS');
    const itemRows = (nestedItems.length ? nestedItems : (allRows.length ? allRows : [sap]))
      .filter((r) => r.QLFDPOS || r.FETXT || r.OTGRP || r.OTEIL || r.FEGRP || r.FECOD)
      .map(r => ({
        ...r,
        QLFDPOS: String(stripSapLeadingZeros(r.QLFDPOS) || ''),
        FETXT: String(r.FETXT || ''),
        OTGRP: String(r[matchingRowKey(r, 'OTGRP')] ?? ''),
        OTEIL: String(r[matchingRowKey(r, 'OTEIL')] ?? ''),
        FEGRP: String(r[matchingRowKey(r, 'FEGRP')] ?? ''),
        FECOD: String(r[matchingRowKey(r, 'FECOD')] ?? ''),
        ITEM_CODE_TEXT: String(r[matchingRowKey(r, 'ITEM_CODE_TEXT')] ?? ''),
        DAMAGE_CODE_TEXT: String(r[matchingRowKey(r, 'DAMAGE_CODE_TEXT')] ?? ''),
      }));
    setItems(itemRows);
  };

  // Pre-fill from route state, then replace it with the live SAP row when editing.
  useEffect(() => {
    if (!isEditMode || !editNotifNumber) return;
    let cancelled = false;
    verifiedEditNumber.current = '';
    verifiedTasks.current = [];
    setSelectedTasks([]);
    hydratingEdit.current = true;
    try {
      setApiFieldValues({});
      applySapRowToForm({});
      const passed = selectedNotificationEditRows((location.state as { notification?: unknown } | null)?.notification, editNotifNumber);
      if (passed[0]) applySapRowToForm(passed[0], passed);
    } finally { hydratingEdit.current = false; editChanged.current = false; }
    setLoadingLiveNotification(true);
    (async () => {
      try {
        // This helper hydrates settings once; do not fetch configs again first.
        const getConfig = await getNotificationConfig();
        if (cancelled) return;
        setHeaderMappings(getConfig?.fields || []);
        const changeConfig = findChangeNotificationConfigFromCache();
        setCreateConfig(changeConfig);
        const live = await findSapNotificationRow(editNotifNumber, getConfig, true);
        if (cancelled) return;
        if (!live.row) {
          toast.error('Notification could not be refreshed from SAP.', { description: live.reason || 'The selected notification was not returned. Saving is blocked until it can be verified.' });
          return;
        }
        if (!editChanged.current) {
          hydratingEdit.current = true;
          try { setApiFieldValues({}); applySapRowToForm(live.row, live.rows || []); }
          finally { hydratingEdit.current = false; }
        }
        verifiedTasks.current = collectTasks(live.row, live.rows || []);
        // Preserve the displayed baseline if the user edited the preview.
        verifiedEditNumber.current = editNotifNumber;
      } catch (error) {
        if (!cancelled) toast.error('Notification could not be refreshed from SAP.', { description: error instanceof Error ? error.message : 'Unable to verify the notification. Saving is blocked.' });
      } finally {
        if (!cancelled) setLoadingLiveNotification(false);
      }
    })();
    return () => { cancelled = true; };
  }, [isEditMode, editNotifNumber, location.key]);

  // Auto-fill from URL params (from QR scan via external scanner)
  useEffect(() => {
    if (isEditMode) return; // Skip QR auto-fill in edit mode
    const eq = searchParams.get('eq');
    const fl = searchParams.get('fl');
    const p = searchParams.get('plant');
    if (eq) { setEquipment(eq); setScannedFrom(true); }
    if (fl) { setFuncLocation(fl); setScannedFrom(true); }
    if (p) { setPlanningPlant(p); setMaintPlant(p); setScannedFrom(true); }
  }, [searchParams, isEditMode]);

  const addItem = () => {
    setItems(current => [...current, {
      QLFDPOS: '',
      FETXT: '',
      OTGRP: '',
      OTEIL: '',
      FEGRP: '',
      FECOD: '',
      ITEM_CODE_TEXT: '',
      DAMAGE_CODE_TEXT: '',
    }]);
  };

  const updateItem = (idx: number, field: keyof SapNotificationItem, value: string) => {
    setItems(current => current.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };


  const extractSapCookieHeader = (headers: Record<string, unknown>): string => {
    const rawSetCookie = headers?.['set-cookie'] || headers?.['Set-Cookie'];
    if (!rawSetCookie) return '';

    const cookies = Array.isArray(rawSetCookie) ? rawSetCookie : [String(rawSetCookie)];
    return cookies
      .map((cookie) => String(cookie).split(';')[0].trim())
      .filter(Boolean)
      .join('; ');
  };

  const findSapNotificationRow = async (notificationNo: string, resolvedConfig?: SapApiConfig, settingsLoaded = false) => {
    // Full details come from the configured Fetch Notification PUT when present; else the list GET.
    if (!settingsLoaded && !resolvedConfig) await getNotificationConfig();
    const fetchConfig = pickNotificationFetchConfig();
    if (fetchConfig) {
      const fetched = await fetchNotificationDetail(fetchConfig, notificationNo);
      return { row: fetched.row, rows: fetched.row ? [fetched.row] : [], reason: fetched.reason };
    }
    const getConfig = settingsLoaded ? resolvedConfig : await getNotificationConfig();
    if (!getConfig) return { row: null as Record<string, unknown> | null, rows: [] as Record<string, unknown>[], reason: 'No active GET Notifications API is configured.' };
    const result = await callNotificationDisplay(getConfig);
    if (result.status < 200 || result.status >= 300) {
      return { row: null as Record<string, unknown> | null, rows: [] as Record<string, unknown>[], reason: `GET Notifications returned ${result.status}.` };
    }
    let parsed: unknown;
    try { parsed = JSON.parse(result.body); } catch { return { row: null as Record<string, unknown> | null, rows: [], reason: 'GET Notifications response could not be parsed.' }; }
    const rows = notificationEditRows(parsed, notificationNo);
    return { row: rows[0] || null, rows, reason: rows.length ? '' : `Notification ${notificationNo} is not available in SAP GET response.` };
  };

  const verifySapNotificationUpdate = async (notificationNo: string, expectedChange: Record<string, unknown>) => {
    const getConfig = await getNotificationConfig();
    const detailConfig = pickNotificationFetchConfig();
    if (detailConfig) {
      const fetched = await fetchNotificationDetail(detailConfig, notificationNo);
      if (!fetched.row) return { verified: false, reason: fetched.reason };
      const detailRow = fetched.row;
      const fields = ['QMTXT', 'TPLNR', 'EQUNR', 'INGRP', 'IWERK', 'GEWRK', 'SWERK', 'QMNAM', 'PRIOK', 'QMDAT', 'STRMN', 'LTRMN'];
      const compact = (value: unknown) => String(value ?? '').replace(/[^0-9a-zA-Z]/g, '').toUpperCase();
      const bad = fields.find(f => { const e = String(expectedChange[f.toLowerCase()] ?? expectedChange[f] ?? '').trim(); return e && compact(detailRow[f]) !== compact(e); });
      return bad ? { verified: false, reason: `SAP still returns old ${bad}: "${String(detailRow[bad] ?? '').trim() || '(blank)'}".` } : { verified: true, reason: '' };
    }
    if (!getConfig) return { verified: false, reason: 'No active GET Notifications API is configured for verification.' };

    const verifyResult = await callNotificationDisplay(getConfig);
    if (verifyResult.status < 200 || verifyResult.status >= 300) {
      return { verified: false, reason: `GET Notifications returned ${verifyResult.status}.` };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(verifyResult.body);
    } catch {
      return { verified: false, reason: 'GET Notifications response could not be parsed.' };
    }

    const row = extractSapRows(parsed).find((item) => stripSapLeadingZeros(item.QMNUM) === stripSapLeadingZeros(notificationNo));
    if (!row) return { verified: false, reason: `Notification ${notificationNo} was not found in SAP GET response.` };

    const compareFields = ['QMTXT', 'TPLNR', 'EQUNR', 'INGRP', 'IWERK', 'GEWRK', 'SWERK', 'QMNAM', 'PRIOK', 'QMDAT', 'STRMN', 'LTRMN'];
    const expectedValue = (field: string) => String(expectedChange[field.toLowerCase()] ?? expectedChange[field] ?? '').trim();
    const mismatch = compareFields.find((field) => {
      const expected = expectedValue(field);
      if (!expected) return false;
      const actual = String(row[field] ?? '').trim();
      const compact = (value: string) => value.replace(/[^0-9a-zA-Z]/g, '').toUpperCase();
      return compact(actual) !== compact(expected);
    });

    if (!mismatch) return { verified: true, reason: '' };

    return { verified: false, reason: `SAP GET still returns old ${mismatch}: "${String(row[mismatch] ?? '').trim() || '(blank)'}".` };
  };

  const buildSapPayload = (config: SapApiConfig, snapshot: NotificationFormSnapshot) => {
    const payloadItems = snapshot.items.length > 0 ? snapshot.items : [];
    // A box the screen shows must be sent as the screen shows it, so a saved template
    // sample can never be sent for a field the user left empty.
    // Derive shown boxes from the same config Save uses, so an early Save cannot fall back to template samples.
    const shownFields = getDynamicHeaderFields(config, { ...parseConfiguredCreatePayload(config), ...apiFieldValues })
      .map(field => ({ key: field.key, label: field.label, node: null }))
      .filter(field => !isHiddenHeaderField(field));
    const renderedEffectValues = screenValues(shownFields, apiFieldValues);
    const screenPayload: Record<string, unknown> = {
      ...apiFieldValues,
      ...renderedEffectValues,
      ACTION: 'CREATE',
      QMART: snapshot.notifType,
      QMTXT: snapshot.description,
      TPLNR: snapshot.funcLocation,
      EQUNR: snapshot.equipment,
      INGRP: snapshot.plannerGroup,
      IWERK: snapshot.planningPlant,
      GEWRK: snapshot.workCentre,
      SWERK: snapshot.maintPlant,
      MSAUS: snapshot.breakdown ? 'X' : '',
      // Company Code exactly as displayed in the header (fetched or loaded); blank stays blank.
      BUKRS: String(fetchedCompanyCode ?? headerValues.companyCode ?? ''),
      QMNAM: snapshot.reportedBy,
      PRIOK: snapshot.priority,
      QMDAT: snapshot.notifDate,
      MZEIT: snapshot.notifTime,
      STRMN: snapshot.reqStartDate,
      LTRMN: snapshot.reqEndDate,
      AUSVN: snapshot.malfuncStartDate,
      AUZTV: snapshot.malfuncStartTime,
      // The combined Malfunction Start control owns this time; never send the template sample.
      STRMLFNTIME: snapshot.malfuncStartTime,
      // Send Revision from the box actually shown: configured box when present, else the local box.
      REVISION: resolveCreateRevision(shownFields, { ...apiFieldValues, ...renderedEffectValues }, screenRevision),
      ...(payloadItems.length ? { ITEMS: fillNotificationSortNumbers(payloadItems, 'QLFDPOS') } : {}),
      ...(causes.length ? { CAUSE: fillNotificationSortNumbers(causes, 'ITEM_SORT_NO') } : {}),
      ...(tasks.length ? { TASK: fillNotificationSortNumbers(tasks, 'TASK_SORT_NO') } : {}),
      ...(activities.length ? { ACTIVITY: fillNotificationSortNumbers(activities, 'ITEM_SORT_NO') } : {}),
    };
    const finalPayload = buildCreateNotificationPayload(config, screenPayload);
    const rootKey = String(config.bodyRootKey || '').trim();
    if (rootKey) return finalPayload;
    let configured: Record<string, unknown> = {};
    try { configured = JSON.parse(config.bodyTemplate || '{}') || {}; } catch { configured = {}; }
    // Screen values fill structure keys an older saved template does not list.
    return shapeCreateNotificationPayload({ ...screenPayload, ...finalPayload }, configured);
  };

  const firstNonEmpty = (...values: unknown[]) => {
    const value = values.find((item) => String(item ?? '').trim() !== '');
    return value == null ? '' : String(value);
  };

  const matchingKeyIn = (target: Record<string, unknown>, key: string) => Object.keys(target).some(k => k.toLowerCase() === key.toLowerCase());

  const buildChangePayload = (config: SapApiConfig, liveRow: Record<string, unknown>, notificationNo: string) => {
    const sapQmnum = firstNonEmpty(liveRow.QMNUM, notificationNo);
    const workingTemplate = loadWorkingChangeTemplate();
    const configuredTemplate = parseConfiguredCreatePayload(config);
    const templateChange = workingTemplate?.CHANGE && typeof workingTemplate.CHANGE === 'object'
      ? { ...configuredTemplate, ...workingTemplate.CHANGE as Record<string, unknown> }
      : configuredTemplate;
    const descriptionWritable = Boolean(configuredChangeItemDescriptionKey(configuredTemplate, objectPartDescriptionKey));
    const payloadItems = items.map((item) => withScreenValues({
      ...item,
      QLFDPOS: firstNonEmpty(item.QLFDPOS, liveRow.QLFDPOS),
      FETXT: String(item.FETXT ?? liveRow.FETXT ?? ''),
      OTGRP: item.OTGRP,
      OTEIL: item.OTEIL,
      FEGRP: item.FEGRP,
      FECOD: item.FECOD,
      ITEM_CODE_TEXT: item.ITEM_CODE_TEXT,
      DAMAGE_CODE_TEXT: item.DAMAGE_CODE_TEXT,
    }, descriptionWritable ? { [objectPartDescriptionKey]: String(item[matchingRowKey(item, objectPartDescriptionKey)] ?? '') } : {}));

    const screenEdits = preserveConfiguredBlankNotificationFields(templateChange, liveNotificationRef.current, {
        QMNUM: sapQmnum,
        QMTXT: description.trim(),
        TPLNR: funcLocation,
        EQUNR: equipment,
        INGRP: plannerGroup,
        IWERK: planningPlant,
        GEWRK: workCentre,
        SWERK: maintPlant,
        MSAUS: breakdown ? 'X' : '',
        QMNAM: reportedBy,
        PRIOK: priority,
        QMDAT: notifDate,
        MZEIT: notifTime,
        STRMN: reqStartDate,
        LTRMN: reqEndDate,
        AUSVN: malfuncStartDate,
        AUZTV: malfuncStartTime,
    });

    // The configured body is a shape; its sample values must never reach SAP.
    const shapeConfig = { ...config, bodyTemplate: JSON.stringify(blankChangeTemplateShape(JSON.parse(config.bodyTemplate || '{}'))) };
    const shape = blankChangeTemplateShape(templateChange) as Record<string, unknown>;
    const liveFill = liveValuesForSampleFields(templateChange, liveNotificationRef.current);
    const arrays = (key: string, rows: unknown[]) => matchingKeyIn(templateChange, key) ? { [key]: rows } : rows.length ? { [key]: rows } : {};
    return shapeChangeNotificationPayload(buildChangeNotificationPayload(shapeConfig, {
      CHANGE: {
        ...withScreenValues({
        ...shape,
        ...liveFill,
        ...screenEdits,
        ...apiFieldValues,
        }, {
        BUKRS: String(fetchedCompanyCode ?? headerValues.companyCode ?? ''),
        QMNUM: sapQmnum,
        ...(() => { const ie = inspectionEditsRef.current; const own = !ie.id || sameNotificationId(ie.id, editNotifNumber); return {
          qmnam: String(reportedBy || (liveSapValue(liveRow, 'QMNAM') ?? '')).trim(),
          inspk: (own && ie.by !== undefined ? ie.by : String(liveSapValue(liveRow, 'INSPK', 'TECH_INSPECTION_BY', 'ERNAM_TI') ?? '')).trim().slice(0, 12),
          datan: own && ie.on !== undefined ? ie.on : sapCleanDate(liveSapValue(liveRow, 'DATAN', 'TECH_INSPECTION_ON', 'DATE_TI')),
        }; })(),
        }),
        ...arrays('ITEMS', fillNotificationSortNumbers(payloadItems, 'QLFDPOS')),
        ...arrays('CAUSE', fillNotificationSortNumbers(causes, 'ITEM_SORT_NO')),
        ...arrays('TASK', fillNotificationSortNumbers(tasks, 'TASK_SORT_NO')),
        ...arrays('ACTIVITY', fillNotificationSortNumbers(activities, 'ITEM_SORT_NO')),
      },
    }), { ...templateChange, [matchingRowKey(templateChange, 'ITEMS')]: configuredTemplate[matchingRowKey(configuredTemplate, 'ITEMS')] }, objectPartDescriptionKey);
  };

  const handleSave = async () => {
    if (isLocked) return;
    if (isDisplayMode) return;
    if (saving || submissionPending.current || taskActionLock.current || taskActionPending || notificationActionBusy.current) return;
    const snapshot = getSnapshot();
    if (loadingLiveNotification) {
      toast.error('Live SAP data is still loading. Please wait and save again.');
      return;
    }
    if (isEditMode && verifiedEditNumber.current !== editNotifNumber) {
      toast.error('This notification could not be verified in SAP. Reopen it to refresh before saving.');
      return;
    }

    if (!snapshot.notifType || !snapshot.description) {
      setActiveTab('Notification');
      setFormError('Notification Type and Description are required.');
      toast.error('Notification Type and Description are required.');
      return;
    }

    if (!isEditMode && String(snapshot.notifType ?? '').trim().toUpperCase() === 'R2' && !snapshot.breakdown) {
      setActiveTab('Notification');
      setBreakdownError(true);
      toast.error('Breakdown Indicator is required.');
      return;
    }

    setFormError('');
    submissionPending.current = true;
    setSaving(true);
    setCreationResult(undefined);
    // Own the entire Save lifecycle, including prechecks and verification reads.
    const endSaveActivity = beginSapRequest('write');

    try {
      let config;
      let finalPayload: unknown;

      if (isEditMode) {
        // Look for the configured Change/Update Notification API and use its saved method.
        // The API Settings test uses this same config, so edit-save must not force another method.
        const changeConfig = findActiveConfig('Change Notification', 'PUT') || findActiveConfig('Update Notification', 'PUT');
        config = changeConfig ? { ...changeConfig, method: (changeConfig.method || 'PUT').toUpperCase() } : undefined;
        if (!config) {
          toast.error('No active "Change Notification" API config found. Please configure it in SAP Integration.');
          setSaving(false);
          return;
        }
        const live = await findSapNotificationRow(editNotifNumber || '');
        if (!live.row) {
          toast.error('Cannot update this notification in SAP.', {
            description: live.reason || 'The notification number does not exist in SAP, so the Change API returns “Data is not available”.',
            duration: 10000,
          });
          return;
        }

        setCreateConfig(config);
        finalPayload = buildChangePayload(config, live.row, editNotifNumber || '');

      } else {
        config = createConfig || findCreateNotificationConfigFromCache();
        if (!config) {
          toast.error('No active POST "Create Notification" API config found. Please configure it in SAP Integration.');
          setSaving(false);
          return;
        }
        finalPayload = buildSapPayload(config, snapshot);

        const validation = validateCreateNotificationPayload(config, finalPayload);
        if (validation) {
          toast.error(validation);
          setSaving(false);
          return;
        }

        // The middleware owns the token/cookie handshake and keeps the SAP session together.
      }

      const objectPartContractError = validateNotificationObjectPartContract(config, items, f4Targets('OBJECT_PART'));
      if (objectPartContractError) {
        setActiveTab('Items');
        setFormError(objectPartContractError);
        toast.error(objectPartContractError, { duration: 10000 });
        return;
      }

      const activityContractError = validateNotificationActivityContract(config, activities, f4Targets('ACTIVITY'));
      if (activityContractError) {
        setActiveTab('Activities');
        setFormError(activityContractError);
        toast.error(activityContractError, { duration: 10000 });
        return;
      }

      console.log('📤 Using config:', config.name, config.id, 'endpoint:', config.endpointPath);
      const result = isEditMode
        ? await callChangeNotification(config, finalPayload)
        : await callCreateNotification(config, finalPayload, { prebuilt: true });
      console.log('📥 Notification response status:', result.status);
      if (!isEditMode && 'business' in result && (!result.business.success || result.status < 200 || result.status >= 300)) {
        const business = result.business;
        setCreationResult({
          httpStatus: result.status, configId: config.id, body: result.body,
          requestBody: 'requestBody' in result ? result.requestBody : finalPayload,
          message: business.message, number: business.number, failed: business.failed,
          reason: result.status < 200 || result.status >= 300 ? `SAP transport returned HTTP ${result.status}; creation was not confirmed.` : 'reason' in business ? business.reason : 'SAP creation was not confirmed.',
        });
      }

      if (result.status >= 200 && result.status < 300) {
        let parsed: any = {};
        try { parsed = JSON.parse(result.body); } catch {}
        
        if (isEditMode) {
          const responseData = Array.isArray(parsed) ? parsed[0] : parsed;
          const msgText = String(responseData?.MSGTXT || parsed || '');
          const status = String(responseData?.STATUS || '').toUpperCase();
          
          const changeBusiness = ('business' in result ? result.business : undefined) as { message?: string; failed?: boolean } | undefined;
          const failureMessage = changeBusiness?.message || msgText;
          if (changeBusiness?.failed || status === 'FALSE' || /data is not available|no data found|not available|error|failed/i.test(msgText)) {
            toast.error(failureMessage || 'SAP rejected the update. Please check the notification data.', {
              description: `Notification ${editNotifNumber} | ${config.method} ${config.endpointPath}`,
              duration: 12000,
            });
            return;
          }

          const verificationPayload = (finalPayload as { CHANGE?: Record<string, unknown> }).CHANGE || {};
          const verification = await verifySapNotificationUpdate(editNotifNumber || '', verificationPayload);
          if (!verification.verified) {
            console.warn('SAP Change Notification succeeded, but GET verification did not match yet:', verification.reason);
          }

          navigate(`/notifications${editNotifNumber ? `?new=${editNotifNumber}` : ''}`, {
            state: {
              creationMessage: msgText || `Notification #${editNotifNumber} updated successfully in SAP`,
            },
          });
        } else {
          const business = 'business' in result ? result.business : undefined;
          if (!business?.success || !business.number) {
            toast.error(business?.failed ? business.message || 'SAP rejected the notification creation.'
              : 'Creation is unconfirmed: SAP did not return a successful creation result and notification number.', {
              description: business?.failed ? undefined : 'Your values are retained. Check SAP before submitting again to avoid duplicates.',
              duration: 12000,
            });
            return;
          }
          navigate(`/notifications?new=${encodeURIComponent(business.number)}`, {
            state: { creationMessage: business.message, createdNotificationNumber: business.number },
          });
        }
      } else {
        toast.error(`SAP API error ${result.status}: ${result.body}`, {
          description: !isEditMode && result.status >= 500 ? 'Creation may be unconfirmed. Check SAP before submitting again.' : undefined,
          duration: 12000,
        });
      }
    } catch (err: any) {
      if (!isEditMode) setCreationResult({ httpStatus: 0, configId: createConfig?.id || '', body: '', message: '', number: '', failed: false, reason: 'No confirmed creation result was received. Check SAP before submitting again.' });
      toast.error(`Failed to ${isEditMode ? 'update' : 'create'} notification: ${err.message}`);
    } finally {
      submissionPending.current = false;
      setSaving(false);
      endSaveActivity();
    }
  };

  const handleQrScan = (text: string = qrInput) => {
    const data = parseQrEquipment(text);
    if (data) {
      if (data.eq) setEquipment(data.eq);
      if (data.fl) setFuncLocation(data.fl);
      if (data.plant) { setPlanningPlant(data.plant); setMaintPlant(data.plant); }
      setScannedFrom(true);
      setShowQrDialog(false);
      setQrInput('');
      toast.success('Equipment data loaded from QR code');
    } else {
      toast.error('Invalid QR code data. Please scan a valid equipment QR code.');
    }
  };

  const handleTechnicalObjectFetch = async (lookup: 'equipment' | 'functionalLocation', equipmentOverride?: string, funcLocationOverride?: string) => {
    const equipmentValue = equipmentOverride ?? equipment;
    const funcLocationValue = funcLocationOverride ?? funcLocation;
    if (lookup === 'equipment' && !equipmentValue.trim()) {
      toast.error('Equipment is required to fetch technical object data');
      return;
    }
    if (lookup === 'functionalLocation' && !funcLocationValue.trim()) {
      toast.error('Functional Location is required to fetch technical object data');
      return;
    }
    setFetchingTechnicalObject(true);
    try {
      const { values, message } = await fetchNotificationTechnicalObject(
        { EQUNR: equipmentValue, TPLNR: funcLocationValue },
        lookup,
      );
      if (Object.prototype.hasOwnProperty.call(values, 'EQUNR')) setEquipment(values.EQUNR ?? '');
      if (Object.prototype.hasOwnProperty.call(values, 'TPLNR')) setFuncLocation(values.TPLNR ?? '');
      if (Object.prototype.hasOwnProperty.call(values, 'IWERK')) setPlanningPlant(values.IWERK ?? '');
      if (Object.prototype.hasOwnProperty.call(values, 'SWERK')) setMaintPlant(values.SWERK ?? '');
      if (Object.prototype.hasOwnProperty.call(values, 'INGRP')) setPlannerGroup(values.INGRP ?? '');
      if (Object.prototype.hasOwnProperty.call(values, 'GEWRK')) setWorkCentre(values.GEWRK ?? '');
      if (Object.prototype.hasOwnProperty.call(values, 'BUKRS')) setFetchedCompanyCode(values.BUKRS ?? '');
      toast.success(message || 'Technical object data loaded from SAP');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to fetch technical object data from SAP');
    } finally {
      setFetchingTechnicalObject(false);
    }
  };

  const equipmentText = equipmentOptions.find(option => option.value === equipment.trim())?.text || '';
  const handleEquipmentSelect = (code: string) => {
    setEquipmentPickerOpen(false);
    setEquipment(code);
    void handleTechnicalObjectFetch('equipment', code);
  };

  const notifTypeText = notifTypeOptions.find(option => option.value === notifType.trim())?.text || '';
  const handleNotifTypeSelect = (code: string) => {
    setNotifTypePickerOpen(false);
    setNotifType(code);
  };

  const funcLocationText = funcLocationOptions.find(option => option.value === funcLocation.trim())?.text || '';
  const handleFuncLocationSelect = (code: string) => {
    setFuncLocationPickerOpen(false);
    setFuncLocation(code);
    void handleTechnicalObjectFetch('functionalLocation', undefined, code);
  };

  const handleEquipmentKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    void handleTechnicalObjectFetch('equipment');
  };

  const handleFunctionalLocationKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    void handleTechnicalObjectFetch('functionalLocation');
  };


  const renderArraySection = (section: 'CAUSE' | 'TASK' | 'ACTIVITY') => {
        const rows = section === 'CAUSE' ? causes : section === 'TASK' ? tasks : activities;
        const setRows = section === 'CAUSE' ? setCauses : section === 'TASK' ? setTasks : setActivities;
        const configuredTemplate = parseConfiguredCreatePayload(createConfig);
        const fallbackConfig = isEditMode ? findCreateNotificationConfigFromCache() : undefined;
        const schema = notificationArraySchema(configuredTemplate, section, createConfig?.fields, rows,
          parseConfiguredCreatePayload(fallbackConfig), fallbackConfig?.fields, REQUEST_FIELD_LABELS);
        const columns = schema.columns.map(column => REQUEST_FIELD_LABELS[column.key.toUpperCase()] && normalizedSapKey(column.label) === normalizedSapKey(column.key)
          ? { ...column, label: REQUEST_FIELD_LABELS[column.key.toUpperCase()] } : column);
        const serialKey = section === 'TASK' ? 'TASK_SORT_NO' : 'ITEM_SORT_NO';
        const canAdd = columns.some(column => column.writable && normalizedSapKey(column.key) !== normalizedSapKey(serialKey));
        if (!columns.some(column => normalizedSapKey(column.key) === normalizedSapKey(serialKey))) {
          columns.unshift({ key: serialKey, label: REQUEST_FIELD_LABELS[serialKey], writable: false });
        }
        if (section === 'TASK') {
          // Display order only: Item Sort Number first, then Task Sort Number.
          const itemIdx = columns.findIndex(c => normalizedSapKey(c.key) === normalizedSapKey('ITEM_SORT_NO'));
          const taskIdx = columns.findIndex(c => normalizedSapKey(c.key) === normalizedSapKey('TASK_SORT_NO'));
          if (itemIdx > taskIdx && taskIdx >= 0) { const [item] = columns.splice(itemIdx, 1); columns.splice(taskIdx, 0, item); }
        }
        const selectableTasks = section === 'TASK' && isEditMode;
        // Presentation only: retain the complete schema and rows for Add and SAP writes.
        const codeTextKey = section === 'ACTIVITY' ? 'ACT_CODE_TEXT' : `${section}_CODE_TEXT`;
        const codeTextLabels = section === 'ACTIVITY' ? ['Activity Code Text', 'Act Code Text'] : [`${section} Code Text`];
        const visibleColumns = columns.filter(column =>
          ![normalizedSapKey(codeTextKey), normalizedSapKey(f4Targets(section).codeTextField)].includes(normalizedSapKey(column.key))
          && !codeTextLabels.some(label => normalizedSapKey(column.label) === normalizedSapKey(label)));
        const displayedRows = section === 'CAUSE' ? notificationItemOrder(rows, 'ITEM_SORT_NO') : rows.map((row, originalIndex) => ({ row, originalIndex }));
        return (
          <section key={section} className="min-w-0">
            <div className="mb-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="text-sm font-bold leading-6">{section === 'CAUSE' ? 'Causes' : section === 'TASK' ? 'Tasks' : 'Activities'}</CardTitle>
                <Button variant="success" type="button" size="sm" disabled={!canAdd} onClick={() => {
                  if (!canAdd) return;
                  setRows(current => [...current, { ...schema.blankRow }]);
                }}>
                  <Plus className="h-3 w-3 mr-1" /> Add {section === 'ACTIVITY' ? 'Activity' : section.charAt(0) + section.slice(1).toLowerCase()}
                </Button>
              </div>
              {!canAdd && <p role="status" className="mt-2 text-xs text-muted-foreground">Adding rows requires editable {section === 'CAUSE' ? 'Cause' : section === 'TASK' ? 'Task' : 'Activity'} fields in the active {isEditMode ? 'Change' : 'Create'} Notification configuration.</p>}
              {f4Error[section] && (
                <div className="flex items-center gap-2 text-xs text-destructive">
                  <span>{f4Error[section]}</span>
                  <Button type="button" size="sm" variant="outline" className="h-7" onClick={() => void loadF4Lookup(section, notifType, true)}>Retry</Button>
                </div>
              )}
            </div>
            {selectableTasks && <div className="mb-4">
              <NotificationActionToolbar notificationNumber={editNotifNumber || undefined} taskMode taskSortNumber={selectedTask}
                actionKeys={['TASK_RELEASE', 'TASK_COMPLETE']} disabled={taskActionsDisabled} onBusyChange={setTaskActionPending}
                getTaskReleaseApis={() => getNotificationTaskReleaseConfigs().map(({ id, name, system }) => ({ id, name, system }))}
                onTaskRelease={(number, task, apiId) => runSelectedTaskAction('release', number, task, apiId)}
                onTaskComplete={(number, task) => runSelectedTaskAction('complete', number, task)} />
              {taskRowsDirty && <p role="status" className="mt-2 text-xs text-muted-foreground">Save task changes before releasing or completing a task.</p>}
              {(() => {
                if (taskRowsDirty || isReadOnly || saving || taskActionPending || notificationActionPending) return null;
                if (loadingLiveNotification) return <p role="status" className="mt-2 text-xs text-muted-foreground">Checking tasks with SAP… selection unlocks when it finishes.</p>;
                if (verifiedEditNumber.current !== editNotifNumber) return <p role="status" className="mt-2 text-xs text-destructive">Tasks could not be verified with SAP, so selection is locked. Reopen the notification to retry.</p>;
                const ids = rows.map(r => notificationTaskSortNumber(r));
                if (rows.length && ids.some(id => !id || !String(id).replace(/^0+/, ''))) return <p role="status" className="mt-2 text-xs text-destructive">Some tasks have no Task Sort Number in SAP's reply, so they can't be selected.</p>;
                if (rows.length && rows.some(r => !taskExistsOnce(verifiedTasks.current, notificationTaskKey(r)))) return <p role="status" className="mt-2 text-xs text-destructive">Some tasks were not found in SAP's latest reply. Reopen the notification to refresh them.</p>;
                return null;
              })()}
            </div>}
            <div className="notification-table-scroll">
              <Table>
                <TableHeader><TableRow>{selectableTasks && (() => {
                  const ids = uniqueNotificationTaskIds(rows.map(r => notificationTaskKey(r) || '').filter(id => id && taskExistsOnce(tasks, id) && taskExistsOnce(verifiedTasks.current, id)));
                  const selectableRows = tasks.map((r, i) => ({ id: notificationTaskKey(r) || '', i })).filter(({ id }) => ids.includes(id) || ids.some(x => x.replace(/^0+/, '') === id.replace(/^0+/, ''))).map(({ i }) => i);
                  const all = selectableRows.length > 0 && selectableRows.every(i => selectedTaskRows.includes(i));
                  const some = selectableRows.some(i => selectedTaskRows.includes(i));
                  void all; void some;
                  return <TableHead className="w-12">Select</TableHead>;
                })()}{visibleColumns.map(column => <TableHead key={column.key}>{displayFieldLabel(column.label)}</TableHead>)}<TableHead className="w-12" /></TableRow></TableHeader>
                <TableBody>
                  {rows.length === 0 ? (
                    <TableRow><TableCell colSpan={visibleColumns.length + 1 + (selectableTasks ? 1 : 0)} className="text-center text-sm text-muted-foreground py-8">No rows added.</TableCell></TableRow>
                  ) : displayedRows.map(({ row, originalIndex: rowIndex }, displayIndex) => (
                    <TableRow key={rowIndex} data-state={selectableTasks && selectedTaskRows.includes(rowIndex) ? 'selected' : undefined}>
                      {selectableTasks && <TableCell><input type="radio" name="notification-task-select" aria-label={`Select task ${notificationTaskSortNumber(row) || `row ${displayIndex + 1}`}`}
                        className="notification-task-radio h-4 w-4 accent-primary" checked={selectedTaskRows.includes(rowIndex)}
                        disabled={taskActionsDisabled || !taskExistsOnce(tasks, notificationTaskKey(row)) || !taskExistsOnce(verifiedTasks.current, notificationTaskKey(row))}
                        onChange={() => { if (!notificationTaskSortNumber(row)) return; setSelectedTaskRows([rowIndex]); }} /></TableCell>}
                      {visibleColumns.map(column => (
                        <TableCell key={column.key}>
                          {section === 'ACTIVITY' && normalizedSapKey(column.key) === normalizedSapKey('ACT_SORT_NO') ? (
                            <Input aria-label={`Act Sort No ${displayIndex + 1}`} className="notification-activity-sort-no h-8 font-mono text-sm" value="1" readOnly />
                          ) : section === 'TASK' && normalizedSapKey(column.key) === normalizedSapKey('TASK_SORT_NO') ? (
                            <Input aria-label={`Task ${REQUEST_FIELD_LABELS[serialKey]} ${displayIndex + 1}`} className="notification-task-sort-no h-8 font-mono text-sm" value="1" readOnly />
                          ) : section === 'TASK' && normalizedSapKey(column.key) === normalizedSapKey('ITEM_SORT_NO') ? (
                            <Input aria-label={`Task Item Sort Number ${displayIndex + 1}`} className="notification-item-sort-number h-8 font-mono text-sm" value={String(displayIndex + 1)} readOnly />
                          ) : section === 'ACTIVITY' && !isEditMode && normalizedSapKey(column.key) === normalizedSapKey('ITEM_SORT_NO') ? (
                            <Input aria-label={`Activity Item Sort Number ${displayIndex + 1}`} className="notification-item-sort-number h-8 font-mono text-sm" value={String(displayIndex + 1)} readOnly />
                          ) : normalizedSapKey(column.key) === normalizedSapKey(serialKey) ? (
                            <Input aria-label={`${section === 'CAUSE' ? 'Cause' : section === 'TASK' ? 'Task' : 'Activity'} ${REQUEST_FIELD_LABELS[serialKey]} ${displayIndex + 1}`} className="notification-item-sort-number h-8 font-mono text-sm" value={section === 'CAUSE' ? String(displayIndex + 1) : String(row[matchingRowKey(row, serialKey)] ?? '')}
                              placeholder={String(displayIndex + 1)} inputMode="numeric" maxLength={4} readOnly={section === 'CAUSE' || isDisplayMode}
                              onChange={section === 'CAUSE' || isDisplayMode ? undefined : event => { const value = event.target.value.replace(/\D/g, '').slice(0, 4); setRows(current => current.map((item, index) => index === rowIndex ? { ...item, [matchingRowKey(item, serialKey)]: value } : item)); }} />
                          ) : section === 'CAUSE' && normalizedSapKey(column.key) === normalizedSapKey('CAUSE_SORT_NO') ? (
                            <Input aria-label={`Cause Sort No ${displayIndex + 1}`} className="notification-cause-sort-no h-8 font-mono text-sm" value="1" readOnly />
                          ) : normalizedSapKey(column.key) === normalizedSapKey(f4Targets(section).groupField) ? (() => {
                            const currentValue = String(row[matchingRowKey(row, column.key)] ?? '');
                            const options = f4Lookup[section]?.groups || [];
                            return (
                              <Select value={currentValue} onValueChange={value => updateF4Group(section, rowIndex, value)} disabled={!column.writable || !notifType || f4Loading[section]}>
                                <SelectTrigger aria-label={`${section} group ${rowIndex + 1}`} className="h-8 min-w-48 text-sm"><SelectValue placeholder={f4Loading[section] ? 'Loading…' : options.length ? 'Select group' : 'No groups available'} /></SelectTrigger>
                                <SelectContent>
                                  {currentValue && !options.some(option => option.value === currentValue) && <SelectItem value={currentValue}>{currentValue}</SelectItem>}
                                  {options.map(option => <SelectItem key={option.value} value={option.value}>{option.text ? `${option.value} — ${option.text}` : option.value}</SelectItem>)}
                                </SelectContent>
                              </Select>
                            );
                          })() : normalizedSapKey(column.key) === normalizedSapKey(f4Targets(section).codeField) ? (() => {
                            const groupKey = matchingRowKey(row, f4Targets(section).groupField);
                            const groupValue = String(row[groupKey] ?? '');
                            const options = f4Lookup[section]?.groups.find(group => group.value === groupValue)?.codes || [];
                            const currentValue = String(row[matchingRowKey(row, column.key)] ?? '');
                            return (
                              <Select value={currentValue} onValueChange={value => updateF4Code(section, rowIndex, value)} disabled={!column.writable || !groupValue || f4Loading[section]}>
                                <SelectTrigger aria-label={`${section} code ${rowIndex + 1}`} className="h-8 min-w-48 text-sm"><SelectValue placeholder={groupValue ? options.length ? 'Select code' : 'No codes available' : 'Select group first'} /></SelectTrigger>
                                <SelectContent>
                                  {currentValue && !options.some(option => option.code === currentValue) && <SelectItem value={currentValue}>{currentValue}</SelectItem>}
                                  {options.map(option => <SelectItem key={option.code} value={option.code}>{option.text ? `${option.code} — ${option.text}` : option.code}</SelectItem>)}
                                </SelectContent>
                              </Select>
                            );
                          })() : section === 'TASK' && isTaskStatusKey(column.key) ? (
                            <Input readOnly aria-label={`Task Status ${displayIndex + 1}`} className="h-8 min-w-32 text-sm" value={taskStatusText(row)} />
                          ) : (
                            <Input readOnly={!column.writable} className={normalizedSapKey(column.key) === normalizedSapKey('ITEM_SORT_NO') ? 'notification-item-sort-number h-8 text-sm' : 'h-8 min-w-32 text-sm'} value={String(row[matchingRowKey(row, column.key)] ?? '')} onChange={event => setRows(current => current.map((item, index) => index === rowIndex ? { ...item, [matchingRowKey(item, column.key)]: event.target.value } : item))} />
                          )}
                        </TableCell>
                      ))}
                      <TableCell><Button title={`Remove ${section.toLowerCase()} ${displayIndex + 1}`} aria-label={`Remove ${section.toLowerCase()} ${displayIndex + 1}`} variant="ghost" size="icon" className="notification-remove h-9 w-9" onClick={() => setRows(current => current.filter((_, index) => index !== rowIndex))}><Trash2 className="h-4 w-4" /></Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>
        );
      };
  const renderBreakdown = (id: string) => (
    <div className="sm:pt-6">
      <div className="flex min-h-10 items-center gap-3">
        <Checkbox id={id} checked={breakdown} aria-invalid={breakdownError && !breakdown} className={breakdownError && !breakdown ? 'border-destructive ring-1 ring-destructive' : undefined} onCheckedChange={(v) => { setBreakdown(v === true); if (v === true) setBreakdownError(false); }} />
        <Label htmlFor={id} className="text-xs">Breakdown Indicator{!isEditMode && !isDisplayMode && notifType.trim().toUpperCase() === 'R2' && <span className="text-destructive"> *</span>}</Label>
      </div>
      {breakdownError && !breakdown && <p role="alert" className="text-xs text-destructive">Breakdown Indicator is required.</p>}
    </div>
  );
  const workspaceFields = {
    ...(isEditMode ? { orderType: (<div className="space-y-1.5">
      <Label htmlFor="notification-order-type" className="text-xs">Order Number</Label>
      <div className="flex gap-2">
        <Input id="notification-order-type" value={orderTypeValue} readOnly disabled />
        <Button type="button" variant="outline" size="icon" aria-label="Display work order" title="Display work order" className="shrink-0 text-muted-foreground hover:text-primary" disabled={!orderTypeValue} onClick={() => navigate(`/work-orders/${encodeURIComponent(orderTypeValue)}/display`)}>
          <Eye className="h-4 w-4" />
        </Button>
      </div>
    </div>) } : {}),
    type: (<div className="space-y-1.5">
              <Label htmlFor="notification-type" className="text-xs">Notification Type *</Label>
              <div className="flex gap-2">
                <Input id="notification-type" placeholder="Enter notification type" value={notifType} onChange={e => setNotifType(e.target.value)} disabled={isEditMode} readOnly={isEditMode} />
                <Popover open={notifTypePickerOpen} onOpenChange={setNotifTypePickerOpen}>
                  <PopoverTrigger asChild>
                    <Button type="button" variant="outline" size="icon" aria-label="Select notification type" className="shrink-0 text-muted-foreground hover:text-primary" title="Select notification type" disabled={isEditMode || notifTypeOptionsLoading}>
                      <Search className="h-4 w-4" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] p-0">
                    <Command>
                      <CommandInput placeholder="Search code or text" />
                      <CommandList>
                        <CommandEmpty>No notification type found.</CommandEmpty>
                        <CommandGroup>
                          {notifTypeOptions.map(option => (
                            <CommandItem key={option.value} value={`${option.value} ${option.text}`} onSelect={() => handleNotifTypeSelect(option.value)}>
                              {option.text ? `${option.value} - ${option.text}` : option.value}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              {notifTypeText && <p className="text-xs text-muted-foreground">{notifTypeText}</p>}
              {notifTypeOptionsLoading && <p className="text-xs text-muted-foreground">Loading notification type values...</p>}
              {notifTypeOptionsError && (
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-destructive">{notifTypeOptionsError}</p>
                  <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadNotifTypeOptions}>Retry</Button>
                </div>
              )}
            </div>),
    equipment: (<div className="space-y-1.5">
              <Label htmlFor="notification-equipment" className="text-xs flex items-center gap-1">
                Equipment {scannedFrom && <QrCode className="h-3 w-3 text-success" />}
              </Label>
              <div className="flex gap-2">
                <Input id="notification-equipment" placeholder={fetchingTechnicalObject ? 'Fetching equipment data...' : 'Enter equipment number'} value={equipment} onChange={e => setEquipment(e.target.value)} onKeyDown={handleEquipmentKeyDown} disabled={fetchingTechnicalObject} className={scannedFrom ? 'border-success/50 bg-success/5' : ''} />
                <Popover open={equipmentPickerOpen} onOpenChange={setEquipmentPickerOpen}>
                  <PopoverTrigger asChild>
                    <Button type="button" variant="outline" size="icon" aria-label="Select equipment" className="shrink-0 text-muted-foreground hover:text-primary" title="Select equipment" disabled={fetchingTechnicalObject || equipmentOptionsLoading}>
                      <Search className="h-4 w-4" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] p-0">
                    <Command>
                      <CommandInput placeholder="Search code or text" />
                      <CommandList>
                        <CommandEmpty>No equipment found.</CommandEmpty>
                        <CommandGroup>
                          {equipmentOptions.map(option => (
                            <CommandItem key={option.value} value={`${option.value} ${option.text}`} onSelect={() => handleEquipmentSelect(option.value)}>
                              {option.text ? `${option.value} - ${option.text}` : option.value}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              {equipmentText && <p className="text-xs text-muted-foreground">{equipmentText}</p>}
              {equipmentOptionsLoading && <p className="text-xs text-muted-foreground">Loading equipment values...</p>}
              {equipmentOptionsError && (
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-destructive">{equipmentOptionsError}</p>
                  <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadEquipmentOptions}>Retry</Button>
                </div>
              )}
            </div>),
    functionalLocation: (<div className="space-y-1.5">
              <Label htmlFor="notification-functional-location" className="text-xs flex items-center gap-1">
                Functional Location {scannedFrom && <QrCode className="h-3 w-3 text-success" />}
              </Label>
              <div className="flex gap-2">
                <Input id="notification-functional-location" placeholder={fetchingTechnicalObject ? 'Fetching functional location data...' : 'Enter functional location'} value={funcLocation} onChange={e => setFuncLocation(e.target.value)} onKeyDown={handleFunctionalLocationKeyDown} disabled={fetchingTechnicalObject} className={scannedFrom ? 'border-success/50 bg-success/5' : ''} />
                <Popover open={funcLocationPickerOpen} onOpenChange={setFuncLocationPickerOpen}>
                  <PopoverTrigger asChild>
                    <Button type="button" variant="outline" size="icon" aria-label="Select functional location" className="shrink-0 text-muted-foreground hover:text-primary" title="Select functional location" disabled={fetchingTechnicalObject || funcLocationOptionsLoading}>
                      <Search className="h-4 w-4" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] p-0">
                    <Command>
                      <CommandInput placeholder="Search code or description" />
                      <CommandList>
                        <CommandEmpty>No functional location found.</CommandEmpty>
                        <CommandGroup>
                          {funcLocationOptions.map(option => (
                            <CommandItem key={option.value} value={`${option.value} ${option.text}`} onSelect={() => handleFuncLocationSelect(option.value)}>
                              {option.text ? `${option.value} - ${option.text}` : option.value}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              {funcLocationText && <p className="text-xs text-muted-foreground">{funcLocationText}</p>}
              {funcLocationOptionsLoading && <p className="text-xs text-muted-foreground">Loading functional location values...</p>}
              {funcLocationOptionsError && (
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-destructive">{funcLocationOptionsError}</p>
                  <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadFuncLocationOptions}>Retry</Button>
                </div>
              )}
            </div>),
    planningPlant: (<div className="space-y-1.5">
              <Label className="text-xs">Planning Plant</Label>
              <Select value={planningPlant} onValueChange={setPlanningPlant} disabled={planningPlantOptionsLoading}>
                <SelectTrigger className={scannedFrom ? 'border-success/50 bg-success/5' : ''}>
                  <SelectValue placeholder={planningPlantOptionsLoading ? 'Loading values...' : 'Select planning plant'} />
                </SelectTrigger>
                <SelectContent>
                  {displayedPlanningPlantOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.text ? `${option.value} - ${option.text}` : option.value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {planningPlantOptionsError && (
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-destructive">{planningPlantOptionsError}</p>
                  <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadPlanningPlantOptions}>
                    Retry
                  </Button>
                </div>
              )}
            </div>),
    maintenancePlant: (<div className="space-y-1.5">
              <Label className="text-xs">Maintenance Plant</Label>
              <Select value={maintPlant} onValueChange={setMaintPlant} disabled={maintenancePlantOptionsLoading}>
                <SelectTrigger className={scannedFrom ? 'border-success/50 bg-success/5' : ''}>
                  <SelectValue placeholder={maintenancePlantOptionsLoading ? 'Loading values...' : 'Select maintenance plant'} />
                </SelectTrigger>
                <SelectContent>
                  {displayedMaintenancePlantOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.text ? `${option.value} - ${option.text}` : option.value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {maintenancePlantOptionsError && (
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-destructive">{maintenancePlantOptionsError}</p>
                  <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadMaintenancePlantOptions}>
                    Retry
                  </Button>
                </div>
              )}
            </div>),
    workCentre: (<div className="space-y-1.5">
              <Label className="text-xs">Work Centre / Plant</Label>
              <div className="flex items-center gap-1.5">
                <Input aria-label="Work Centre" placeholder="Work Centre" className="w-24" value={workCentre} onChange={e => setWorkCentre(e.target.value)} />
                <span className="text-muted-foreground">/</span>
                <Select value={maintPlant} onValueChange={setMaintPlant} disabled={maintenancePlantOptionsLoading}>
                  <SelectTrigger aria-label="Work Centre Plant" className={`w-32 ${scannedFrom ? 'border-success/50 bg-success/5' : ''}`}>
                    <SelectValue placeholder={maintenancePlantOptionsLoading ? 'Loading...' : 'Plant'} />
                  </SelectTrigger>
                  <SelectContent>
                    {displayedMaintenancePlantOptions.map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.text ? `${option.value} - ${option.text}` : option.value}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {(() => { const t = displayedMaintenancePlantOptions.find(o => o.value === maintPlant)?.text; return t ? <span className="truncate text-xs text-muted-foreground">{t}</span> : null; })()}
              </div>
              {maintenancePlantOptionsError && (
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-destructive">{maintenancePlantOptionsError}</p>
                  <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadMaintenancePlantOptions}>Retry</Button>
                </div>
              )}
            </div>),
    plannerGroup: (<div className="space-y-1.5">
              <Label className="text-xs">Planner Group / Planning Plant</Label>
              <div className="flex items-center gap-1.5">
                <Input aria-label="Planner Group" placeholder="Planner Group" className="w-24" value={plannerGroup} onChange={e => setPlannerGroup(e.target.value)} />
                <span className="text-muted-foreground">/</span>
                <Select value={planningPlant} onValueChange={setPlanningPlant} disabled={planningPlantOptionsLoading}>
                  <SelectTrigger aria-label="Planning Plant" className={`w-32 ${scannedFrom ? 'border-success/50 bg-success/5' : ''}`}>
                    <SelectValue placeholder={planningPlantOptionsLoading ? 'Loading...' : 'Planning Plant'} />
                  </SelectTrigger>
                  <SelectContent>
                    {displayedPlanningPlantOptions.map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.text ? `${option.value} - ${option.text}` : option.value}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {(() => { const t = displayedPlanningPlantOptions.find(o => o.value === planningPlant)?.text; return t ? <span className="truncate text-xs text-muted-foreground">{t}</span> : null; })()}
              </div>
              {planningPlantOptionsError && (
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-destructive">{planningPlantOptionsError}</p>
                  <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadPlanningPlantOptions}>Retry</Button>
                </div>
              )}
            </div>),
    priority: (<div className="space-y-1.5">
              <Label htmlFor="notification-PRIOK" className="text-xs">Priority</Label>
              <Select value={priority || undefined} onValueChange={value => { setPriority(value); runPriorityTiming(value); }}>
                <SelectTrigger id="notification-PRIOK"><SelectValue placeholder="Select priority" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 - Very High</SelectItem>
                  <SelectItem value="2">2 - High</SelectItem>
                  <SelectItem value="3">3 - Medium</SelectItem>
                  <SelectItem value="4">4 - Low</SelectItem>
                  {priority && !['1', '2', '3', '4'].includes(priority) && <SelectItem value={priority}>{priority}</SelectItem>}
                </SelectContent>
              </Select>
              {!isDisplayMode && (priorityInfo.loading ? <p className="text-xs text-muted-foreground">Fetching required dates from SAP…</p> : priorityInfo.error ? <p className="text-xs text-destructive">{priorityInfo.error}</p> : null)}
            </div>),
    reportedBy: (() => {
      const current = reportedBy.trim();
      const reporterLabel = (o: SapF4Option) => [o.value, o.text, o.department].filter(Boolean).join(' - ');
      const selected = reporterOptions.find(o => o.value === current);
      const selectedText = selected ? [selected.text, selected.department].filter(Boolean).join(' - ') : '';
      return (<div className="space-y-1.5">
              <Label htmlFor="notification-reported-by" className="text-xs">Reported By</Label>
              <div className="flex gap-2">
                <Input id="notification-reported-by" placeholder="Enter reporter" value={reportedBy} onChange={e => setReportedBy(e.target.value)} readOnly={isDisplayMode} />
                {!isDisplayMode && (
                  <Popover open={reporterOpen} onOpenChange={setReporterOpen}>
                    <PopoverTrigger asChild>
                      <Button type="button" variant="outline" size="icon" aria-label="Select reporter" title="Select reporter" className="shrink-0 text-muted-foreground hover:text-primary" disabled={reporterOptionsLoading}>
                        <Search className="h-4 w-4" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] p-0">
                      <Command>
                        <CommandInput placeholder="Search user, name or department…" />
                        <CommandList>
                          <CommandEmpty>No reporter found.</CommandEmpty>
                          <CommandGroup>
                            {reporterOptions.map(o => (
                              <CommandItem key={o.value} value={reporterLabel(o)} onSelect={() => { setReportedBy(o.value); setReporterOpen(false); }}>
                                {reporterLabel(o)}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                )}
              </div>
              {selectedText && <p className="text-xs text-muted-foreground">{selectedText}</p>}
              {!isDisplayMode && reporterOptionsLoading && <p className="text-xs text-muted-foreground">Loading reporters…</p>}
              {!isDisplayMode && reporterOptionsError && (
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-destructive">{reporterOptionsError}</p>
                  <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadReporterOptions}>Retry</Button>
                </div>
              )}
            </div>);
    })(),
    notificationDate: (<div className="space-y-1.5">
              <Label htmlFor="notification-start-date" className="text-xs">Notification Date</Label>
              <SapDateInput id="notification-start-date" aria-label="Notification Date" value={notifDate} onChange={setNotifDate} disabled={isDisplayMode} />
            </div>),
    notificationTime: (<div className="space-y-1.5">
              <Label htmlFor="notification-start-time" className="text-xs">Notification Start Time</Label>
              <SapTimeInput id="notification-start-time" aria-label="Notification Start Time" value={notifTime} onChange={setNotifTime} disabled={isDisplayMode} />
            </div>),
    breakdown: renderBreakdown('breakdown'),
    notificationBreakdown: renderBreakdown('notification-breakdown'),
    requiredStart: (<div className="space-y-1.5">
              <Label className="text-xs">Required Start Date</Label>
              <SapDateInput aria-label="Required Start Date" value={reqStartDate} onChange={setReqStartDate} disabled={isDisplayMode} />
            </div>),
    requiredEnd: (<div className="space-y-1.5">
              <Label className="text-xs">Required End Date</Label>
              <SapDateInput aria-label="Required End Date" value={reqEndDate} onChange={setReqEndDate} disabled={isDisplayMode} />
            </div>),
    malfunctionStartDate: (<div className="space-y-1.5">
              <Label className="text-xs">Malfunction Start Date</Label>
              <SapDateInput aria-label="Malfunction Start Date" value={malfuncStartDate} onChange={setMalfuncStartDate} disabled={isDisplayMode} />
            </div>),
    malfunctionStartTime: (<div className="space-y-1.5">
              <Label className="text-xs">Malfunction Start Time</Label>
              <SapTimeInput aria-label="Malfunction Start Time" value={malfuncStartTime} onChange={setMalfuncStartTime} disabled={isDisplayMode} />
            </div>),
    description: (<div className="space-y-1.5">
              <Label htmlFor="notification-description" className="text-xs">Description *</Label>
              <Input id="notification-description" placeholder="Describe the issue" value={description} onChange={e => setDescription(e.target.value)} />
            </div>),
    attachment: (<div className="space-y-1.5">
              <Label className="text-xs">File Attachment</Label>
              <div className="flex items-center gap-2 p-3 border border-dashed rounded-lg text-muted-foreground">
                <Upload className="h-4 w-4" /><span className="text-xs">Drop files here or click to upload</span>
              </div>
            </div>),
  };
  const renderUnitSelect = (current: string, onChange: (value: string) => void, id?: string) => {
    const opts = !current || unitOptions.some(o => o.value === current) ? unitOptions : [{ value: current, text: '' }, ...unitOptions];
    return <Select value={current} disabled={isDisplayMode} onValueChange={onChange}>
      <SelectTrigger id={id} aria-label="Breakdown Duration Unit"><SelectValue placeholder="Select unit" /></SelectTrigger>
      <SelectContent>{opts.map(o => <SelectItem key={o.value} value={o.value}>{o.text ? `${o.value} - ${o.text}` : o.value}</SelectItem>)}</SelectContent>
    </Select>;
  };
  const unitStatus = !isDisplayMode && (unitOptionsLoading ? <p className="text-xs text-muted-foreground">Loading unit values…</p> : unitOptionsError ? <p className="text-xs text-destructive">{unitOptionsError}</p> : null);
  const dynamicWorkspaceFields = getDynamicHeaderFields(createConfig, { ...parseConfiguredCreatePayload(createConfig), ...apiFieldValues })
    .filter(field => isDisplayMode || normalizedSapKey(field.key) !== 'zuserid').map(field => ({
    key: field.key, label: field.label, node: <div className="space-y-1.5">
      <Label htmlFor={`notification-${field.key}`} className="text-xs">{displayFieldLabel(field.label)}{field.required ? ' *' : ''}</Label>
      {['maueh', 'downtimeunit'].includes(normalizedSapKey(field.key)) && unitOptions.length > 0 ? renderUnitSelect(String(apiFieldValues[field.key] ?? '').trim(), value => setApiFieldValues(previous => ({ ...previous, [field.key]: value })), `notification-${field.key}`) : normalizedSapKey(field.key) === 'effect' && effectOptions.length > 0 ? (() => {
        const current = String(apiFieldValues[field.key] ?? '').trim();
        const opts = !current || effectOptions.some(o => o.value === current) ? effectOptions : [{ value: current, text: '' }, ...effectOptions];
        return <Select value={current} disabled={isDisplayMode} onValueChange={value => setApiFieldValues(previous => ({ ...previous, [field.key]: value }))}>
          <SelectTrigger id={`notification-${field.key}`}><SelectValue placeholder="Select effect" /></SelectTrigger>
          <SelectContent>{opts.map(o => <SelectItem key={o.value} value={o.value}>{o.text ? `${o.value} - ${o.text}` : o.value}</SelectItem>)}</SelectContent>
        </Select>;
      })() : normalizedSapKey(field.key) === 'longtext' ? <Textarea id={`notification-${field.key}`} rows={3} required={field.required} value={String(apiFieldValues[field.key] ?? '')} onChange={event => setApiFieldValues(previous => ({ ...previous, [field.key]: event.target.value }))} placeholder={field.label} /> : (field.type === 'date' || field.type === 'time') ? (() => { const Picker = field.type === 'date' ? SapDateInput : SapTimeInput; return <Picker id={`notification-${field.key}`} required={field.required} disabled={isDisplayMode} value={formatConfiguredInputValue(field.key, apiFieldValues[field.key])} onChange={value => setApiFieldValues(previous => ({ ...previous, [field.key]: value }))} />; })() : ['revision', 'revnr'].includes(normalizedSapKey(field.key)) ? <div className="flex items-center gap-2"><Input id={`notification-${field.key}`} type={field.type} step={field.type === 'time' ? '1' : undefined} required={field.required} value={formatConfiguredInputValue(field.key, apiFieldValues[field.key])} onChange={event => setApiFieldValues(previous => ({ ...previous, [field.key]: event.target.value }))} placeholder={field.label} className="max-w-44" />{!isLocked && <SapF4PickerButton field="revnr" label="Revision" className="h-10 w-10" onSelect={value => setApiFieldValues(previous => ({ ...previous, [field.key]: value }))} />}</div> : <Input id={`notification-${field.key}`} type={field.type} step={field.type === 'time' ? '1' : undefined} required={field.required} value={formatConfiguredInputValue(field.key, apiFieldValues[field.key])} onChange={event => setApiFieldValues(previous => ({ ...previous, [field.key]: event.target.value }))} placeholder={field.label} />}
      {['maueh', 'downtimeunit'].includes(normalizedSapKey(field.key)) && unitStatus}
      {normalizedSapKey(field.key) === 'effect' && !isDisplayMode && (effectOptionsLoading ? <p className="text-xs text-muted-foreground">Loading effect values…</p> : effectOptionsError ? <p className="text-xs text-destructive">{effectOptionsError}</p> : null)}
      {normalizedSapKey(field.key) === 'downtime' && !isDisplayMode && (downtimeInfo.loading ? <p className="text-xs text-muted-foreground">Calculating from SAP…</p> : downtimeInfo.error ? <p className="text-xs text-destructive">{downtimeInfo.error}</p> : downtimeInfo.unit ? <p className="text-xs text-muted-foreground">Unit: {downtimeInfo.unit}</p> : null)}
    </div>
  }));
  useEffect(() => {
    const root = displayRegion.current;
    if (!isLocked || !root) return;
    const lock = () => root.querySelectorAll<HTMLElement>('input, textarea, select, button').forEach(el => {
      if (el.getAttribute('role') === 'tab') return;
      if (!(el as HTMLInputElement).disabled) (el as HTMLInputElement).disabled = true;
      el.setAttribute('aria-readonly', 'true');
    });
    lock();
    const observer = new MutationObserver(lock);
    observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] });
    return () => observer.disconnect();
  });
  return (
    <div className="notification-screen min-w-0 space-y-5">
      <div className="notification-topbar overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="notification-page-heading flex flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-foreground">{isDisplayMode ? 'Display Notification' : isEditMode ? 'Change Notification' : 'Create Notification'}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{isDisplayMode ? 'View maintenance notification (SAP PM)' : isEditMode ? 'Update maintenance notification (SAP PM)' : 'Create a new maintenance notification (SAP PM)'}</p>
          {isCompletedLocked && <p role="status" className="mt-1 text-sm font-medium text-warning">This notification is completed in SAP and can't be changed.</p>}
        </div>
        {!isLocked && <div className="flex items-center gap-2">
        <Button variant="outline" onClick={() => setShowQrDialog(true)} className="border-primary/50 text-primary">
          <ScanLine className="h-4 w-4 mr-1" /> Scan QR
        </Button>
        <Button onClick={handleSave} disabled={saving || taskActionPending || notificationActionPending} className="bg-primary text-primary-foreground">
          <Save className="h-4 w-4 mr-1" />
          Save
        </Button>
        <Button variant="outline" onClick={returnToPrevious}><X className="h-4 w-4 mr-1" /> Cancel</Button>
        </div>}
        {isLocked && <Button variant="outline" onClick={returnToPrevious}><X className="h-4 w-4 mr-1" /> Close</Button>}
      </div>

      <NotificationHeader {...headerValues} companyCode={fetchedCompanyCode ?? headerValues.companyCode} type={notifType} description={description} maintPlant={maintPlant} />
      </div>
      {scannedFrom && (
        <Card className="glass-card border-l-4 border-l-success">
          <CardContent className="p-3 flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-success shrink-0" />
            <p className="text-xs text-success font-medium">
              Equipment details auto-filled from QR code: <span className="font-bold">{equipment}</span> | {funcLocation} | Plant {planningPlant}
            </p>
          </CardContent>
        </Card>
      )}

      {formError && <p role="alert" className="border-l-2 border-destructive bg-destructive/5 px-4 py-3 text-sm text-destructive">{formError}</p>}
      {!isEditMode && creationResult && <NotificationCreateResult result={creationResult} />}
      <div ref={displayRegion} className="min-w-0">
      <NotificationWorkspace fields={workspaceFields} dynamicFields={dynamicWorkspaceFields} activeTab={activeTab} onTabChange={setActiveTab}
        revisionEditable={!isLocked} revisionValue={screenRevision} onRevisionChange={setScreenRevision}
        requiredTimes={priorityTimes}
        showDatesTab={isEditMode}
        completionDates={isEditMode ? {
          completionDate: sapCleanDate(liveSapValue(headerRow, 'QMDAB')), completionTime: sapCleanTime(liveSapValue(headerRow, 'QMZAB')),
          referenceDate: sapCleanDate(liveSapValue(headerRow, 'BEZDT', 'REFDATE')), referenceTime: sapCleanTime(liveSapValue(headerRow, 'BEZUR', 'REFTIME')),
          inspectionBy: inspectionEdits.by !== undefined ? inspectionEdits.by : liveSapValue(headerRow, 'INSPK', 'TECH_INSPECTION_BY', 'ERNAM_TI'),
          inspectionOn: inspectionEdits.on !== undefined ? inspectionEdits.on : sapCleanDate(liveSapValue(headerRow, 'DATAN', 'TECH_INSPECTION_ON', 'DATE_TI')),
        } : undefined}
        inspectionEditable={isEditMode && !isLocked}
        onInspectionChange={(patch) => setInspectionEdits(prev => ({ ...prev, id: prev.id || editNotifNumber || '', ...patch }))}
        durationUnitControl={unitOptions.length > 0 ? <>{renderUnitSelect(screenUnit, setScreenUnit)}</> : undefined}
        items={(<section className="min-w-0">
        <div className="mb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-sm font-bold leading-6">Items – Object &amp; Damage Parts</CardTitle>
            <Button variant="success" size="sm" onClick={addItem}><Plus className="h-3 w-3 mr-1" /> Add Item</Button>
          </div>
          {f4Error.OBJECT_PART && <div className="flex items-center gap-2 text-xs text-destructive"><span>{f4Error.OBJECT_PART}</span><Button type="button" size="sm" variant="outline" className="h-7" onClick={() => void loadF4Lookup('OBJECT_PART', notifType, true)}>Retry</Button></div>}
          {f4Error.DAMAGE && <div className="flex items-center gap-2 text-xs text-destructive"><span>{f4Error.DAMAGE}</span><Button type="button" size="sm" variant="outline" className="h-7" onClick={() => void loadF4Lookup('DAMAGE', notifType, true)}>Retry</Button></div>}
        </div>
        <div className="notification-table-scroll">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Item</TableHead>
                <TableHead className="min-w-[20rem]">Object Part Grp</TableHead>
                <TableHead className="min-w-[20rem]">Object Part Code</TableHead>
                <TableHead className="min-w-[20rem]">Damage Grp</TableHead>
                <TableHead className="min-w-[20rem]">Damage Code</TableHead>
                <TableHead className="min-w-48">Item Text</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">No items added.</TableCell></TableRow>
              ) : notificationItemOrder(items, 'QLFDPOS').map(({ row: item, originalIndex: idx }, displayIndex) => (
                <TableRow key={idx}>
                  <TableCell><Input aria-label={`Item Sort Number ${displayIndex + 1}`} className="h-8 w-20 font-mono text-xs" value={String(displayIndex + 1)} readOnly /></TableCell>
                  <TableCell>{renderItemSelector('OBJECT_PART', item, idx, 'group')}</TableCell>
                  <TableCell>{renderItemSelector('OBJECT_PART', item, idx, 'code')}</TableCell>
                  <TableCell>{renderItemSelector('DAMAGE', item, idx, 'group')}</TableCell>
                  <TableCell>{renderItemSelector('DAMAGE', item, idx, 'code')}</TableCell>
                  <TableCell><Input className="h-8 min-w-48 text-sm" placeholder="Description" value={item.FETXT} onChange={e => updateItem(idx, 'FETXT', e.target.value)} /></TableCell>
                  <TableCell><Button title={`Remove item ${displayIndex + 1}`} aria-label={`Remove item ${displayIndex + 1}`} variant="ghost" size="icon" className="notification-remove h-9 w-9" onClick={() => setItems(current => current.filter((_, i) => i !== idx))}><Trash2 className="h-4 w-4" /></Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>)} causes={renderArraySection('CAUSE')} tasks={renderArraySection('TASK')} activities={renderArraySection('ACTIVITY')} />
      </div>

      {/* QR Scan Dialog */}
      <Dialog open={showQrDialog} onOpenChange={setShowQrDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ScanLine className="h-5 w-5 text-primary" /> Scan Equipment QR Code
            </DialogTitle>
            <DialogDescription>
              Point your camera at the equipment QR code, or paste its content below.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {showQrDialog && <QrCameraScanner onResult={t => handleQrScan(t)} />}
            <div className="space-y-1.5">
              <Label className="text-xs">QR Code Data</Label>
              <Textarea
                placeholder='Paste QR content here, e.g. {"eq":"EQ-PMP-001","fl":"FL-PROD-L1-001","plant":"1000"}'
                value={qrInput}
                onChange={e => setQrInput(e.target.value)}
                rows={3}
              />
            </div>
            <div className="flex gap-2">
              <Button variant="success" className="flex-1 bg-primary text-primary-foreground" onClick={() => handleQrScan()} disabled={!qrInput.trim()}>
                <CheckCircle className="h-4 w-4 mr-1" /> Apply
              </Button>
              <Button variant="outline" onClick={() => { setShowQrDialog(false); setQrInput(''); }}>
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CreateNotification;

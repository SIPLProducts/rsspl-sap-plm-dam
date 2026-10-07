import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate, useSearchParams, useLocation, useParams } from 'react-router-dom';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Save, X, Plus, Trash2, Upload, ScanLine, QrCode, CheckCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { findActiveConfig, callSapViaProxy, fetchSapConfigs, loadSapConfigs, type SapApiConfig, type SapFieldMapping } from '@/lib/sapConfig';
import { buildChangeNotificationPayload, callChangeNotification, extractSapRows, preserveConfiguredBlankNotificationFields, stripSapLeadingZeros } from '@/lib/sapNotificationChange';
import { buildCreateNotificationPayload, callCreateNotification, extractCreatedNotificationNumber, CREATE_NOTIFICATION_SAMPLE_PAYLOAD } from '@/lib/sapNotificationCreate';
import { getNotificationConfig, cleanDate as sapCleanDate, cleanTime as sapCleanTime } from '@/lib/sapNotifications';
import { fetchFunctionalLocationF4Options, type SapF4Option } from '@/lib/sapFunctionalLocationF4';
import { fetchNotificationTechnicalObject } from '@/lib/sapNotificationTechnicalObjectFetch';
import { fetchNotificationCauseF4, notificationF4Targets, updateNotificationF4Row, type NotificationCauseF4Result } from '@/lib/sapNotificationCauseF4';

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
const DATE_HEADER_KEYS = new Set(['QMDAT', 'STRMN', 'LTRMN', 'AUSVN', 'ENDMLFNDATE']);
const TIME_HEADER_KEYS = new Set(['MZEIT', 'DESSTTIME', 'DESENDTM', 'STRMLFNTIME', 'ENDMLFNTIME', 'AUZTV']);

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

const configuredLabel = (fields: SapFieldMapping[] | undefined, path: string, fallback: string) =>
  (() => {
    const configured = fields?.find(field => String(field.sapParameter || '').toLowerCase() === path.toLowerCase())?.uiFieldName;
    return configured && !configured.includes('[]') ? configured : fallback;
  })();

const REQUEST_FIELD_LABELS: Record<string, string> = {
  DOWNTIME: 'Breakdown Duration', DESSTTIME: 'Required Start Time', DESENDTM: 'Required End Time',
  ENDMLFNDATE: 'End of Malfunction Date', STRMLFNTIME: 'Start of Malfunction Time', ENDMLFNTIME: 'End of Malfunction Time',
  CAUSETEXT: 'Cause Text', CAUSE_CODEGRP: 'Cause Code Group', CAUSE_CODE: 'Cause Code', ITEM_SORT_NO: 'Item Sort Number',
  TASK_SORT_NO: 'Task Sort Number', TASK_TEXT: 'Task Text', TASK_CODEGRP: 'Task Code Group', TASK_CODE: 'Task Code',
  ACTTEXT: 'Activity Text', ACT_CODEGRP: 'Activity Code Group', ACT_CODE: 'Activity Code',
};

const findCreateNotificationConfigFromCache = (): SapApiConfig | undefined => {
  const configs = loadSapConfigs();
  return configs.find(cfg => cfg.status === 'Active' && cfg.method.toUpperCase() === 'POST' && cfg.name.toLowerCase().trim() === 'create notification')
    || configs.find(cfg => cfg.status === 'Active' && cfg.method.toUpperCase() === 'POST' && /create\s+notification/i.test(cfg.name))
    || configs.find(cfg => cfg.status === 'Active' && cfg.method.toUpperCase() === 'POST' && /\/dam\/notification\/notification/i.test(cfg.endpointPath));
};

const findChangeNotificationConfigFromCache = (): SapApiConfig | undefined => {
  const configs = loadSapConfigs();
  return configs.find(cfg => cfg.status === 'Active' && cfg.method.toUpperCase() === 'PUT' && /^(change|update) notification$/i.test(cfg.name.trim()))
    || configs.find(cfg => cfg.status === 'Active' && cfg.method.toUpperCase() === 'PUT' && /\/dam\/notification\/notification/i.test(cfg.endpointPath));
};

const getConfiguredRows = (config: SapApiConfig | undefined, section: typeof CREATE_ARRAY_KEYS[number]): DynamicRow[] => {
  const rows = parseConfiguredCreatePayload(config)[section];
  if (!Array.isArray(rows)) return [];
  return rows.map(row => Object.fromEntries(Object.entries(row && typeof row === 'object' ? row : {}).map(([key, value]) => [key, typeof value === 'number' ? value : String(value ?? '')])));
};

const getConfiguredArrayColumns = (
  config: SapApiConfig | undefined,
  payload: Record<string, unknown>,
  section: typeof CREATE_ARRAY_KEYS[number],
) => {
  const rows = Array.isArray(payload[section]) ? payload[section] : getConfiguredRows(config, section);
  const first = rows[0] && typeof rows[0] === 'object' ? rows[0] as Record<string, unknown> : {};
  return Object.keys(first).map(key => ({
    key,
    label: configuredLabel(config?.fields, `${section}[].${key}`, REQUEST_FIELD_LABELS[key.toUpperCase()] || key),
  }));
};

const blankConfiguredRow = (payload: Record<string, unknown>, section: typeof CREATE_ARRAY_KEYS[number]): DynamicRow => {
  const rows = Array.isArray(payload[section]) ? payload[section] : [];
  const first = rows[0] && typeof rows[0] === 'object' ? rows[0] as Record<string, unknown> : {};
  return Object.fromEntries(Object.keys(first).map(key => [key, '']));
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
  additionalNotes: string;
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
  const [searchParams] = useSearchParams();
  const { notificationNumber } = useParams();
  const location = useLocation();
  const editNotifNumber = notificationNumber || searchParams.get('edit');
  const isEditMode = !!editNotifNumber;

  const [items, setItems] = useState<SapNotificationItem[]>([]);
  const [breakdown, setBreakdown] = useState(false);
  const [showQrDialog, setShowQrDialog] = useState(false);
  const [qrInput, setQrInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [fetchingTechnicalObject, setFetchingTechnicalObject] = useState(false);
  const [loadingLiveNotification, setLoadingLiveNotification] = useState(isEditMode);
  const [planningPlantOptions, setPlanningPlantOptions] = useState<SapF4Option[]>([]);
  const [planningPlantOptionsLoading, setPlanningPlantOptionsLoading] = useState(true);
  const [planningPlantOptionsError, setPlanningPlantOptionsError] = useState('');
  const [maintenancePlantOptions, setMaintenancePlantOptions] = useState<SapF4Option[]>([]);
  const [maintenancePlantOptionsLoading, setMaintenancePlantOptionsLoading] = useState(true);
  const [maintenancePlantOptionsError, setMaintenancePlantOptionsError] = useState('');
  const initialFormConfig = isEditMode ? findChangeNotificationConfigFromCache() : findCreateNotificationConfigFromCache();
  const [createConfig, setCreateConfig] = useState<SapApiConfig | undefined>(() => initialFormConfig);
  const [apiFieldValues, setApiFieldValues] = useState<Record<string, unknown>>({});
  const [causes, setCauses] = useState<DynamicRow[]>([]);
  const [tasks, setTasks] = useState<DynamicRow[]>([]);
  const [activities, setActivities] = useState<DynamicRow[]>([]);
  type F4Section = 'CAUSE' | 'TASK' | 'DAMAGE';
  const [f4Lookup, setF4Lookup] = useState<Record<F4Section, NotificationCauseF4Result | null>>({ CAUSE: null, TASK: null, DAMAGE: null });
  const [f4Loading, setF4Loading] = useState<Record<F4Section, boolean>>({ CAUSE: false, TASK: false, DAMAGE: false });
  const [f4Error, setF4Error] = useState<Record<F4Section, string>>({ CAUSE: '', TASK: '', DAMAGE: '' });
  const f4Cache = useRef<Record<F4Section, Map<string, NotificationCauseF4Result>>>({ CAUSE: new Map(), TASK: new Map(), DAMAGE: new Map() });
  const f4RequestId = useRef<Record<F4Section, number>>({ CAUSE: 0, TASK: 0, DAMAGE: 0 });

  // SAP fields
  const [notifType, setNotifType] = useState('');
  const [description, setDescription] = useState('');
  const [funcLocation, setFuncLocation] = useState('');
  const [equipment, setEquipment] = useState('');
  const [plannerGroup, setPlannerGroup] = useState('');
  const [planningPlant, setPlanningPlant] = useState('');
  const [workCentre, setWorkCentre] = useState('');
  const [maintPlant, setMaintPlant] = useState('');
  const [reportedBy, setReportedBy] = useState('');
  const [priority, setPriority] = useState('');
  const [notifDate, setNotifDate] = useState('');
  const [notifTime, setNotifTime] = useState('');
  const [reqStartDate, setReqStartDate] = useState('');
  const [reqEndDate, setReqEndDate] = useState('');
  const [malfuncStartDate, setMalfuncStartDate] = useState('');
  const [malfuncStartTime, setMalfuncStartTime] = useState('');

  const [additionalNotes, setAdditionalNotes] = useState('');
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
      setFor(setF4Error, error instanceof Error ? error.message : `Unable to load ${section === 'DAMAGE' ? 'Damage' : section === 'TASK' ? 'Task' : 'Cause'} values from SAP`);
    } finally {
      if (requestId === f4RequestId.current[section]) setFor(setF4Loading, false);
    }
  }, []);

  useEffect(() => {
    f4RequestId.current.CAUSE += 1;
    f4RequestId.current.TASK += 1;
    f4RequestId.current.DAMAGE += 1;
    setF4Lookup({ CAUSE: null, TASK: null, DAMAGE: null });
    setF4Error({ CAUSE: '', TASK: '', DAMAGE: '' });
    setF4Loading({ CAUSE: false, TASK: false, DAMAGE: false });
    if (!notifType.trim()) return;
    const timer = window.setTimeout(() => {
      void loadF4Lookup('CAUSE', notifType);
      void loadF4Lookup('TASK', notifType);
      void loadF4Lookup('DAMAGE', notifType);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [notifType, loadF4Lookup]);

  const f4Targets = (section: F4Section) => f4Lookup[section]?.targetFields || notificationF4Targets(section);

  const updateF4Selection = (section: F4Section, rowIndex: number, selection: 'group' | 'code', value: string) => {
    const lookup = f4Lookup[section] || { groups: [], targetFields: f4Targets(section), message: '' };
    if (section === 'DAMAGE') {
      setItems(current => current.map((row, index) => index === rowIndex ? updateNotificationF4Row(row, lookup, selection, value) : row));
      return;
    }
    const setRows = section === 'CAUSE' ? setCauses : setTasks;
    setRows(current => current.map((row, index) => index === rowIndex ? updateNotificationF4Row(row, lookup, selection, value) : row));
  };
  const updateF4Group = (section: F4Section, rowIndex: number, value: string) => updateF4Selection(section, rowIndex, 'group', value);
  const updateF4Code = (section: F4Section, rowIndex: number, value: string) => updateF4Selection(section, rowIndex, 'code', value);

  const renderDamageSelector = (row: SapNotificationItem, rowIndex: number, selection: 'group' | 'code') => {
    const targets = f4Targets('DAMAGE');
    const groupValue = String(row[matchingRowKey(row, targets.groupField)] ?? '');
    const currentValue = String(row[matchingRowKey(row, selection === 'group' ? targets.groupField : targets.codeField)] ?? '');
    const groups = f4Lookup.DAMAGE?.groups || [];
    const options = selection === 'group'
      ? groups.map(group => ({ value: group.value, text: group.text }))
      : (groups.find(group => group.value === groupValue)?.codes || []).map(code => ({ value: code.code, text: code.text }));
    return (
      <Select value={currentValue} onValueChange={value => updateF4Selection('DAMAGE', rowIndex, selection, value)} disabled={f4Loading.DAMAGE || (selection === 'group' ? !notifType.trim() : !groupValue)}>
        <SelectTrigger aria-label={`Damage ${selection} ${rowIndex + 1}`} className="h-8 min-w-48 text-sm">
          <SelectValue placeholder={f4Loading.DAMAGE ? 'Loading…' : selection === 'code' && !groupValue ? 'Select group first' : options.length ? `Select ${selection}` : `No ${selection === 'group' ? 'groups' : 'codes'} available`} />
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

  useEffect(() => {
    loadPlanningPlantOptions();
    loadMaintenancePlantOptions();
  }, [loadPlanningPlantOptions, loadMaintenancePlantOptions]);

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
      breakdown, additionalNotes, items,
    };
  }, [notifType, description, funcLocation, equipment, plannerGroup, planningPlant, workCentre, maintPlant, reportedBy, priority, notifDate, notifTime, reqStartDate, reqEndDate, malfuncStartDate, malfuncStartTime, breakdown, additionalNotes, items]);

  const getSnapshot = (): NotificationFormSnapshot => snapshotRef.current || {
    notifType, description, funcLocation, equipment, plannerGroup, planningPlant, workCentre, maintPlant,
    reportedBy, priority, notifDate, notifTime, reqStartDate, reqEndDate, malfuncStartDate, malfuncStartTime,
    breakdown, additionalNotes, items,
  };

  const applySapRowToForm = (sap: Record<string, unknown>, allRows: Record<string, unknown>[] = []) => {
    liveNotificationRef.current = sap;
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
    setMalfuncStartDate(sapCleanDate(String(sap.AUSVN || '')));
    setMalfuncStartTime(sapCleanTime(String(sap.AUZTV || '')));
    setBreakdown(['X', '1', 'TRUE'].includes(String(sap.MSAUS || '').trim().toUpperCase()));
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
      const match = Object.keys(sap).find(candidate => candidate.toLowerCase() === key.toLowerCase());
      return match && Array.isArray(sap[match]) ? sap[match] as DynamicRow[] : [];
    };
    const liveCauses = liveArray('CAUSE');
    const liveTasks = liveArray('TASK');
    const liveActivities = liveArray('ACTIVITY');
    if (liveCauses.length) setCauses(liveCauses);
    if (liveTasks.length) setTasks(liveTasks);
    if (liveActivities.length) setActivities(liveActivities);
    // SAP returns one row per notification item — keep every item row.
    const nestedItems = liveArray('ITEMS');
    const itemRows = (nestedItems.length ? nestedItems : (allRows.length ? allRows : [sap]))
      .filter((r) => r.QLFDPOS || r.FETXT || r.OTGRP || r.OTEIL || r.FEGRP || r.FECOD)
      .map(r => ({
        ...r,
        QLFDPOS: String(stripSapLeadingZeros(r.QLFDPOS) || ''),
        FETXT: String(r.FETXT || ''),
        OTGRP: String(r.OTGRP || ''),
        OTEIL: String(r.OTEIL || ''),
        FEGRP: String(r.FEGRP || ''),
        FECOD: String(r.FECOD || ''),
        ITEM_CODE_TEXT: String(r[matchingRowKey(r, 'ITEM_CODE_TEXT')] ?? ''),
        DAMAGE_CODE_TEXT: String(r[matchingRowKey(r, 'DAMAGE_CODE_TEXT')] ?? ''),
      }));
    setItems(itemRows);
  };

  // Pre-fill from route state, then replace it with the live SAP row when editing.
  useEffect(() => {
    if (!isEditMode || !editNotifNumber) return;
    let cancelled = false;
    setLoadingLiveNotification(true);
    (async () => {
      await fetchSapConfigs();
      if (cancelled) return;
      const changeConfig = findChangeNotificationConfigFromCache();
      if (changeConfig) {
        setCreateConfig(changeConfig);
      }
      const live = await findSapNotificationRow(editNotifNumber);
      if (cancelled) return;
      if (live.row) applySapRowToForm(live.row, live.rows || []);
      else toast.error('Notification was not found in SAP.', { description: live.reason || 'Open a notification from the live SAP list before changing it.' });
      setLoadingLiveNotification(false);
    })();
    return () => { cancelled = true; };
  }, [isEditMode, editNotifNumber]);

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

  const findSapNotificationRow = async (notificationNo: string) => {
    const getConfig = await getNotificationConfig();
    if (!getConfig) return { row: null as Record<string, unknown> | null, rows: [] as Record<string, unknown>[], reason: 'No active GET Notifications API is configured.' };
    const result = await callSapViaProxy({ ...getConfig, method: 'GET' });
    if (result.status < 200 || result.status >= 300) {
      return { row: null as Record<string, unknown> | null, rows: [] as Record<string, unknown>[], reason: `GET Notifications returned ${result.status}.` };
    }
    let parsed: unknown;
    try { parsed = JSON.parse(result.body); } catch { return { row: null as Record<string, unknown> | null, rows: [], reason: 'GET Notifications response could not be parsed.' }; }
    const canonicalize = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(canonicalize);
      if (!value || typeof value !== 'object') return value;
      return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, child]) => [key.toUpperCase(), canonicalize(child)]));
    };
    const rows = extractSapRows(parsed).map(item => {
      const nestedKey = Object.keys(item).find(key => key.toLowerCase() === 'notification');
      const nested = nestedKey && item[nestedKey] && typeof item[nestedKey] === 'object' ? item[nestedKey] as Record<string, unknown> : {};
      const notificationNumberKey = Object.keys(item).find(key => key.toLowerCase() === 'notificationnumber');
      const normalized = canonicalize({ ...item, ...nested }) as Record<string, unknown>;
      if (!normalized.QMNUM && notificationNumberKey) normalized.QMNUM = item[notificationNumberKey];
      delete normalized.NOTIFICATION;
      return normalized;
    }).filter((item) => stripSapLeadingZeros(item.QMNUM) === stripSapLeadingZeros(notificationNo));
    return { row: rows[0] || null, rows, reason: rows.length ? '' : `Notification ${notificationNo} is not available in SAP GET response.` };
  };

  const verifySapNotificationUpdate = async (notificationNo: string, expectedChange: Record<string, unknown>) => {
    const getConfig = await getNotificationConfig();
    if (!getConfig) return { verified: false, reason: 'No active GET Notifications API is configured for verification.' };

    const verifyResult = await callSapViaProxy({ ...getConfig, method: 'GET' });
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
    const finalPayload = buildCreateNotificationPayload(config, {
      ...apiFieldValues,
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
      QMNAM: snapshot.reportedBy,
      PRIOK: snapshot.priority,
      QMDAT: snapshot.notifDate,
      MZEIT: snapshot.notifTime,
      STRMN: snapshot.reqStartDate,
      LTRMN: snapshot.reqEndDate,
      AUSVN: snapshot.malfuncStartDate,
      AUZTV: snapshot.malfuncStartTime,
      ...(payloadItems.length ? { ITEMS: payloadItems } : {}),
      ...(causes.length ? { CAUSE: causes } : {}),
      ...(tasks.length ? { TASK: tasks } : {}),
      ...(activities.length ? { ACTIVITY: activities } : {}),
    });
    console.log('📋 Create Notification final payload:', JSON.stringify(finalPayload, null, 2));
    return finalPayload;
  };


  const callCreateNotificationWithRetry = async (config: SapApiConfig, payload: unknown) => {
    let lastResult: Awaited<ReturnType<typeof callCreateNotification>> | null = null;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const result = await callCreateNotification(config, payload);
      lastResult = result;
      const retryable = result.status === 0 || result.status === 408 || result.status === 429 || result.status >= 500;
      if ((result.status >= 200 && result.status < 300) || !retryable || attempt === 3) return result;
    }
    return lastResult!;
  };

  const firstNonEmpty = (...values: unknown[]) => {
    const value = values.find((item) => String(item ?? '').trim() !== '');
    return value == null ? '' : String(value);
  };

  const buildChangePayload = (config: SapApiConfig, liveRow: Record<string, unknown>, notificationNo: string) => {
    const sapQmnum = firstNonEmpty(liveRow.QMNUM, notificationNo);
    const workingTemplate = loadWorkingChangeTemplate();
    const configuredTemplate = parseConfiguredCreatePayload(config);
    const templateChange = workingTemplate?.CHANGE && typeof workingTemplate.CHANGE === 'object'
      ? { ...configuredTemplate, ...workingTemplate.CHANGE as Record<string, unknown> }
      : configuredTemplate;
    const payloadItems = items.map((item) => ({
      ...item,
      QLFDPOS: firstNonEmpty(item.QLFDPOS, liveRow.QLFDPOS),
      FETXT: String(item.FETXT ?? liveRow.FETXT ?? ''),
      OTGRP: firstNonEmpty(item.OTGRP, liveRow.OTGRP),
      OTEIL: firstNonEmpty(item.OTEIL, liveRow.OTEIL),
      FEGRP: item.FEGRP,
      FECOD: item.FECOD,
      ITEM_CODE_TEXT: item.ITEM_CODE_TEXT,
      DAMAGE_CODE_TEXT: item.DAMAGE_CODE_TEXT,
    }));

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

    return buildChangeNotificationPayload(config, {
      CHANGE: {
        ...templateChange,
        ...screenEdits,
        ...apiFieldValues,
        ...(payloadItems.length ? { ITEMS: payloadItems } : {}),
        ...(causes.length ? { CAUSE: causes } : {}),
        ...(tasks.length ? { TASK: tasks } : {}),
        ...(activities.length ? { ACTIVITY: activities } : {}),
      },
    });
  };

  const handleSave = async () => {
    const snapshot = getSnapshot();
    if (loadingLiveNotification) {
      toast.error('Live SAP data is still loading. Please wait and save again.');
      return;
    }

    if (!snapshot.notifType || !snapshot.description) {
      toast.error('Notification Type and Description are required.');
      return;
    }

    setSaving(true);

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

        if ((config.method || '').toUpperCase() !== 'POST' || (finalPayload as Record<string, unknown>).CHANGE || (finalPayload as Record<string, unknown>).QMNUM) {
          toast.error('Create Notification is configured like a Change API. Use POST without CHANGE/QMNUM for new notifications.');
          setSaving(false);
          return;
        }

        // Pre-fetch CSRF token (SAP requires this for write operations)
        try {
          const csrfConfig = { ...config, method: 'GET' };
          const csrfResult = await callSapViaProxy(csrfConfig);
          const csrfToken = csrfResult.headers?.['x-csrf-token'] || csrfResult.headers?.['X-CSRF-Token'] || '';
          const csrfCookie = extractSapCookieHeader(csrfResult.headers as Record<string, unknown>);
          console.log('🔑 CSRF Token (create):', csrfToken ? 'Yes' : 'No', 'Cookie:', csrfCookie ? 'Yes' : 'No');
          if (csrfToken) (config as any)._csrfToken = csrfToken;
          if (csrfCookie) (config as any)._csrfCookie = csrfCookie;
        } catch (e) {
          console.warn('⚠️ Could not fetch CSRF token for create:', e);
        }
      }

      console.log('📤 SAP Payload:', JSON.stringify(finalPayload, null, 2));
      console.log('📤 Using config:', config.name, config.id, 'endpoint:', config.endpointPath);
      const result = isEditMode
        ? await callChangeNotification(config, finalPayload)
        : await callCreateNotificationWithRetry(config, finalPayload);
      console.log('📥 SAP Proxy Response:', { status: result.status, body: result.body, headers: result.headers });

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

          toast.success(msgText || `Notification #${editNotifNumber} updated successfully in SAP!`, { duration: 8000 });
          navigate(`/notifications${editNotifNumber ? `?new=${editNotifNumber}` : ''}`, {
            state: {
              creationMessage: msgText || `Notification #${editNotifNumber} updated successfully in SAP`,
            },
          });
        } else {
          const createBusiness = ('business' in result ? result.business : undefined) as { message?: string; failed?: boolean } | undefined;
          const responseData = Array.isArray(parsed) ? parsed[0] : parsed;
          const msgText: string = responseData?.MESSAGE || responseData?.MSGTXT || '';
          const status: string = String(responseData?.STATUS || '').toUpperCase();

          // SAP returned an explicit failure
          if (createBusiness?.failed || status === 'FALSE' || /updated successfully/i.test(msgText)) {
            toast.error(createBusiness?.message || msgText || 'SAP rejected the notification creation.');
            return;
          }

          // Extract notification number from MSGTXT (e.g. "Notification 10000447 created successfully")
          let notifNum = String(responseData?.NOTIFICATION_NUMBER || '') || extractCreatedNotificationNumber(result.body);
          const match = msgText.match(/Notification\s+(\d+)/i);
          if (!notifNum && match && /created successfully/i.test(msgText)) notifNum = match[1];

          // Fallback: SAP often returns 200 with EMPTY body on success.
          // Recover the new notification number by calling the GET list and picking the highest QMNUM.
          if (!notifNum) {
            try {
              const getCfg = findActiveConfig('notification', 'GET');
              if (getCfg) {
                console.log('🔄 Empty/no number in response — fetching GET list to recover notification number');
                const listResult = await callSapViaProxy(getCfg);
                if (listResult.status >= 200 && listResult.status < 300 && listResult.body) {
                  const list = JSON.parse(listResult.body);
                  const arr: any[] = Array.isArray(list) ? list : (list?.d?.results || list?.data || []);
                  const nums = arr
                    .map(x => String(x?.QMNUM || x?.NotificationNumber || ''))
                    .filter(n => /^\d+$/.test(n));
                  if (nums.length) {
                    nums.sort((a, b) => Number(b) - Number(a));
                    notifNum = nums[0].replace(/^0+/, '') || nums[0];
                    console.log('✅ Recovered notification number from list:', notifNum);
                  }
                }
              }
            } catch (e) {
              console.warn('⚠️ Could not recover notification number from GET:', e);
            }
          }

          const successMessage = msgText || (notifNum ? `Notification ${notifNum} created successfully` : `Notification created successfully`);

          toast.success(
            notifNum
              ? `Notification #${notifNum} created successfully!`
              : successMessage,
            { duration: 8000 }
          );

          // Pass new notification details and SAP success message so the list can show both immediately
          navigate(`/notifications${notifNum ? `?new=${notifNum}` : ''}`, {
            state: {
              creationMessage: successMessage,
              newNotification: notifNum ? {
                NotificationNumber: notifNum,
                NotificationType: snapshot.notifType,
                Description: snapshot.description,
                Priority: snapshot.priority as '1' | '2' | '3' | '4',
                 Status: String(responseData?.NOTIFICATION_STATUS || 'OSNO') as 'OSNO',
                FunctionalLocation: snapshot.funcLocation,
                Equipment: snapshot.equipment,
                Plant: snapshot.maintPlant,
                WorkCenter: snapshot.workCentre,
                PlannerGroup: snapshot.plannerGroup,
                ReportedBy: snapshot.reportedBy,
                ReportedDate: snapshot.notifDate,
                RequiredStartDate: snapshot.reqStartDate,
                RequiredEndDate: snapshot.reqEndDate,
                BreakdownIndicator: snapshot.breakdown,
                Notes: snapshot.additionalNotes,
                Items: [],
              } : undefined,
            },
          });
        }
      } else {
        toast.error(`SAP API error ${result.status}: ${result.body}`);
      }
    } catch (err: any) {
      toast.error(`Failed to ${isEditMode ? 'update' : 'create'} notification: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleQrScan = () => {
    try {
      const data = JSON.parse(qrInput);
      if (data.eq) setEquipment(data.eq);
      if (data.fl) setFuncLocation(data.fl);
      if (data.plant) { setPlanningPlant(data.plant); setMaintPlant(data.plant); }
      setScannedFrom(true);
      setShowQrDialog(false);
      setQrInput('');
      toast.success('Equipment data loaded from QR code');
    } catch {
      toast.error('Invalid QR code data. Please scan a valid equipment QR code.');
    }
  };

  const handleTechnicalObjectFetch = async (lookup: 'equipment' | 'functionalLocation') => {
    if (lookup === 'equipment' && !equipment.trim()) {
      toast.error('Equipment is required to fetch technical object data');
      return;
    }
    if (lookup === 'functionalLocation' && !funcLocation.trim()) {
      toast.error('Functional Location is required to fetch technical object data');
      return;
    }
    setFetchingTechnicalObject(true);
    try {
      const { values, message } = await fetchNotificationTechnicalObject(
        { EQUNR: equipment, TPLNR: funcLocation },
        lookup,
      );
      if (Object.prototype.hasOwnProperty.call(values, 'EQUNR')) setEquipment(values.EQUNR ?? '');
      if (Object.prototype.hasOwnProperty.call(values, 'TPLNR')) setFuncLocation(values.TPLNR ?? '');
      if (Object.prototype.hasOwnProperty.call(values, 'IWERK')) setPlanningPlant(values.IWERK ?? '');
      if (Object.prototype.hasOwnProperty.call(values, 'SWERK')) setMaintPlant(values.SWERK ?? '');
      if (Object.prototype.hasOwnProperty.call(values, 'INGRP')) setPlannerGroup(values.INGRP ?? '');
      if (Object.prototype.hasOwnProperty.call(values, 'GEWRK')) setWorkCentre(values.GEWRK ?? '');
      toast.success(message || 'Technical object data loaded from SAP');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to fetch technical object data from SAP');
    } finally {
      setFetchingTechnicalObject(false);
    }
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

  return (
    <div className="space-y-6">
      <PageHeader title={isEditMode ? `Edit Notification #${editNotifNumber}` : 'Create Notification'} description={isEditMode ? 'Update maintenance notification (SAP PM)' : 'Create a new maintenance notification (SAP PM)'}>
        <Button variant="outline" onClick={() => setShowQrDialog(true)} className="border-primary/50 text-primary">
          <ScanLine className="h-4 w-4 mr-1" /> Scan QR
        </Button>
        <Button onClick={handleSave} disabled={saving} className="gradient-primary border-0 text-white">
          {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
          {saving ? 'Saving...' : 'Save'}
        </Button>
        <Button variant="outline" onClick={() => navigate('/notifications')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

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

      {/* Notification Details */}
      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Notification Details</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Notification Type (QMART) *</Label>
              <Input placeholder="Enter notification type" value={notifType} onChange={e => setNotifType(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs flex items-center gap-1">
                Equipment (EQUNR) {scannedFrom && <QrCode className="h-3 w-3 text-success" />}
              </Label>
              <Input placeholder={fetchingTechnicalObject ? 'Fetching equipment data...' : 'Enter equipment number'} value={equipment} onChange={e => setEquipment(e.target.value)} onKeyDown={handleEquipmentKeyDown} disabled={fetchingTechnicalObject} className={scannedFrom ? 'border-success/50 bg-success/5' : ''} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs flex items-center gap-1">
                Functional Location (TPLNR) {scannedFrom && <QrCode className="h-3 w-3 text-success" />}
              </Label>
              <Input placeholder={fetchingTechnicalObject ? 'Fetching functional location data...' : 'Enter functional location'} value={funcLocation} onChange={e => setFuncLocation(e.target.value)} onKeyDown={handleFunctionalLocationKeyDown} disabled={fetchingTechnicalObject} className={scannedFrom ? 'border-success/50 bg-success/5' : ''} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Planning Plant (IWERK)</Label>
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
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Maintenance Plant (SWERK)</Label>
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
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Work Centre (GEWRK)</Label>
              <Input placeholder="Enter work centre" value={workCentre} onChange={e => setWorkCentre(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Planner Group (INGRP)</Label>
              <Input placeholder="Enter planner group" value={plannerGroup} onChange={e => setPlannerGroup(e.target.value)} />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Priority (PRIOK)</Label>
              <Input placeholder="Enter priority" value={priority} onChange={e => setPriority(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Reported By (QMNAM)</Label>
              <Input placeholder="Enter reporter name" value={reportedBy} onChange={e => setReportedBy(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Notification Date (QMDAT)</Label>
              <Input type="date" value={notifDate} onChange={e => setNotifDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Notification Time (MZEIT)</Label>
              <Input type="time" step="1" value={notifTime} onChange={e => setNotifTime(e.target.value)} />
            </div>
            <div className="flex items-center gap-2 pt-6">
              <Checkbox id="breakdown" checked={breakdown} onCheckedChange={(v) => setBreakdown(!!v)} />
              <Label htmlFor="breakdown" className="text-xs">Breakdown Indicator (MSAUS)</Label>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Required Start Date (STRMN)</Label>
              <Input type="date" value={reqStartDate} onChange={e => setReqStartDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Required End Date (LTRMN)</Label>
              <Input type="date" value={reqEndDate} onChange={e => setReqEndDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Malfunction Start Date (AUSVN)</Label>
              <Input type="date" value={malfuncStartDate} onChange={e => setMalfuncStartDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Malfunction Start Time (AUZTV)</Label>
              <Input type="time" step="1" value={malfuncStartTime} onChange={e => setMalfuncStartTime(e.target.value)} />
            </div>
            {getDynamicHeaderFields(createConfig, { ...parseConfiguredCreatePayload(createConfig), ...apiFieldValues }).map(field => (
              <div key={field.key} className="space-y-1.5">
                <Label htmlFor={`notification-${field.key}`} className="text-xs">{field.label}{field.required ? ' *' : ''}</Label>
                <Input
                  id={`notification-${field.key}`}
                  type={field.type}
                  step={field.type === 'time' ? '1' : undefined}
                  required={field.required}
                  value={formatConfiguredInputValue(field.key, apiFieldValues[field.key])}
                  onChange={event => setApiFieldValues(previous => ({ ...previous, [field.key]: event.target.value }))}
                  placeholder={field.label}
                />
              </div>
            ))}
            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
              <Label className="text-xs">Description (QMTXT) *</Label>
              <Textarea placeholder="Describe the issue" rows={3} value={description} onChange={e => setDescription(e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
              <Label className="text-xs">Additional Notes</Label>
              <Textarea placeholder="Additional notes" rows={2} value={additionalNotes} onChange={e => setAdditionalNotes(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">File Attachment</Label>
              <div className="flex items-center gap-2 p-3 border border-dashed rounded-lg text-muted-foreground">
                <Upload className="h-4 w-4" /><span className="text-xs">Drop files here or click to upload</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {(['CAUSE', 'TASK', 'ACTIVITY'] as const).map(section => {
        const rows = section === 'CAUSE' ? causes : section === 'TASK' ? tasks : activities;
        const setRows = section === 'CAUSE' ? setCauses : section === 'TASK' ? setTasks : setActivities;
        const configuredTemplate = parseConfiguredCreatePayload(createConfig);
        const columns = getConfiguredArrayColumns(createConfig, configuredTemplate, section);
        return (
          <Card key={section} className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{section === 'CAUSE' ? 'Causes' : section === 'TASK' ? 'Tasks' : 'Activities'}</CardTitle>
                <Button size="sm" variant="outline" onClick={() => setRows(current => [...current, blankConfiguredRow(configuredTemplate, section)])}>
                  <Plus className="h-3 w-3 mr-1" /> Add {section === 'ACTIVITY' ? 'Activity' : section.charAt(0) + section.slice(1).toLowerCase()}
                </Button>
              </div>
              {section !== 'ACTIVITY' && f4Error[section] && (
                <div className="flex items-center gap-2 text-xs text-destructive">
                  <span>{f4Error[section]}</span>
                  <Button type="button" size="sm" variant="outline" className="h-7" onClick={() => void loadF4Lookup(section, notifType, true)}>Retry</Button>
                </div>
              )}
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <Table>
                <TableHeader><TableRow>{columns.map(column => <TableHead key={column.key}>{column.label}</TableHead>)}<TableHead className="w-12" /></TableRow></TableHeader>
                <TableBody>
                  {rows.length === 0 ? (
                    <TableRow><TableCell colSpan={columns.length + 1} className="text-center text-sm text-muted-foreground py-8">No rows added.</TableCell></TableRow>
                  ) : rows.map((row, rowIndex) => (
                    <TableRow key={rowIndex}>
                      {columns.map(column => (
                        <TableCell key={column.key}>
                          {section !== 'ACTIVITY' && normalizedSapKey(column.key) === normalizedSapKey(f4Targets(section).groupField) ? (() => {
                            const currentValue = String(row[column.key] ?? '');
                            const options = f4Lookup[section]?.groups || [];
                            return (
                              <Select value={currentValue} onValueChange={value => updateF4Group(section, rowIndex, value)} disabled={!notifType || f4Loading[section]}>
                                <SelectTrigger className="h-8 min-w-48 text-sm"><SelectValue placeholder={f4Loading[section] ? 'Loading…' : 'Select group'} /></SelectTrigger>
                                <SelectContent>
                                  {currentValue && !options.some(option => option.value === currentValue) && <SelectItem value={currentValue}>{currentValue}</SelectItem>}
                                  {options.map(option => <SelectItem key={option.value} value={option.value}>{option.text ? `${option.value} — ${option.text}` : option.value}</SelectItem>)}
                                </SelectContent>
                              </Select>
                            );
                          })() : section !== 'ACTIVITY' && normalizedSapKey(column.key) === normalizedSapKey(f4Targets(section).codeField) ? (() => {
                            const groupKey = matchingRowKey(row, f4Targets(section).groupField);
                            const groupValue = String(row[groupKey] ?? '');
                            const options = f4Lookup[section]?.groups.find(group => group.value === groupValue)?.codes || [];
                            const currentValue = String(row[column.key] ?? '');
                            return (
                              <Select value={currentValue} onValueChange={value => updateF4Code(section, rowIndex, value)} disabled={!groupValue || f4Loading[section]}>
                                <SelectTrigger className="h-8 min-w-48 text-sm"><SelectValue placeholder={groupValue ? 'Select code' : 'Select group first'} /></SelectTrigger>
                                <SelectContent>
                                  {currentValue && !options.some(option => option.code === currentValue) && <SelectItem value={currentValue}>{currentValue}</SelectItem>}
                                  {options.map(option => <SelectItem key={option.code} value={option.code}>{option.text ? `${option.code} — ${option.text}` : option.code}</SelectItem>)}
                                </SelectContent>
                              </Select>
                            );
                          })() : (
                            <Input className="h-8 min-w-32 text-sm" value={String(row[column.key] ?? '')} onChange={event => setRows(current => current.map((item, index) => index === rowIndex ? { ...item, [column.key]: event.target.value } : item))} />
                          )}
                        </TableCell>
                      ))}
                      <TableCell><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setRows(current => current.filter((_, index) => index !== rowIndex))}><Trash2 className="h-3 w-3 text-destructive" /></Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        );
      })}

      {/* Items - Object Parts & Damage */}
      <Card className="glass-card">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Items – Object Parts & Damage Codes</CardTitle>
            <Button size="sm" variant="outline" onClick={addItem}><Plus className="h-3 w-3 mr-1" /> Add Item</Button>
          </div>
          {f4Error.DAMAGE && <div className="flex items-center gap-2 text-xs text-destructive"><span>{f4Error.DAMAGE}</span><Button type="button" size="sm" variant="outline" className="h-7" onClick={() => void loadF4Lookup('DAMAGE', notifType, true)}>Retry</Button></div>}
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Item (QLFDPOS)</TableHead>
                <TableHead className="min-w-48">Item Text (FETXT)</TableHead>
                <TableHead className="w-24">Object Part Grp (OTGRP)</TableHead>
                <TableHead className="w-24">Object Part Code (OTEIL)</TableHead>
                <TableHead className="w-24">Damage Grp (FEGRP)</TableHead>
                <TableHead className="w-24">Damage Code (FECOD)</TableHead>
                <TableHead>Damage Code Text</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-8">No items added.</TableCell></TableRow>
              ) : items.map((item, idx) => (
                <TableRow key={idx}>
                  <TableCell><Input className="h-8 w-20 font-mono text-xs" value={item.QLFDPOS} onChange={e => updateItem(idx, 'QLFDPOS', e.target.value)} /></TableCell>
                  <TableCell><Input className="h-8 min-w-48 text-sm" placeholder="Description" value={item.FETXT} onChange={e => updateItem(idx, 'FETXT', e.target.value)} /></TableCell>
                  <TableCell><Input className="h-8 min-w-32 text-sm" placeholder="Enter code group" value={item.OTGRP} onChange={e => updateItem(idx, 'OTGRP', e.target.value)} /></TableCell>
                  <TableCell><Input className="h-8 min-w-32 text-sm" placeholder="Enter code" value={item.OTEIL} onChange={e => updateItem(idx, 'OTEIL', e.target.value)} /></TableCell>
                  <TableCell>{renderDamageSelector(item, idx, 'group')}</TableCell>
                  <TableCell>{renderDamageSelector(item, idx, 'code')}</TableCell>
                  <TableCell><Input aria-label={`Damage code text ${idx + 1}`} className="h-8 min-w-48 text-sm" value={String(item[matchingRowKey(item, f4Targets('DAMAGE').codeTextField)] ?? '')} onChange={e => updateItem(idx, matchingRowKey(item, f4Targets('DAMAGE').codeTextField), e.target.value)} /></TableCell>
                  <TableCell><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setItems(current => current.filter((_, i) => i !== idx))}><Trash2 className="h-3 w-3 text-destructive" /></Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* QR Scan Dialog */}
      <Dialog open={showQrDialog} onOpenChange={setShowQrDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ScanLine className="h-5 w-5 text-primary" /> Scan Equipment QR Code
            </DialogTitle>
            <DialogDescription>
              Paste the QR code content below to auto-fill equipment details.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-center py-6 border-2 border-dashed rounded-lg bg-muted/30">
              <div className="text-center space-y-2">
                <QrCode className="h-16 w-16 text-muted-foreground/40 mx-auto" />
                <p className="text-xs text-muted-foreground">
                  Use your device's camera or a QR scanner app to scan the equipment QR code, then paste the result below.
                </p>
              </div>
            </div>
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
              <Button className="flex-1 gradient-primary border-0 text-white" onClick={handleQrScan} disabled={!qrInput.trim()}>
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

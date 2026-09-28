import { useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Save, X, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { mockWorkOrders } from '@/data/mockData';
import { buildRequestBody, fetchSapConfigs, findActiveConfig, type SapApiConfig } from '@/lib/sapConfig';
import { buildCreateWorkOrderPayload, callCreateWorkOrder, extractCreatedWorkOrderNumber, formatCreateWorkOrderSuccessMessage, getConfiguredWorkOrderFields, getSapCreateWorkOrderBusinessResult, loadCreateWorkOrderTemplate, normalizeCreateWorkOrderPayload, saveCreateWorkOrderTemplate, type WorkOrderConfiguredField } from '@/lib/sapWorkOrderCreate';
import { CHANGE_WORK_ORDER_SAMPLE_PAYLOAD, callChangeWorkOrder, formatChangeWorkOrderSuccessMessage, getSapWorkOrderBusinessResult, normalizeChangeWorkOrderPayload } from '@/lib/sapWorkOrderChange';
import type { WorkOrder, Operation, Component, Priority, OrderStatus } from '@/types/sap';

type WorkOrderForm = Omit<WorkOrder, 'Operations' | 'Components'> & { MaintenanceActivityType: string };

const emptyWorkOrderForm: WorkOrderForm = {
  OrderNumber: '%00000000001',
  NotificationNumber: '10000438',
  OrderType: 'YBA1',
  Description: 'TEST MAINTENANCE ORDER VIA API',
  Priority: '1',
  Status: 'CRTD',
  PlanningPlant: '1710',
  PlannerGroup: '910',
  WorkCenter: 'RES-0100',
  FunctionalLocation: 'PLAN',
  Equipment: '10000039',
  StartDate: '',
  EndDate: '',
  CreatedDate: new Date().toISOString().slice(0, 10),
  MaintenanceActivityType: 'YB1',
};

const createDefaultOperation = (): Operation => ({
  OperationNumber: '10',
  OperationText: 'INSPECTION OPERATION',
  ActivityType: '11',
  WorkHours: 1,
  NumberOfPersons: 1,
  Unit: 'H',
});

const createDefaultComponent = (): Component => ({
  ItemNumber: '0010',
  ComponentNumber: 'SP001',
  Description: 'TEST COMPONENT',
  Quantity: 1,
  Unit: 'EA',
  ProductType: '',
  StorageLocation: '171A',
});

const cloneOperations = (operations: Operation[] = []) => operations.map(op => ({ ...op }));
const cloneComponents = (components: Component[] = []) => components.map(comp => ({ ...comp }));
const CHANGE_WORK_ORDER_TEMPLATE_KEY = 'sap_change_work_order_working_payload';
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

const loadWorkingChangeWorkOrderTemplate = () => {
  try {
    const raw = localStorage.getItem(CHANGE_WORK_ORDER_TEMPLATE_KEY);
    return raw ? normalizeChangeWorkOrderPayload(JSON.parse(raw)) : normalizeChangeWorkOrderPayload(CHANGE_WORK_ORDER_SAMPLE_PAYLOAD);
  } catch {
    return normalizeChangeWorkOrderPayload(CHANGE_WORK_ORDER_SAMPLE_PAYLOAD);
  }
};

const createFormFromCreatePayload = (payload: Record<string, unknown>): WorkOrderForm => ({
  OrderNumber: String(payload.AUFNR || ''),
  NotificationNumber: String(payload.QMNUM || ''),
  OrderType: String(payload.AUART || ''),
  Description: String(payload.KTEXT || ''),
  Priority: (String(payload.PRIOK || '1') || '1') as Priority,
  Status: 'CRTD',
  PlanningPlant: String(payload.IWERK || payload.VAWRK || ''),
  PlannerGroup: String(payload.INGPR || ''),
  WorkCenter: String(payload.VAPLZ || ''),
  FunctionalLocation: String(payload.TPLNR || ''),
  Equipment: String(payload.EQUNR || ''),
  StartDate: String(payload.GSTRP || '').replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3'),
  EndDate: String(payload.GLTRP || '').replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3'),
  CreatedDate: new Date().toISOString().slice(0, 10),
  MaintenanceActivityType: String(payload.ILART || 'YB1'),
});

const createOperationsFromPayload = (payload: Record<string, unknown>): Operation[] => {
  const rows = Array.isArray(payload.OPERATIONS) ? payload.OPERATIONS as Record<string, unknown>[] : [];
  return rows.length ? rows.map(op => ({
    OperationNumber: String(op.ACTIVITY || '10'),
    OperationText: String(op.LTXA1 || ''),
    ActivityType: String(op.LARNT || ''),
    WorkHours: Number(op.WORKHOURS || 1),
    NumberOfPersons: Number(op.ANZZL || 1),
    Unit: String(op.ARBEH || 'H'),
  })) : [createDefaultOperation()];
};

const createComponentsFromPayload = (payload: Record<string, unknown>): Component[] => {
  const rows = Array.isArray(payload.COMPONENTS) ? payload.COMPONENTS as Record<string, unknown>[] : [];
  return rows.length ? rows.map(comp => ({
    ItemNumber: String(comp.ITEMNO || '0010'),
    ComponentNumber: String(comp.MATNR || ''),
    Description: String(comp.MATXT || ''),
    Quantity: Number(comp.MENGE || 1),
    Unit: String(comp.EINHEIT || 'EA'),
    ProductType: String(comp.PRODUCTTYPE || ''),
    StorageLocation: String(comp.LGORT || ''),
  })) : [createDefaultComponent()];
};

const isCreateWorkOrderConfig = (cfg: SapApiConfig) => {
  const searchable = `${cfg.name || ''} ${cfg.endpointPath || ''}`.toLowerCase().trim();
  const isCreate = /create|add/.test(searchable);
  const isWorkOrder = /work\s*order|workorder|order/.test(searchable);
  const isChange = /change|update|modify|edit/.test(searchable);
  return cfg.status === 'Active' && cfg.method === 'POST' && isCreate && isWorkOrder && !isChange;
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
  const passedWorkOrder = (location.state as { workOrder?: WorkOrder } | null)?.workOrder;
  const decodedOrderNumber = useMemo(() => decodeURIComponent(orderNumber || ''), [orderNumber]);
  const savedWorkOrder = useMemo(
    () => passedWorkOrder || loadSavedWorkOrders().find(wo => wo.OrderNumber === decodedOrderNumber) || mockWorkOrders.find(wo => wo.OrderNumber === decodedOrderNumber),
    [passedWorkOrder, decodedOrderNumber]
  );
  const createTemplate = useMemo(() => loadCreateWorkOrderTemplate() as Record<string, unknown>, []);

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
  } : createFormFromCreatePayload(createTemplate));
  const [operations, setOperations] = useState<Operation[]>(() => {
    const initial = cloneOperations(savedWorkOrder?.Operations);
    return initial.length ? initial : createOperationsFromPayload(createTemplate);
  });
  const [components, setComponents] = useState<Component[]>(() => {
    const initial = cloneComponents(savedWorkOrder?.Components);
    return initial.length ? initial : createComponentsFromPayload(createTemplate);
  });
  const [saving, setSaving] = useState(false);
  const [createConfig, setCreateConfig] = useState<SapApiConfig>();
  const [configuredPayload, setConfiguredPayload] = useState<Record<string, unknown>>(createTemplate);
  const createConfigRef = useRef<SapApiConfig>();
  const formRef = useRef(form);
  const operationsRef = useRef(operations);
  const componentsRef = useRef(components);

  useEffect(() => {
    if (isEditMode) return;
    let active = true;
    fetchSapConfigs().then(configs => {
      if (!active) return;
      const config = findCreateWorkOrderConfig(configs);
      if (!config) return;
      createConfigRef.current = config;
      setCreateConfig(config);
      const template = buildRequestBody(config);
      const rootKey = (config.bodyRootKey || '').trim();
      const root = template && typeof template === 'object' && !Array.isArray(template)
        ? template as Record<string, unknown>
        : {};
      const payload = rootKey && root[rootKey] && typeof root[rootKey] === 'object' && !Array.isArray(root[rootKey])
        ? root[rootKey] as Record<string, unknown>
        : root;
      const nextForm = createFormFromCreatePayload(payload);
      const nextOperations = createOperationsFromPayload(payload);
      const nextComponents = createComponentsFromPayload(payload);
      formRef.current = nextForm;
      operationsRef.current = nextOperations;
      componentsRef.current = nextComponents;
      setForm(nextForm);
      setOperations(nextOperations);
      setComponents(nextComponents);
      setConfiguredPayload(payload);
    }).catch(error => console.error('Failed to load Create Work Order configuration:', error));
    return () => { active = false; };
  }, [isEditMode]);

  const updateForm = <K extends keyof WorkOrderForm>(key: K, value: WorkOrderForm[K]) => {
    setForm(prev => {
      const next = { ...prev, [key]: value };
      formRef.current = next;
      return next;
    });
  };

  const updateOperation = (idx: number, field: keyof Operation, value: string | number) => {
    setOperations(prev => {
      const next = prev.map((op, i) => i === idx ? { ...op, [field]: value } : op);
      operationsRef.current = next;
      return next;
    });
  };

  const updateConfiguredValue = (section: WorkOrderConfiguredField['section'], key: string, value: string | number, rowIndex = 0) => {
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

  const updateComponent = (idx: number, field: keyof Component, value: string | number) => {
    setComponents(prev => {
      const next = prev.map((comp, i) => i === idx ? { ...comp, [field]: value } : comp);
      componentsRef.current = next;
      return next;
    });
  };

  const addOperation = () => {
    const num = String((operationsRef.current.length + 1) * 10).padStart(4, '0');
    const next = [...operationsRef.current, { OperationNumber: num, OperationText: '', ActivityType: '', WorkHours: 1, NumberOfPersons: 1, Unit: 'H' }];
    operationsRef.current = next;
    setOperations(next);
    setConfiguredPayload(previous => {
      const payload = JSON.parse(JSON.stringify(previous)) as Record<string, unknown>;
      const rows = Array.isArray(payload.OPERATIONS) ? payload.OPERATIONS as Record<string, unknown>[] : [];
      payload.OPERATIONS = [...rows, { ...(rows[0] || {}), ACTIVITY: num, LTXA1: '', LARNT: '', WORKHOURS: 1, ANZZL: 1, ARBEH: 'H' }];
      return payload;
    });
  };

  const addComponent = () => {
    const num = String((componentsRef.current.length + 1) * 10).padStart(4, '0');
    const next = [...componentsRef.current, { ItemNumber: num, ComponentNumber: '', Description: '', Quantity: 1, Unit: 'EA', ProductType: '', StorageLocation: '' }];
    componentsRef.current = next;
    setComponents(next);
    setConfiguredPayload(previous => {
      const payload = JSON.parse(JSON.stringify(previous)) as Record<string, unknown>;
      const rows = Array.isArray(payload.COMPONENTS) ? payload.COMPONENTS as Record<string, unknown>[] : [];
      payload.COMPONENTS = [...rows, { ...(rows[0] || {}), ITEMNO: num, MATNR: '', MATXT: '', MENGE: 1, EINHEIT: 'EA', PRODUCTTYPE: '', LGORT: '' }];
      return payload;
    });
  };

  const handleSave = async () => {
    if (saving) return;
    const latestForm = formRef.current;
    const latestOperations = operationsRef.current;
    const latestComponents = componentsRef.current;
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
        Operations: latestOperations,
        Components: latestComponents,
      });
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
          toast.error(business.message || `SAP Error (${result.status})`);
        }
      } catch (err) {
        console.error('Create Work Order failed:', err);
        toast.error(err instanceof Error ? err.message : 'Failed to create work order');
      } finally {
        setSaving(false);
      }
      return;
    }

    const postConfig =
      findActiveConfig('Change Workorder', 'PUT') ||
      findActiveConfig('Change Work Order', 'PUT') ||
      findActiveConfig('Update Workorder', 'PUT') ||
      findActiveConfig('Update Work Order', 'PUT') ||
      findActiveConfig('workorder', 'PUT') ||
      findActiveConfig('work order', 'PUT') ||
      findActiveConfig('Change Work Order', 'POST') ||
      findActiveConfig('Change WorkOrder', 'POST') ||
      findActiveConfig('Change Workorder', 'POST') ||
      findActiveConfig('Update Work Order', 'POST') ||
      findActiveConfig('workorder', 'POST') ||
      findActiveConfig('work order', 'POST');

    if (!postConfig) {
      toast.error('No active "Change Work Order" API configured. Open API Settings and add an Active POST config named Change Work Order.');
      return;
    }

    const templateChange = ((loadWorkingChangeWorkOrderTemplate()?.CHANGE || {}) as Record<string, unknown>);
    const firstOperation = latestOperations[0];
    const firstComponent = latestComponents[0];
    const payload = normalizeChangeWorkOrderPayload({
      CHANGE: {
        ...templateChange,
        NUMBER: String(latestForm.OrderNumber || decodedOrderNumber).padStart(11, '0'),
        TEXT: latestForm.Description,
        PLNGRP: latestForm.PlannerGroup,
        MWRK_CENT: latestForm.WorkCenter,
        PLANT: latestForm.PlanningPlant,
        EQUIPMET: latestForm.Equipment,
        WEK_CENTR: firstOperation?.ActivityType || form.WorkCenter,
        OPRTTEXT: firstOperation?.OperationText || '',
        REQ_QUAN: String(firstComponent?.Quantity ?? firstOperation?.NumberOfPersons ?? '1'),
        STR_LOC: firstComponent?.StorageLocation || '',
      },
    });

    setSaving(true);
    try {
      const result = await callChangeWorkOrder(postConfig as any, payload);
      const business = getSapWorkOrderBusinessResult(result.body);
      if (result.status >= 200 && result.status < 300 && !business.failed) {
        localStorage.setItem(CHANGE_WORK_ORDER_TEMPLATE_KEY, JSON.stringify(payload));
        saveUpdatedWorkOrder({ ...latestForm, Operations: latestOperations, Components: latestComponents });
        toast.success(formatChangeWorkOrderSuccessMessage(result.body, payload));
        navigate('/work-orders');
      } else {
        toast.error(business.message || `SAP Error (${result.status})`);
      }
    } catch (err) {
      console.error('Change Work Order failed:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to update work order');
    } finally {
      setSaving(false);
    }
  };

  const configuredFields = useMemo(
    () => createConfig ? getConfiguredWorkOrderFields(createConfig, configuredPayload) : [],
    [createConfig, configuredPayload],
  );
  const fieldsBySection = (section: WorkOrderConfiguredField['section']) => configuredFields.filter(field => field.section === section);
  const configuredRows = (section: 'operations' | 'components') => {
    const key = section === 'operations' ? 'OPERATIONS' : 'COMPONENTS';
    return Array.isArray(configuredPayload[key]) ? configuredPayload[key] as Record<string, unknown>[] : [];
  };
  const fieldInputType = (field: WorkOrderConfiguredField) => {
    if (/date/i.test(field.dataType) || ['GSTRP', 'GLTRP', 'BDTER'].includes(field.key)) return 'date';
    if (/int|decimal|number|float/i.test(field.dataType)) return 'number';
    return 'text';
  };
  const displayFieldValue = (field: WorkOrderConfiguredField, value: unknown) => {
    const raw = String(value ?? '');
    return fieldInputType(field) === 'date' ? raw.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3') : raw;
  };
  const normalizedFieldValue = (field: WorkOrderConfiguredField, value: string) => {
    if (fieldInputType(field) === 'date') return value.replace(/-/g, '');
    if (/int|decimal|number|float/i.test(field.dataType)) return value === '' ? '' : Number(value);
    return value;
  };

  return (
    <div className="space-y-6">
      <PageHeader title={isEditMode ? 'Change Work Order' : 'Create Work Order'} description={isEditMode ? 'Update saved work order data' : 'Create a new maintenance work order'}>
        <Button onClick={handleSave} disabled={saving} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> {saving ? 'Saving...' : 'Save'}</Button>
        <Button variant="outline" onClick={() => navigate('/work-orders')} disabled={saving}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Order Details</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Order Number</Label>
              <Input placeholder="Auto-generated" value={form.OrderNumber} onChange={e => updateForm('OrderNumber', e.target.value)} disabled={isEditMode} className={isEditMode ? 'bg-muted' : undefined} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Notification</Label>
              <Input placeholder="Notification Number" value={form.NotificationNumber} onChange={e => updateForm('NotificationNumber', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Order Type</Label>
              <Select value={form.OrderType} onValueChange={value => updateForm('OrderType', value)}><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                  <SelectItem value="YBA1">YBA1 - Maintenance Order</SelectItem>
                  <SelectItem value="PM01">PM01 - Corrective</SelectItem>
                  <SelectItem value="PM02">PM02 - Preventive</SelectItem>
                  <SelectItem value="PM03">PM03 - Inspection</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Planning Plant</Label>
              <Select value={form.PlanningPlant} onValueChange={value => updateForm('PlanningPlant', value)}><SelectTrigger><SelectValue placeholder="Select plant" /></SelectTrigger>
                  <SelectContent>
                  <SelectItem value="1710">1710 - Maintenance Plant</SelectItem>
                  <SelectItem value="1710">1710 - Main Plant</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Priority</Label>
              <Select value={form.Priority} onValueChange={value => updateForm('Priority', value as Priority)}><SelectTrigger><SelectValue placeholder="Select priority" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 - Very High</SelectItem>
                  <SelectItem value="2">2 - High</SelectItem>
                  <SelectItem value="3">3 - Medium</SelectItem>
                  <SelectItem value="4">4 - Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Planner Group</Label>
              <Select value={form.PlannerGroup} onValueChange={value => updateForm('PlannerGroup', value)}><SelectTrigger><SelectValue placeholder="Select group" /></SelectTrigger>
                  <SelectContent>
                  <SelectItem value="910">910 - Maintenance</SelectItem>
                  <SelectItem value="PG1">PG1 - Mechanical</SelectItem>
                  <SelectItem value="PG2">PG2 - HVAC</SelectItem>
                  <SelectItem value="PG3">PG3 - Electrical</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {isEditMode && (
              <div className="space-y-1.5">
                <Label className="text-xs">Status</Label>
                <Select value={form.Status} onValueChange={value => updateForm('Status', value as OrderStatus)}><SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CRTD">Created</SelectItem>
                    <SelectItem value="REL">Released</SelectItem>
                    <SelectItem value="PCNF">Partially Confirmed</SelectItem>
                    <SelectItem value="CNF">Confirmed</SelectItem>
                    <SelectItem value="TECO">Tech. Complete</SelectItem>
                    <SelectItem value="CLSD">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-xs">Work Center</Label>
              <Input placeholder="Work Center" value={form.WorkCenter} onChange={e => updateForm('WorkCenter', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Functional Location</Label>
              <Input placeholder="Functional Location" value={form.FunctionalLocation} onChange={e => updateForm('FunctionalLocation', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Equipment</Label>
              <Input placeholder="Equipment Number" value={form.Equipment} onChange={e => updateForm('Equipment', e.target.value)} />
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
        </CardContent>
      </Card>

      <Tabs defaultValue="operations">
        <TabsList>
          <TabsTrigger value="operations">Operations</TabsTrigger>
          <TabsTrigger value="components">Components</TabsTrigger>
        </TabsList>

        <TabsContent value="operations">
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Operations</CardTitle>
                <Button size="sm" variant="outline" onClick={addOperation}><Plus className="h-3 w-3 mr-1" /> Add</Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Op. No</TableHead>
                    <TableHead>Operation Text</TableHead>
                    <TableHead className="w-24">Activity</TableHead>
                    <TableHead className="w-20">Hours</TableHead>
                    <TableHead className="w-20">Persons</TableHead>
                    <TableHead className="w-16">Unit</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {operations.map((op, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-mono text-xs">{op.OperationNumber}</TableCell>
                      <TableCell><Input value={op.OperationText} onChange={e => updateOperation(idx, 'OperationText', e.target.value)} placeholder="Operation text" className="h-8 text-sm" /></TableCell>
                      <TableCell><Input value={op.ActivityType} onChange={e => updateOperation(idx, 'ActivityType', e.target.value)} placeholder="Activity" className="h-8 text-sm" /></TableCell>
                      <TableCell><Input type="number" value={op.WorkHours} onChange={e => updateOperation(idx, 'WorkHours', Number(e.target.value))} placeholder="0" className="h-8 text-sm" /></TableCell>
                      <TableCell><Input type="number" value={op.NumberOfPersons} onChange={e => updateOperation(idx, 'NumberOfPersons', Number(e.target.value))} className="h-8 text-sm" /></TableCell>
                      <TableCell><Input value={op.Unit} onChange={e => updateOperation(idx, 'Unit', e.target.value)} className="h-8 text-sm" /></TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => {
                          const next = operationsRef.current.filter((_, i) => i !== idx);
                          operationsRef.current = next;
                          setOperations(next);
                        }}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="components">
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Components</CardTitle>
                <Button size="sm" variant="outline" onClick={addComponent}><Plus className="h-3 w-3 mr-1" /> Add</Button>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <Table className="min-w-[1100px]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">Item</TableHead>
                    <TableHead className="min-w-[180px]">Component</TableHead>
                    <TableHead className="min-w-[240px]">Description</TableHead>
                    <TableHead className="w-24">Qty</TableHead>
                    <TableHead className="w-24">Unit</TableHead>
                    <TableHead className="min-w-[140px]">Type</TableHead>
                    <TableHead className="min-w-[140px]">Stor. Loc.</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {components.length === 0 ? (
                    <TableRow><TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-8">No components added. Click "Add" to add components.</TableCell></TableRow>
                  ) : components.map((comp, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-mono text-xs">{comp.ItemNumber}</TableCell>
                      <TableCell><Input value={comp.ComponentNumber} onChange={e => updateComponent(idx, 'ComponentNumber', e.target.value)} placeholder="Component number" className="h-9 text-sm min-w-[170px]" /></TableCell>
                      <TableCell><Input value={comp.Description} onChange={e => updateComponent(idx, 'Description', e.target.value)} placeholder="Component text" className="h-9 text-sm min-w-[230px]" /></TableCell>
                      <TableCell><Input type="number" value={comp.Quantity} onChange={e => updateComponent(idx, 'Quantity', Number(e.target.value))} className="h-9 text-sm min-w-[80px]" /></TableCell>
                      <TableCell><Input value={comp.Unit} onChange={e => updateComponent(idx, 'Unit', e.target.value)} placeholder="EA" className="h-9 text-sm min-w-[80px]" /></TableCell>
                      <TableCell><Input value={comp.ProductType} onChange={e => updateComponent(idx, 'ProductType', e.target.value)} placeholder="Type" className="h-9 text-sm min-w-[130px]" /></TableCell>
                      <TableCell><Input value={comp.StorageLocation} onChange={e => updateComponent(idx, 'StorageLocation', e.target.value)} placeholder="Location" className="h-9 text-sm min-w-[130px]" /></TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => {
                          const next = componentsRef.current.filter((_, i) => i !== idx);
                          componentsRef.current = next;
                          setComponents(next);
                        }}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CreateWorkOrder;

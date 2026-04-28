// Planning & Configuration pages - combined for brevity
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/shared/StatusBadges';
import { Badge } from '@/components/ui/badge';
import { mockCharacteristics, mockBOMs, mockClasses, mockMaintenancePlans, mockTaskLists, mockCatalog } from '@/data/mockData';
import { useNavigate } from 'react-router-dom';
import { Plus, Save, X, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import { callSapViaProxy, loadSapConfigs, type SapApiConfig } from '@/lib/sapConfig';
import { callCreateTaskList, extractCreatedTaskListNumber, loadCreateTaskListTemplate, normalizeCreateTaskListPayload } from '@/lib/sapTaskListCreate';
import type { TaskList } from '@/types/sap';

// ============ CHARACTERISTICS ============
export const Characteristics = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Characteristics" description="Manage measurement characteristics">
        <Button onClick={() => navigate('/characteristics/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow><TableHead>ID</TableHead><TableHead>Description</TableHead><TableHead>Group</TableHead><TableHead>Data Type</TableHead><TableHead className="hidden md:table-cell">Status</TableHead></TableRow></TableHeader>
          <TableBody>{mockCharacteristics.map(c => (
            <TableRow key={c.CharacteristicId} className="hover:bg-muted/50">
              <TableCell className="font-mono text-xs font-medium text-primary">{c.CharacteristicId}</TableCell>
              <TableCell className="text-sm">{c.Description}</TableCell><TableCell className="text-xs">{c.Group}</TableCell>
              <TableCell className="text-xs">{c.DataType}</TableCell>
              <TableCell className="hidden md:table-cell"><Badge variant="outline" className="bg-green-100 text-green-700 text-[11px]">{c.Status}</Badge></TableCell>
            </TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

export const CreateCharacteristic = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Create Characteristic">
        <Button onClick={() => { toast.success('Created (mock)'); navigate('/characteristics'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/characteristics')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Group</Label><Input placeholder="Group" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Valid From</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Valid To</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Status</Label><Select><SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger><SelectContent><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Data Type</Label><Select><SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger><SelectContent><SelectItem value="NUM">Numeric</SelectItem><SelectItem value="CHAR">Character</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Length</Label><Input type="number" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Decimal Places</Label><Input type="number" /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label className="text-xs">Description</Label><Textarea rows={2} /></div>
        </div>
      </CardContent></Card>
    </div>
  );
};

// ============ BOM ============
export const BOMPage = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Bill of Materials" description="Equipment BOM management">
        <Button onClick={() => navigate('/bom/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create BOM</Button>
      </PageHeader>
      <Card className="glass-card"><CardHeader><CardTitle className="text-base">Equipment BOM Lookup</CardTitle></CardHeader><CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div className="space-y-1.5"><Label className="text-xs">Date</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Equipment</Label><Input placeholder="Equipment" /></div>
          <div className="space-y-1.5"><Label className="text-xs">BOM Usage</Label><Input placeholder="Usage" /></div>
          <div className="flex items-end"><Button className="w-full"><Search className="h-4 w-4 mr-1" /> Fetch</Button></div>
        </div>
      </CardContent></Card>
      {mockBOMs.map(bom => (
        <Card key={bom.BOMId} className="glass-card">
          <CardHeader><CardTitle className="text-base">{bom.Description} <span className="text-xs text-muted-foreground ml-2">({bom.Equipment})</span></CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table><TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Material</TableHead><TableHead>Description</TableHead><TableHead>Qty</TableHead><TableHead>UOM</TableHead></TableRow></TableHeader>
              <TableBody>{bom.Items.map(i => (
                <TableRow key={i.ItemNumber}><TableCell className="font-mono text-xs">{i.ItemNumber}</TableCell><TableCell className="text-xs">{i.Material}</TableCell><TableCell className="text-sm">{i.Description}</TableCell><TableCell>{i.Quantity}</TableCell><TableCell className="text-xs">{i.UOM}</TableCell></TableRow>
              ))}</TableBody></Table>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export const CreateBOM = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState([{ ItemNumber: '0010', ItemCategory: '', Material: '', Description: '', UOM: 'EA', Quantity: 1 }]);
  return (
    <div className="space-y-6">
      <PageHeader title="Create BOM">
        <Button onClick={() => { toast.success('BOM created (mock)'); navigate('/bom'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/bom')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Equipment</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Plant</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Usage</Label><Input /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Description</Label><Textarea rows={2} /></div>
        </div>
      </CardContent></Card>
      <Card className="glass-card"><CardHeader className="pb-2"><div className="flex items-center justify-between"><CardTitle className="text-base">Items</CardTitle>
        <Button size="sm" variant="outline" onClick={() => setItems([...items, { ItemNumber: String((items.length+1)*10).padStart(4,'0'), ItemCategory:'', Material:'', Description:'', UOM:'EA', Quantity:1 }])}><Plus className="h-3 w-3 mr-1" /> Add</Button>
      </div></CardHeader><CardContent className="p-0">
        <Table><TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Category</TableHead><TableHead>Material</TableHead><TableHead>UOM</TableHead><TableHead>Qty</TableHead><TableHead className="w-12"></TableHead></TableRow></TableHeader>
          <TableBody>{items.map((_, idx) => (
            <TableRow key={idx}><TableCell className="font-mono text-xs">{items[idx].ItemNumber}</TableCell><TableCell><Input className="h-8 text-sm" /></TableCell><TableCell><Input className="h-8 text-sm" /></TableCell><TableCell><Input className="h-8 text-sm w-16" defaultValue="EA" /></TableCell><TableCell><Input type="number" className="h-8 text-sm w-16" defaultValue={1} /></TableCell>
              <TableCell><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setItems(items.filter((_,i)=>i!==idx))}><Trash2 className="h-3 w-3 text-destructive" /></Button></TableCell></TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

// ============ CLASS MANAGEMENT ============
export const ClassManagement = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Class Management" description="Manage classification system">
        <Button onClick={() => navigate('/classes/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create Class</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow><TableHead>Class No.</TableHead><TableHead>Description</TableHead><TableHead>Type</TableHead><TableHead className="hidden md:table-cell">Group</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{mockClasses.map(c => (
            <TableRow key={c.ClassNumber} className="hover:bg-muted/50"><TableCell className="font-mono text-xs font-medium text-primary">{c.ClassNumber}</TableCell><TableCell className="text-sm">{c.Description}</TableCell><TableCell className="text-xs">{c.ClassType}</TableCell><TableCell className="hidden md:table-cell text-xs">{c.ClassGroup}</TableCell>
              <TableCell><Badge variant="outline" className="bg-green-100 text-green-700 text-[11px]">{c.Status}</Badge></TableCell></TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

export const CreateClass = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Create Class">
        <Button onClick={() => { toast.success('Class created (mock)'); navigate('/classes'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/classes')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Class Number</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Class Type</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Valid From</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Valid To</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Status</Label><Select><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Class Group</Label><Input /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Description</Label><Textarea rows={2} /></div>
        </div>
      </CardContent></Card>
    </div>
  );
};

// ============ MAINTENANCE PLANS ============
export const MaintenancePlans = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Maintenance Plans" description="Preventive maintenance scheduling">
        <Button onClick={() => navigate('/maintenance-plans/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create Plan</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow><TableHead>Plan No.</TableHead><TableHead>Description</TableHead><TableHead className="hidden md:table-cell">Category</TableHead><TableHead className="hidden md:table-cell">Strategy</TableHead><TableHead className="hidden lg:table-cell">Period</TableHead><TableHead className="hidden lg:table-cell">Location</TableHead></TableRow></TableHeader>
          <TableBody>{mockMaintenancePlans.map(mp => (
            <TableRow key={mp.PlanNumber} className="hover:bg-muted/50"><TableCell className="font-mono text-xs font-medium text-primary">{mp.PlanNumber}</TableCell><TableCell className="text-sm">{mp.Description}</TableCell><TableCell className="hidden md:table-cell text-xs">{mp.Category}</TableCell><TableCell className="hidden md:table-cell text-xs">{mp.Strategy}</TableCell><TableCell className="hidden lg:table-cell text-xs">{mp.SchedulingPeriod}</TableCell><TableCell className="hidden lg:table-cell text-xs">{mp.FunctionalLocation}</TableCell></TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

export const CreateMaintenancePlan = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Create Maintenance Plan">
        <Button onClick={() => { toast.success('Plan created (mock)'); navigate('/maintenance-plans'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/maintenance-plans')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Category</Label><Select><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Preventive">Preventive</SelectItem><SelectItem value="Predictive">Predictive</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Strategy</Label><Input placeholder="Strategy" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Functional Location</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Planning Plant</Label><Select><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="1000">1000</SelectItem><SelectItem value="2000">2000</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Order Type</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Priority</Label><Select><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="1">Very High</SelectItem><SelectItem value="2">High</SelectItem><SelectItem value="3">Medium</SelectItem><SelectItem value="4">Low</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Scheduling Period</Label><Input placeholder="e.g. 3 Months" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Call Horizon</Label><Input placeholder="e.g. 80%" /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Description</Label><Textarea rows={2} /></div>
        </div>
      </CardContent></Card>
    </div>
  );
};

// ============ TASK LISTS ============
const SAVED_TASK_LISTS_KEY = 'saved_task_lists';

type TaskListForm = ReturnType<typeof loadCreateTaskListTemplate> & { CreatedDate: string };

const loadSavedTaskLists = (): TaskList[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVED_TASK_LISTS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveCreatedTaskList = (taskList: TaskList) => {
  const next = [taskList, ...loadSavedTaskLists().filter(item => item.TaskListId !== taskList.TaskListId)];
  localStorage.setItem(SAVED_TASK_LISTS_KEY, JSON.stringify(next));
};

const findCreateTaskListConfig = (): SapApiConfig | undefined => {
  const configs = loadSapConfigs();
  return configs.find(cfg => cfg.status === 'Active' && cfg.method === 'POST' && /create\s+task\s*list|create\s+tasklist|task\s*list\s+create/i.test(cfg.name))
    || configs.find(cfg => cfg.status === 'Active' && cfg.method === 'POST' && /task\s*list/i.test(`${cfg.name} ${cfg.endpointPath}`) && !/change|update|modify|edit/i.test(cfg.name));
};

const extractSapCookieHeader = (headers: Record<string, unknown>): string => {
  const rawSetCookie = headers?.['set-cookie'] || headers?.['Set-Cookie'];
  if (!rawSetCookie) return '';
  const cookies = Array.isArray(rawSetCookie) ? rawSetCookie : [String(rawSetCookie)];
  return cookies.map(cookie => String(cookie).split(';')[0].trim()).filter(Boolean).join('; ');
};

const callCreateTaskListWithRetry = async (config: SapApiConfig, payload: unknown) => {
  let lastResult: Awaited<ReturnType<typeof callCreateTaskList>> | null = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const result = await callCreateTaskList(config, payload);
    lastResult = result;
    const retryable = result.status === 0 || result.status === 408 || result.status === 429 || result.status >= 500;
    if ((result.status >= 200 && result.status < 300) || result.business.failed || !retryable || attempt === 3) return result;
    await new Promise(resolve => window.setTimeout(resolve, attempt * 700));
  }
  return lastResult!;
};

export const TaskLists = () => {
  const navigate = useNavigate();
  const savedTaskLists = loadSavedTaskLists();
  const taskLists = [...savedTaskLists, ...mockTaskLists.filter(item => !savedTaskLists.some(saved => saved.TaskListId === item.TaskListId))];
  return (
    <div className="space-y-6">
      <PageHeader title="General Task Lists" description="Standardized maintenance procedures">
        <Button onClick={() => navigate('/task-lists/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="p-0 overflow-x-auto">
        <Table><TableHeader><TableRow><TableHead>Task List</TableHead><TableHead>Description</TableHead><TableHead>Planning Plant</TableHead><TableHead>Work Center</TableHead><TableHead>Usage</TableHead><TableHead>Status</TableHead><TableHead>Maintenance Strategy</TableHead><TableHead>Field Combination</TableHead><TableHead>Date</TableHead></TableRow></TableHeader>
          <TableBody>{taskLists.map(tl => (
            <TableRow key={tl.TaskListId} className="hover:bg-muted/50"><TableCell className="font-mono text-xs font-medium text-primary">{tl.TaskListId}</TableCell><TableCell className="min-w-[220px] text-sm">{tl.Description || tl.KTEXT}</TableCell><TableCell className="font-mono text-xs">{tl.PlanningPlant || tl.WERKS}</TableCell><TableCell className="font-mono text-xs">{tl.WorkCenter || tl.ARBPL}</TableCell><TableCell className="font-mono text-xs">{tl.Usage || tl.VERWE}</TableCell><TableCell><Badge variant="outline" className="text-[11px]">{tl.Status || tl.STATU}</Badge></TableCell><TableCell className="font-mono text-xs">{tl.MaintenanceStrategy || tl.STRAT}</TableCell><TableCell className="font-mono text-xs">{tl.InspectionPoint || tl.SLWBEZ}</TableCell><TableCell className="font-mono text-xs">{tl.CreatedDate}</TableCell></TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

export const CreateTaskList = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState<TaskListForm>(() => loadCreateTaskListTemplate());
  const [saving, setSaving] = useState(false);

  const updateForm = (field: keyof TaskListForm, value: string) => setForm(current => ({ ...current, [field]: value }));

  const handleSaveTaskList = async () => {
    const payload = normalizeCreateTaskListPayload(form);
    if (!payload.PLNTY || !payload.KTEXT) {
      toast.error('Task List Type and Routing Description are required.');
      return;
    }
    const config = findCreateTaskListConfig();
    if (!config) {
      toast.error('No active POST "Create Task List" API config found. Please configure it in SAP Integration.');
      return;
    }
    setSaving(true);
    try {
      const requestConfig = { ...config } as SapApiConfig & { _csrfToken?: string; _csrfCookie?: string };
      try {
        const csrfResult = await callSapViaProxy({ ...requestConfig, method: 'GET' });
        const csrfToken = csrfResult.headers?.['x-csrf-token'] || csrfResult.headers?.['X-CSRF-Token'] || '';
        const csrfCookie = extractSapCookieHeader(csrfResult.headers as Record<string, unknown>);
        if (csrfToken) requestConfig._csrfToken = csrfToken;
        if (csrfCookie) requestConfig._csrfCookie = csrfCookie;
      } catch (e) {
        console.warn('Could not fetch CSRF token for Create Task List:', e);
      }

      const result = await callCreateTaskListWithRetry(requestConfig, payload);
      if (result.status < 200 || result.status >= 300 || result.business.failed) {
        toast.error(result.business.message || `Create Task List failed — ${result.status}`);
        return;
      }

      const createdNumber = extractCreatedTaskListNumber(result.body) || payload.PLNAL;
      saveCreatedTaskList({
        TaskListId: createdNumber,
        PLNTY: payload.PLNTY,
        PLNAL: createdNumber || payload.PLNAL,
        VERWE: payload.VERWE,
        WERKS: payload.WERKS,
        STATU: payload.STATU,
        KTEXT: payload.KTEXT,
        STRAT: payload.STRAT,
        SLWBEZ: payload.SLWBEZ,
        ARBPL: payload.ARBPL,
        PlanningPlant: payload.WERKS,
        WorkCenter: payload.ARBPL,
        Usage: payload.VERWE,
        Status: payload.STATU,
        MaintenanceStrategy: payload.STRAT,
        InspectionPoint: payload.SLWBEZ,
        Description: payload.KTEXT,
        CreatedDate: new Date().toISOString().slice(0, 10),
        Operations: [],
        Components: [],
      });
      toast.success(result.business.message || `General task list ${createdNumber} created successfully`);
      navigate('/task-lists');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Create Task List">
        <Button onClick={handleSaveTaskList} disabled={saving} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> {saving ? 'Saving...' : 'Save'}</Button>
        <Button variant="outline" onClick={() => navigate('/task-lists')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Task List Type</Label><Input value={form.PLNTY} onChange={e => updateForm('PLNTY', e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Group Counter</Label><Input value={form.PLNAL} onChange={e => updateForm('PLNAL', e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Task List Usage</Label><Input value={form.VERWE} onChange={e => updateForm('VERWE', e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Plant</Label><Input value={form.WERKS} onChange={e => updateForm('WERKS', e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Status</Label><Select value={form.STATU} onValueChange={value => updateForm('STATU', value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="1">1</SelectItem><SelectItem value="2">2</SelectItem><SelectItem value="3">3</SelectItem><SelectItem value="4">4</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Maintenance Strategy</Label><Input value={form.STRAT} onChange={e => updateForm('STRAT', e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Inspection Point Field Combination</Label><Input value={form.SLWBEZ} onChange={e => updateForm('SLWBEZ', e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Work Center</Label><Input value={form.ARBPL} onChange={e => updateForm('ARBPL', e.target.value)} /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Routing Description</Label><Textarea rows={2} value={form.KTEXT} onChange={e => updateForm('KTEXT', e.target.value)} /></div>
        </div>
      </CardContent></Card>
    </div>
  );
};

// ============ CATALOG ============
export const Catalog = () => {
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const filtered = mockCatalog.filter(c => {
    const matchSearch = c.Description.toLowerCase().includes(search.toLowerCase()) || c.CatalogCode.includes(search);
    const matchGroup = groupFilter === 'all' || c.CatalogGroup === groupFilter;
    return matchSearch && matchGroup;
  });
  return (
    <div className="space-y-6">
      <PageHeader title="Catalog" description="Damage and cause code catalog" />
      <Card className="glass-card"><CardContent className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search catalog..." className="pl-9" /></div>
          <Select value={groupFilter} onValueChange={setGroupFilter}><SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Groups</SelectItem><SelectItem value="DAMAGE">Damage</SelectItem><SelectItem value="CAUSE">Cause</SelectItem></SelectContent></Select>
        </div>
      </CardContent></Card>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow><TableHead>Code</TableHead><TableHead>Group</TableHead><TableHead>Description</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{filtered.map(c => (
            <TableRow key={c.CatalogCode} className="hover:bg-muted/50"><TableCell className="font-mono text-xs font-medium text-primary">{c.CatalogCode}</TableCell>
              <TableCell><Badge variant="outline" className={`text-[11px] ${c.CatalogGroup === 'DAMAGE' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>{c.CatalogGroup}</Badge></TableCell>
              <TableCell className="text-sm">{c.Description}</TableCell>
              <TableCell><Badge variant="outline" className="bg-green-100 text-green-700 text-[11px]">{c.Status}</Badge></TableCell></TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

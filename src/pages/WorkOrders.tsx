import { useEffect, useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader, StatusBadge, PriorityBadge } from '@/components/shared/StatusBadges';
import { mockWorkOrders } from '@/data/mockData';
import { Loader2, Plus, Search, RotateCcw, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { useRole } from '@/lib/roles';
import type { WorkOrder } from '@/types/sap';
import { callSapViaProxy, fetchSapConfigs, findActiveConfig, type SapApiConfig } from '@/lib/sapConfig';
import { callWorkOrderLookup } from '@/lib/sapWorkOrderLookup';
import { toast } from 'sonner';

const SAVED_WORK_ORDERS_KEY = 'saved_work_orders';

const loadSavedWorkOrders = (): WorkOrder[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVED_WORK_ORDERS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const stripLeadingZeros = (value: unknown): string => {
  const text = String(value ?? '').trim();
  const stripped = text.replace(/^0+/, '');
  return stripped || text;
};

const formatSapOrderNumber = (value: string): string => {
  const text = value.trim();
  if (!text) return '';
  return text.padStart(12, '0');
};

const normalizeSapStatus = (sap: Record<string, unknown>): WorkOrder['Status'] => {
  const txt04 = String(sap.TXT04 ?? '').trim().split(/\s+/)[0];
  if (['CRTD', 'REL', 'PCNF', 'CNF', 'TECO', 'CLSD'].includes(txt04)) return txt04 as WorkOrder['Status'];
  const status = String(sap.STATUS ?? sap.SystemStatus ?? '').toLowerCase();
  if (status.includes('created')) return 'CRTD';
  if (status.includes('released')) return 'REL';
  if (status.includes('partially')) return 'PCNF';
  if (status.includes('confirmed')) return 'CNF';
  if (status.includes('complete')) return 'TECO';
  if (status.includes('closed')) return 'CLSD';
  return 'CRTD';
};

const extractWorkOrderItems = (parsed: unknown): Record<string, unknown>[] => {
  if (Array.isArray(parsed)) return parsed as Record<string, unknown>[];
  if (!parsed || typeof parsed !== 'object') return [];
  const obj = parsed as Record<string, unknown>;
  const dObj = obj.d as Record<string, unknown> | undefined;
  if (dObj && Array.isArray(dObj.results)) return dObj.results as Record<string, unknown>[];
  if (Array.isArray(obj.results)) return obj.results as Record<string, unknown>[];
  if (Array.isArray(obj.value)) return obj.value as Record<string, unknown>[];
  if (Array.isArray(obj.data)) return obj.data as Record<string, unknown>[];
  if (dObj && typeof dObj === 'object') return [dObj];
  return [obj];
};

const mapSapToWorkOrder = (sap: Record<string, unknown>): WorkOrder => ({
  OrderNumber: stripLeadingZeros(sap.AUFNR ?? sap.ORDER ?? sap.OrderNumber ?? sap.MaintenanceOrder),
  NotificationNumber: stripLeadingZeros(sap.QMNUM ?? sap.NotificationNumber ?? sap.MaintenanceNotification),
  OrderType: String(sap.AUART ?? sap.OrderType ?? sap.MaintenanceOrderType ?? ''),
  Description: String(sap.KTEXT ?? sap.TEXT ?? sap.Description ?? sap.OrderDescription ?? ''),
  Priority: (String(sap.PRIOK ?? sap.Priority ?? '3') || '3') as WorkOrder['Priority'],
  Status: normalizeSapStatus(sap),
  PlanningPlant: String(sap.IWERK ?? sap.PLANT ?? sap.PlanningPlant ?? sap.MaintenancePlanningPlant ?? ''),
  PlannerGroup: String(sap.INGPR ?? sap.PLNGRP ?? sap.PlannerGroup ?? ''),
  WorkCenter: String(sap.VAPLZ ?? sap.MWRK_CENT ?? sap.WorkCenter ?? sap.MainWorkCenter ?? ''),
  FunctionalLocation: String(sap.TPLNR ?? sap.FunctionalLocation ?? ''),
  Equipment: stripLeadingZeros(sap.EQUNR ?? sap.EQUIPMET ?? sap.Equipment),
  StartDate: String(sap.GSTRP ?? sap.StartDate ?? sap.BasicStartDate ?? ''),
  EndDate: String(sap.GLTRP ?? sap.EndDate ?? sap.BasicEndDate ?? ''),
  CreatedDate: String(sap.ERDAT ?? sap.CreatedDate ?? new Date().toISOString().slice(0, 10)),
  Operations: Array.isArray(sap.OPERATIONS) ? (sap.OPERATIONS as Record<string, unknown>[]).map(op => ({
    OperationNumber: String(op.ACTIVITY ?? op.VORNR ?? ''),
    OperationText: String(op.LTXA1 ?? op.OPRTTEXT ?? ''),
    ActivityType: String(op.LARNT ?? op.ARBPL ?? ''),
    WorkHours: Number(op.WORKHOURS ?? op.ARBEI ?? 0),
    NumberOfPersons: Number(op.ANZZL ?? 1),
    Unit: String(op.ARBEH ?? 'H'),
  })) : [],
  Components: Array.isArray(sap.COMPONENTS) ? (sap.COMPONENTS as Record<string, unknown>[]).map(item => ({
    ItemNumber: String(item.ITEMNO ?? ''),
    ComponentNumber: String(item.MATNR ?? ''),
    Description: String(item.MAKTX ?? ''),
    Quantity: Number(item.MENGE ?? 0),
    Unit: String(item.MEINS ?? ''),
    ProductType: String(item.PRODUCTTYPE ?? ''),
    StorageLocation: String(item.LGORT ?? ''),
  })) : [],
});

const WorkOrders = () => {
  const navigate = useNavigate();
  const { isReadOnly } = useRole();
  const [savedWorkOrders, setSavedWorkOrders] = useState<WorkOrder[]>(() => loadSavedWorkOrders());
  const [sapWorkOrders, setSapWorkOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [usingSap, setUsingSap] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [orderTypeFilter, setOrderTypeFilter] = useState<string>('all');
  const [plantFilter, setPlantFilter] = useState<string>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('all');
  const [funcLocFilter, setFuncLocFilter] = useState<string>('all');
  const [sapOrderNumber, setSapOrderNumber] = useState('1000043');

  useEffect(() => {
    const refreshSavedWorkOrders = () => setSavedWorkOrders(loadSavedWorkOrders());
    window.addEventListener('saved-work-orders-change', refreshSavedWorkOrders);
    window.addEventListener('storage', refreshSavedWorkOrders);
    return () => {
      window.removeEventListener('saved-work-orders-change', refreshSavedWorkOrders);
      window.removeEventListener('storage', refreshSavedWorkOrders);
    };
  }, []);

  const fetchWorkOrders = async () => {
    await fetchSapConfigs();
    const config =
      findActiveConfig('/analytics/workorder/order') ||
      findActiveConfig('Get Work Orders') ||
      findActiveConfig('/analytics/workorder/order', 'GET') ||
      findActiveConfig('/analytics/workorder/order', 'POST') ||
      findActiveConfig('Get Work Orders', 'GET') ||
      findActiveConfig('Get Work Orders', 'POST') ||
      findActiveConfig('workorder', 'GET') ||
      findActiveConfig('workorder', 'POST') ||
      findActiveConfig('work order', 'GET');

    const isPlaceholderEndpoint = (cfg: SapApiConfig) =>
      cfg.baseUrl.includes('sap-server') || cfg.endpointPath === '/api/work-orders';

    if (!config || isPlaceholderEndpoint(config)) {
      toast.info('No active Work Orders API configured. Check API Settings for Get Work Orders.');
      setSapWorkOrders([]);
      setUsingSap(false);
      return;
    }

    setLoading(true);
    try {
      const sapOrder = formatSapOrderNumber(sapOrderNumber);
      const requestConfig = { ...config, method: 'POST' };
      const res = await callWorkOrderLookup(requestConfig, { order: sapOrder || '000001000043' });
      if (res.status >= 200 && res.status < 300) {
        let parsed: unknown;
        try { parsed = JSON.parse(res.body); } catch { parsed = res.body; }
        if (typeof parsed === 'string' && /data is not available/i.test(parsed)) {
          toast.info(`No work order found in SAP for ${sapOrder || 'the selected lookup'}.`);
          setSapWorkOrders([]);
          setUsingSap(false);
          return;
        }
        const mapped = extractWorkOrderItems(parsed)
          .map(mapSapToWorkOrder)
          .filter(wo => wo.OrderNumber || wo.Description);
        if (mapped.length) {
          setSapWorkOrders(mapped);
          setUsingSap(true);
          toast.success(`Loaded ${mapped.length} work orders from SAP`);
        } else {
          setSapWorkOrders([]);
          setUsingSap(false);
          toast.info('SAP returned no work orders. Showing saved/demo orders.');
        }
      } else {
        toast.error(`Work Orders API error: ${res.status}`);
        setSapWorkOrders([]);
        setUsingSap(false);
      }
    } catch (err) {
      console.error('Error fetching work orders:', err);
      toast.error('Failed to fetch work orders from SAP. Showing saved/demo orders.');
      setSapWorkOrders([]);
      setUsingSap(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkOrders();
  }, []);

  const workOrders = useMemo(() => {
    const baseOrders = usingSap && sapWorkOrders.length ? sapWorkOrders : mockWorkOrders;
    const savedByNumber = new Map(savedWorkOrders.map(wo => [stripLeadingZeros(wo.OrderNumber), wo]));
    const merged = baseOrders.map(wo => savedByNumber.get(stripLeadingZeros(wo.OrderNumber)) || wo);
    const newSaved = savedWorkOrders.filter(wo => !baseOrders.some(item => stripLeadingZeros(item.OrderNumber) === stripLeadingZeros(wo.OrderNumber)));
    return [...merged, ...newSaved];
  }, [savedWorkOrders, sapWorkOrders, usingSap]);

  const filtered = workOrders.filter(wo => {
    const matchSearch = wo.Description.toLowerCase().includes(search.toLowerCase()) || wo.OrderNumber.includes(search);
    const matchStatus = statusFilter === 'all' || wo.Status === statusFilter;
    const matchPriority = priorityFilter === 'all' || wo.Priority === priorityFilter;
    const matchOrderType = orderTypeFilter === 'all' || wo.OrderType === orderTypeFilter;
    const matchPlant = plantFilter === 'all' || wo.PlanningPlant === plantFilter;
    const matchEquipment = equipmentFilter === 'all' || wo.Equipment === equipmentFilter;
    const matchFuncLoc = funcLocFilter === 'all' || wo.FunctionalLocation === funcLocFilter;
    return matchSearch && matchStatus && matchPriority && matchOrderType && matchPlant && matchEquipment && matchFuncLoc;
  });

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setOrderTypeFilter('all');
    setPlantFilter('all');
    setEquipmentFilter('all');
    setFuncLocFilter('all');
  };

  const hasActiveFilters = search || statusFilter !== 'all' || priorityFilter !== 'all' || orderTypeFilter !== 'all' || plantFilter !== 'all' || equipmentFilter !== 'all' || funcLocFilter !== 'all';

  const orderTypes = useMemo(() => [...new Set(workOrders.map(wo => wo.OrderType).filter(Boolean))], [workOrders]);
  const plants = useMemo(() => [...new Set(workOrders.map(wo => wo.PlanningPlant).filter(Boolean))], [workOrders]);
  const equipments = useMemo(() => [...new Set(workOrders.map(wo => wo.Equipment).filter(Boolean))], [workOrders]);
  const funcLocations = useMemo(() => [...new Set(workOrders.map(wo => wo.FunctionalLocation).filter(Boolean))], [workOrders]);

  const statusColors: Record<string, string> = {
    CRTD: 'hsl(var(--muted-foreground))',
    REL: 'hsl(var(--primary))',
    CNF: 'hsl(var(--success, 142 71% 45%))',
    TECO: 'hsl(var(--warning, 38 92% 50%))',
    CLSD: 'hsl(var(--info, 217 91% 60%))',
  };
  const statusLabels: Record<string, string> = { CRTD: 'Created', REL: 'Released', CNF: 'Confirmed', TECO: 'Tech. Complete', CLSD: 'Closed' };
  const priorityColors = ['hsl(var(--destructive))', 'hsl(var(--warning, 38 92% 50%))', 'hsl(var(--primary))', 'hsl(var(--muted-foreground))'];
  const priorityLabels: Record<string, string> = { '1': 'Very High', '2': 'High', '3': 'Medium', '4': 'Low' };

  const statusData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(wo => { counts[wo.Status] = (counts[wo.Status] || 0) + 1; });
    return Object.entries(counts).map(([status, count]) => ({
      name: statusLabels[status] || status, count, fill: statusColors[status] || 'hsl(var(--primary))',
    }));
  }, [filtered]);

  const priorityData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(wo => { counts[wo.Priority] = (counts[wo.Priority] || 0) + 1; });
    return Object.entries(counts)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([p, count]) => ({
        name: priorityLabels[p] || p, count, fill: priorityColors[Number(p) - 1] || 'hsl(var(--primary))',
      }));
  }, [filtered]);

  const orderTypeData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(wo => { counts[wo.OrderType] = (counts[wo.OrderType] || 0) + 1; });
    return Object.entries(counts).map(([type, count]) => ({ name: type, count, fill: 'hsl(var(--primary))' }));
  }, [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader title="Work Orders" description="Manage and track maintenance work orders">
        <Button variant="outline" onClick={fetchWorkOrders} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1" />} Refresh
        </Button>
        {!isReadOnly && (
          <Button onClick={() => navigate('/work-orders/create')} className="gradient-primary border-0 text-white">
            <Plus className="h-4 w-4 mr-1" /> Create Work Order
          </Button>
        )}
      </PageHeader>

      {/* Filters */}
      <Card className="glass-card">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                placeholder="SAP order number, e.g. 1000043"
                value={sapOrderNumber}
                onChange={(e) => setSapOrderNumber(e.target.value)}
              />
            </div>
            <Button variant="outline" onClick={fetchWorkOrders} disabled={loading || !sapOrderNumber.trim()}>
              {loading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1" />} Get from SAP
            </Button>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by order number or description..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs text-muted-foreground">
                <RotateCcw className="h-3 w-3 mr-1" /> Reset
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="CRTD">Created</SelectItem>
                <SelectItem value="REL">Released</SelectItem>
                <SelectItem value="CNF">Confirmed</SelectItem>
                <SelectItem value="TECO">Tech. Complete</SelectItem>
                <SelectItem value="CLSD">Closed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Priority" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="1">Very High</SelectItem>
                <SelectItem value="2">High</SelectItem>
                <SelectItem value="3">Medium</SelectItem>
                <SelectItem value="4">Low</SelectItem>
              </SelectContent>
            </Select>
            <Select value={orderTypeFilter} onValueChange={setOrderTypeFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Order Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {orderTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={plantFilter} onValueChange={setPlantFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Plant" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Plants</SelectItem>
                {plants.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={equipmentFilter} onValueChange={setEquipmentFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Equipment" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Equipment</SelectItem>
                {equipments.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={funcLocFilter} onValueChange={setFuncLocFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Func. Location" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {funcLocations.map(fl => <SelectItem key={fl} value={fl}>{fl}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Summary Count Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="glass-card border-l-4 border-l-primary">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total</p>
            <p className="text-2xl font-bold text-primary">{filtered.length}</p>
          </CardContent>
        </Card>
        {statusData.map(s => (
          <Card key={s.name} className="glass-card">
            <CardContent className="p-3">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{s.name}</p>
              <p className="text-2xl font-bold" style={{ color: s.fill }}>{s.count}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts - react to filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Status ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={statusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 11, fontWeight: 600 }}>
                  {statusData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Priority ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={priorityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 11, fontWeight: 600 }}>
                  {priorityData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Order Type ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={orderTypeData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={60} label={({ name, count }) => `${name} (${count})`}>
                  {orderTypeData.map((_, i) => <Cell key={i} fill={`hsl(${210 + i * 40}, 70%, 55%)`} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Grid */}
      <Card className="glass-card">
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] uppercase">Order No.</TableHead>
                <TableHead className="text-[10px] uppercase">Description</TableHead>
                <TableHead className="text-[10px] uppercase">Type</TableHead>
                <TableHead className="text-[10px] uppercase">Priority</TableHead>
                <TableHead className="text-[10px] uppercase">Status</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Plant</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Equipment</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Func. Location</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Work Center</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Start Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center text-sm text-muted-foreground py-8">
                    No work orders match the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((wo) => {
                  const openChangeWorkOrder = () => navigate(`/work-orders/${encodeURIComponent(wo.OrderNumber)}`, { state: { workOrder: wo } });
                  return (
                  <TableRow key={wo.OrderNumber} onClick={openChangeWorkOrder} className="cursor-pointer hover:bg-muted/50">
                    <TableCell>
                      <button
                        type="button"
                        onClick={(event) => { event.stopPropagation(); openChangeWorkOrder(); }}
                        className="font-mono text-xs font-medium text-primary hover:underline"
                      >
                        {wo.OrderNumber}
                      </button>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-xs">{wo.Description}</TableCell>
                    <TableCell className="text-xs">{wo.OrderType}</TableCell>
                    <TableCell><PriorityBadge priority={wo.Priority} /></TableCell>
                    <TableCell><StatusBadge status={wo.Status} /></TableCell>
                    <TableCell className="text-xs hidden md:table-cell">{wo.PlanningPlant}</TableCell>
                    <TableCell className="font-mono text-xs hidden md:table-cell">{wo.Equipment}</TableCell>
                    <TableCell className="font-mono text-xs hidden lg:table-cell">{wo.FunctionalLocation}</TableCell>
                    <TableCell className="text-xs hidden lg:table-cell">{wo.WorkCenter}</TableCell>
                    <TableCell className="text-xs hidden lg:table-cell">{wo.StartDate}</TableCell>
                  </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default WorkOrders;

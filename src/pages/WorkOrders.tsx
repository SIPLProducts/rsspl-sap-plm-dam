import { useEffect, useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader, StatusBadge, PriorityBadge } from '@/components/shared/StatusBadges';
import { AlertTriangle, CheckCircle, Loader2, Play, Plus, Search, RotateCcw, RefreshCw, X, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip as UITooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { useRole } from '@/lib/roles';
import type { WorkOrder } from '@/types/sap';
import type { SapFieldMapping } from '@/lib/sapConfig';
import {
  buildWorkOrderDisplayFields,
  fetchWorkOrderDisplayData,
  formatWorkOrderDisplayValue,
  workOrderValueAtPath,
  type SapWorkOrder,
} from '@/lib/sapWorkOrders';
import { toast } from 'sonner';
import Swal from 'sweetalert2';
import { fetchWorkOrderLookupData } from '@/lib/sapWorkOrderLookup';
import { fetchSapConfigs, fetchSapSystems, fetchMiddlewareSettings, getActiveConfigs, getActiveSapSystem } from '@/lib/sapConfig';
import { releaseWorkOrder, selectWorkOrderReleaseConfig } from '@/lib/sapWorkOrderRelease';
import { technicallyCompleteWorkOrder, selectWorkOrderTechCompleteConfig } from '@/lib/sapWorkOrderTechComplete';
import { businessCompleteWorkOrder, selectWorkOrderBusinessCompleteConfig } from '@/lib/sapWorkOrderBusinessComplete';
import { cancelBusinessCompleteWorkOrder, selectWorkOrderCancelBusinessCompleteConfig } from '@/lib/sapWorkOrderCancelBusinessComplete';
import { showNotificationActionAlert } from '@/lib/notificationActionAlert';

const normalizedFieldValues: Record<string, keyof WorkOrder> = {
  AUFNR: 'OrderNumber', AUFART: 'OrderType', AUART: 'OrderType', AUFTEXT: 'Description',
  KTEXT: 'Description', ERDAT: 'CreatedDate', GEWRK: 'WorkCenter', VAPLZ: 'WorkCenter',
  PRIOK: 'Priority', INGPR: 'PlannerGroup', EQUNR: 'Equipment', IWERK: 'PlanningPlant',
  TPLNR: 'FunctionalLocation', STATUS: 'Status', GSTRP: 'StartDate', GLTRP: 'EndDate',
};

const displayValueForWorkOrder = (workOrder: SapWorkOrder, path: string): unknown => {
  if (workOrder.SapResponse) return workOrderValueAtPath(workOrder.SapResponse, path);
  const key = path.replace(/\[\]$/g, '').split('.').pop()?.toUpperCase() || '';
  const normalizedKey = normalizedFieldValues[key];
  return normalizedKey ? workOrder[normalizedKey] : undefined;
};

const WorkOrders = () => {
  const navigate = useNavigate();
  const { isReadOnly } = useRole();
  const [sapWorkOrders, setSapWorkOrders] = useState<SapWorkOrder[]>([]);
  const [displayFieldMappings, setDisplayFieldMappings] = useState<SapFieldMapping[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [orderTypeFilter, setOrderTypeFilter] = useState<string>('all');
  const [plantFilter, setPlantFilter] = useState<string>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('all');
  const [funcLocFilter, setFuncLocFilter] = useState<string>('all');
  const [sapOrderNumber, setSapOrderNumber] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
  const [releaseAvailable, setReleaseAvailable] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [techCompleteAvailable, setTechCompleteAvailable] = useState(false);
  const [techCompleting, setTechCompleting] = useState(false);
  const [businessCompleteAvailable, setBusinessCompleteAvailable] = useState(false);
  const [businessCompleting, setBusinessCompleting] = useState(false);
  const [cancelBusinessAvailable, setCancelBusinessAvailable] = useState(false);
  const [cancellingBusiness, setCancellingBusiness] = useState(false);

  useEffect(() => {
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
  }, []);

  const fetchWorkOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const displayData = await fetchWorkOrderDisplayData();
      setDisplayFieldMappings(displayData.fields);
      setSapWorkOrders(displayData.rows);
      if (displayData.rows.length) {
        toast.success(`Loaded ${displayData.rows.length} work orders from SAP`);
      } else {
        toast.info('SAP returned no work orders.');
      }
    } catch (err) {
      console.error('Error fetching work orders:', err);
      const message = err instanceof Error ? err.message : 'Failed to fetch work orders from SAP';
      setError(message);
      toast.error(message);
      setSapWorkOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleRelease = useCallback(async () => {
    const order = selectedOrder?.trim();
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
      let refreshMessage: string | undefined;
      try {
        await fetchWorkOrders();
      } catch {
        refreshMessage = 'The action was sent, but refreshing the work order list failed. Use Refresh to reload.';
      }
      await showNotificationActionAlert({ success: business.success && !business.failed, message: business.message, data: business, refreshMessage });
    } catch (err) {
      await showNotificationActionAlert({ success: false, message: err instanceof Error ? err.message : 'Work Order Release failed', data: {} });
    } finally {
      setReleasing(false);
    }
  }, [selectedOrder, releasing, fetchWorkOrders]);

  const handleTechComplete = useCallback(async () => {
    const order = selectedOrder?.trim();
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
      const business = await technicallyCompleteWorkOrder(order);
      let refreshMessage: string | undefined;
      try {
        await fetchWorkOrders();
      } catch {
        refreshMessage = 'The action was sent, but refreshing the work order list failed. Use Refresh to reload.';
      }
      await showNotificationActionAlert({ success: business.success && !business.failed, message: business.message, data: business, refreshMessage });
    } catch (err) {
      await showNotificationActionAlert({ success: false, message: err instanceof Error ? err.message : 'Work Order Technical Completion failed', data: {} });
    } finally {
      setTechCompleting(false);
    }
  }, [selectedOrder, techCompleting, fetchWorkOrders]);

  const handleBusinessComplete = useCallback(async () => {
    const order = selectedOrder?.trim();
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
      let refreshMessage: string | undefined;
      try {
        await fetchWorkOrders();
      } catch {
        refreshMessage = 'The action was sent, but refreshing the work order list failed. Use Refresh to reload.';
      }
      await showNotificationActionAlert({ success: business.success && !business.failed, message: business.message, data: business, refreshMessage });
    } catch (err) {
      await showNotificationActionAlert({ success: false, message: err instanceof Error ? err.message : 'Work Order Business Completion failed', data: {} });
    } finally {
      setBusinessCompleting(false);
    }
  }, [selectedOrder, businessCompleting, fetchWorkOrders]);

  const handleCancelBusinessComplete = useCallback(async () => {
    const order = selectedOrder?.trim();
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
      let refreshMessage: string | undefined;
      try {
        await fetchWorkOrders();
      } catch {
        refreshMessage = 'The action was sent, but refreshing the work order list failed. Use Refresh to reload.';
      }
      await showNotificationActionAlert({ success: business.success && !business.failed, message: business.message, data: business, refreshMessage });
    } catch (err) {
      await showNotificationActionAlert({ success: false, message: err instanceof Error ? err.message : 'Work Order Cancel Business Completion failed', data: {} });
    } finally {
      setCancellingBusiness(false);
    }
  }, [selectedOrder, cancellingBusiness, fetchWorkOrders]);

  const fetchSingleWorkOrder = useCallback(async () => {
    const order = sapOrderNumber.trim();
    if (!order) {
      toast.error('Enter a Work Order number');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const detail = await fetchWorkOrderLookupData(order);
      setSapWorkOrders([detail.row]);
      setDisplayFieldMappings(detail.fields);
      setSearch('');
      toast.success(`Loaded Work Order ${detail.row.OrderNumber || order} from SAP`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch Work Order from SAP';
      setError(message);
      setSapWorkOrders([]);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [sapOrderNumber]);

  useEffect(() => {
    fetchWorkOrders();
  }, [fetchWorkOrders]);

  const workOrders = sapWorkOrders;

  const displayFields = useMemo(() => {
    return buildWorkOrderDisplayFields(workOrders, displayFieldMappings);
  }, [displayFieldMappings, workOrders]);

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
                placeholder="Enter SAP work order number"
                value={sapOrderNumber}
                onChange={(e) => setSapOrderNumber(e.target.value)}
              />
            </div>
            <Button variant="outline" onClick={fetchSingleWorkOrder} disabled={loading}>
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

      {/* Selected Order Toolbar */}
      <Card className="glass-card" aria-label="Selected work order">
        <CardContent className="flex flex-col sm:flex-row sm:items-center gap-3 p-4">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Selected Work Order</p>
            <p className="text-sm font-medium font-mono text-primary break-all">{selectedOrder ?? 'None selected'}</p>
          </div>
          {selectedOrder && (
            <Button variant="ghost" size="sm" onClick={() => setSelectedOrder(null)} aria-label="Clear selected work order">
              <X className="h-3.5 w-3.5 mr-1" /> Clear
            </Button>
          )}
          <UITooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0}>
                <Button
                  disabled={!selectedOrder || !releaseAvailable || releasing}
                  variant="outline"
                  size="sm"
                  aria-label="Release selected work order"
                  onClick={handleRelease}
                >
                  {releasing ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Play className="h-3.5 w-3.5 mr-1" />} Release
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {!releaseAvailable ? 'SAP action is not connected' : !selectedOrder ? 'Select a work order first' : 'Release the selected work order in SAP'}
            </TooltipContent>
          </UITooltip>
          <UITooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0}>
                <Button
                  disabled={!selectedOrder || !techCompleteAvailable || techCompleting}
                  variant="outline"
                  size="sm"
                  aria-label="Technically complete selected work order"
                  onClick={handleTechComplete}
                >
                  {techCompleting ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <CheckCircle className="h-3.5 w-3.5 mr-1" />} Technical Completion
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {!techCompleteAvailable ? 'SAP action is not connected' : !selectedOrder ? 'Select a work order first' : 'Technically complete the selected work order in SAP'}
            </TooltipContent>
          </UITooltip>
          <UITooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0}>
                <Button
                  disabled={!selectedOrder || !businessCompleteAvailable || businessCompleting}
                  variant="outline"
                  size="sm"
                  aria-label="Business complete selected work order"
                  onClick={handleBusinessComplete}
                >
                  {businessCompleting ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <CheckCircle className="h-3.5 w-3.5 mr-1" />} Business Completion
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {!businessCompleteAvailable ? 'SAP action is not connected' : !selectedOrder ? 'Select a work order first' : 'Complete the selected work order for business in SAP'}
            </TooltipContent>
          </UITooltip>
          <UITooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0}>
                <Button
                  disabled={!selectedOrder || !cancelBusinessAvailable || cancellingBusiness}
                  variant="outline"
                  size="sm"
                  aria-label="Cancel business completion of selected work order"
                  onClick={handleCancelBusinessComplete}
                >
                  {cancellingBusiness ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <XCircle className="h-3.5 w-3.5 mr-1" />} Cancel Business Completion
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {!cancelBusinessAvailable ? 'SAP action is not connected' : !selectedOrder ? 'Select a work order first' : 'Cancel the business completion of the selected work order in SAP'}
            </TooltipContent>
          </UITooltip>
        </CardContent>
      </Card>

      {/* Grid */}
      <Card className="glass-card">
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
                <TableRow>
                <TableHead className="w-12 text-[10px] uppercase">Select</TableHead>
                {displayFields.map(field => (
                  <TableHead key={field.sapParameter} className="text-[10px] uppercase whitespace-nowrap">
                    {field.uiFieldName || field.sapParameter}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={displayFields.length + 1} className="text-center text-sm text-muted-foreground py-10">
                    <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Loading work orders from SAP…</span>
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={displayFields.length + 1} className="py-10">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <AlertTriangle className="h-6 w-6 text-destructive" />
                      <p className="text-sm text-destructive max-w-xl break-words">{error}</p>
                      <Button variant="outline" size="sm" onClick={fetchWorkOrders}><RefreshCw className="h-4 w-4 mr-1" /> Retry</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={displayFields.length + 1} className="text-center text-sm text-muted-foreground py-8">
                    {workOrders.length ? 'No work orders match the selected filters.' : 'SAP returned no work orders.'}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((wo) => {
                  const openChangeWorkOrder = () => navigate(`/work-orders/${encodeURIComponent(wo.OrderNumber)}`, { state: { workOrder: wo } });
                  return (
                  <TableRow key={wo.OrderNumber} onClick={openChangeWorkOrder} className="cursor-pointer hover:bg-muted/50">
                    <TableCell className="w-12" onClick={event => event.stopPropagation()}>
                      <Checkbox aria-label={`Select work order ${wo.OrderNumber}`} checked={selectedOrder === wo.OrderNumber} onCheckedChange={checked => setSelectedOrder(checked === true ? wo.OrderNumber : null)} />
                    </TableCell>
                     {displayFields.map(field => {
                       const path = String(field.sapParameter || '');
                       const pathKey = path.replace(/\[\]$/g, '').split('.').pop()?.toUpperCase() || '';
                       const value = displayValueForWorkOrder(wo, path);
                       if (pathKey === 'AUFNR') {
                         return (
                           <TableCell key={path} className="font-mono text-xs font-medium text-primary whitespace-nowrap">
                             <button type="button" onClick={(event) => { event.stopPropagation(); openChangeWorkOrder(); }} className="hover:underline">
                               {wo.OrderNumber}
                             </button>
                           </TableCell>
                         );
                       }
                       if (pathKey === 'STATUS') return <TableCell key={path}><StatusBadge status={wo.Status} /></TableCell>;
                       if (pathKey === 'PRIOK' && ['1', '2', '3', '4'].includes(String(value ?? ''))) {
                         return <TableCell key={path}><PriorityBadge priority={wo.Priority} /></TableCell>;
                       }
                       const displayed = formatWorkOrderDisplayValue(value);
                       const complex = value !== null && typeof value === 'object';
                       return <TableCell key={path} className={complex ? 'text-xs min-w-[220px] max-w-[360px] whitespace-normal break-words' : 'text-xs whitespace-nowrap'} title={displayed}>{displayed}</TableCell>;
                     })}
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

import { displayFieldLabel } from '@/lib/sapFieldLabels';
import { RingSpinner } from '@/components/shared/RingSpinner';
import { useEffect, useState, useMemo, useCallback, useRef, useLayoutEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader, StatusBadge, PriorityBadge } from '@/components/shared/StatusBadges';
import { AlertTriangle, CheckCircle, Eye, Pencil, Play, Plus, Search, RotateCcw, RefreshCw, X, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip as UITooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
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
import { workOrderToast as toast, workOrderMessage } from '@/lib/workOrderFeedback';
import Swal from 'sweetalert2';
import { matchesCreatedDateRange } from '@/lib/workOrderDateFilter';
import { workOrderActionTypeOptions, workOrderTypeFilterLabel } from '@/lib/workOrderOrderTypes';
import { fetchSapConfigs, fetchSapSystems, fetchMiddlewareSettings, getActiveConfigs, getActiveSapSystem } from '@/lib/sapConfig';
import { releaseWorkOrder, selectWorkOrderReleaseConfig } from '@/lib/sapWorkOrderRelease';
import { technicallyCompleteWorkOrder, selectWorkOrderTechCompleteConfig } from '@/lib/sapWorkOrderTechComplete';
import type { NotificationCompleteReference } from '@/lib/sapNotificationComplete';
import { WorkOrderTechCompleteDialog } from '@/components/work-orders/WorkOrderTechCompleteDialog';
import { businessCompleteWorkOrder, selectWorkOrderBusinessCompleteConfig } from '@/lib/sapWorkOrderBusinessComplete';
import { cancelBusinessCompleteWorkOrder, selectWorkOrderCancelBusinessCompleteConfig } from '@/lib/sapWorkOrderCancelBusinessComplete';
import { techCancelWorkOrder, selectWorkOrderTechCancelConfig } from '@/lib/sapWorkOrderTechCancel';
import { showWorkOrderActionAlert as showNotificationActionAlert } from '@/lib/workOrderFeedback';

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
  const { isReadOnly, hasAccess } = useRole();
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
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
  const [releaseAvailable, setReleaseAvailable] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [techCompleteAvailable, setTechCompleteAvailable] = useState(false);
  const [techCompleting, setTechCompleting] = useState(false);
  const [techCompleteTarget, setTechCompleteTarget] = useState<{ orderNumber: string; notificationNumber: string } | null>(null);
  const techSubmitting = useRef(false);
  const [businessCompleteAvailable, setBusinessCompleteAvailable] = useState(false);
  const [businessCompleting, setBusinessCompleting] = useState(false);
  const [cancelBusinessAvailable, setCancelBusinessAvailable] = useState(false);
  const [cancellingBusiness, setCancellingBusiness] = useState(false);
  const [techCancelAvailable, setTechCancelAvailable] = useState(false);
  const [techCancelling, setTechCancelling] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()])
      .then(() => {
        if (!active) return;
        setReleaseAvailable(Boolean(selectWorkOrderReleaseConfig(getActiveConfigs('POST'), getActiveSapSystem())));
        setTechCompleteAvailable(Boolean(selectWorkOrderTechCompleteConfig(getActiveConfigs('PUT'), getActiveSapSystem())));
        setBusinessCompleteAvailable(Boolean(selectWorkOrderBusinessCompleteConfig(getActiveConfigs('POST'), getActiveSapSystem())));
        setCancelBusinessAvailable(Boolean(selectWorkOrderCancelBusinessCompleteConfig(getActiveConfigs('PUT'), getActiveSapSystem())));
        setTechCancelAvailable(Boolean(selectWorkOrderTechCancelConfig(getActiveConfigs('PUT'), getActiveSapSystem())));
      })
      .catch(() => { if (active) { setReleaseAvailable(false); setTechCompleteAvailable(false); setBusinessCompleteAvailable(false); setCancelBusinessAvailable(false); setTechCancelAvailable(false); } });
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
      const message = workOrderMessage(err instanceof Error ? err.message : 'Failed to fetch work orders from SAP');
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

  const openTechComplete = useCallback(() => {
    const order = selectedOrder?.trim();
    const selected = sapWorkOrders.find(row => row.OrderNumber === order);
    if (!selected || techSubmitting.current) return;
    const notificationNumber = String(selected.SapResponse ? workOrderValueAtPath(selected.SapResponse, 'QMNUM') ?? selected.NotificationNumber : selected.NotificationNumber).trim();
    setTechCompleteTarget({ orderNumber: selected.OrderNumber, notificationNumber });
  }, [selectedOrder, sapWorkOrders]);

  const handleTechComplete = useCallback(async (reference: NotificationCompleteReference) => {
    if (!techCompleteTarget || techSubmitting.current) return;
    techSubmitting.current = true;
    setTechCompleting(true);
    try {
      const business = await technicallyCompleteWorkOrder({ ...techCompleteTarget, reference });
      let refreshMessage: string | undefined;
      try {
        await fetchWorkOrders();
      } catch {
        refreshMessage = 'The action was sent, but refreshing the work order list failed. Use Refresh to reload.';
      }
      setTechCompleteTarget(null);
      // Let the Radix dialog and its focus trap finish before opening the SAP result.
      await new Promise<void>(resolve => window.setTimeout(resolve, 220));
      await showNotificationActionAlert({ success: business.success && !business.failed, message: business.message, data: business, refreshMessage });
    } catch (err) {
      setTechCompleteTarget(null);
      // Let the Radix dialog and its focus trap finish before opening the SAP result.
      await new Promise<void>(resolve => window.setTimeout(resolve, 220));
      await showNotificationActionAlert({ success: false, message: err instanceof Error ? err.message : 'Work Order Technical Completion failed', data: {} });
    } finally {
      techSubmitting.current = false;
      setTechCompleting(false);
    }
  }, [techCompleteTarget, fetchWorkOrders]);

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

  const handleTechCancel = useCallback(async () => {
    const order = selectedOrder?.trim();
    if (!order || techCancelling) return;
    const confirmation = await Swal.fire({
      title: 'Cancel TECO',
      text: `Cancel the technical completion of Work Order ${order} in SAP?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Cancel TECO',
      cancelButtonText: 'Back',
    });
    if (!confirmation.isConfirmed) return;
    setTechCancelling(true);
    try {
      const business = await techCancelWorkOrder(order);
      let refreshMessage: string | undefined;
      try {
        await fetchWorkOrders();
      } catch {
        refreshMessage = 'The action was sent, but refreshing the work order list failed. Use Refresh to reload.';
      }
      await showNotificationActionAlert({ success: business.success && !business.failed, message: business.message, data: business, refreshMessage });
    } catch (err) {
      await showNotificationActionAlert({ success: false, message: err instanceof Error ? err.message : 'Work Order TECO Cancellation failed', data: {} });
    } finally {
      setTechCancelling(false);
    }
  }, [selectedOrder, techCancelling, fetchWorkOrders]);


  useEffect(() => {
    fetchWorkOrders();
  }, [fetchWorkOrders]);

  const workOrders = sapWorkOrders;

  const displayFields = useMemo(() => {
    return buildWorkOrderDisplayFields(workOrders, displayFieldMappings);
  }, [displayFieldMappings, workOrders]);

  // Freeze columns from Select up to and including Order Description while scrolling sideways.
  const frozenLastIndex = useMemo(() => displayFields.findIndex(field => {
    const key = String(field.sapParameter || '').replace(/\[\]$/g, '').split('.').pop()?.toUpperCase() || '';
    return key === 'KTEXT' || /description/i.test(String(field.uiFieldName || ''));
  }), [displayFields]);
  const headRefs = useRef<(HTMLTableCellElement | null)[]>([]);
  const [frozenLefts, setFrozenLefts] = useState<number[]>([]);
  useLayoutEffect(() => {
    const measure = () => {
      const lefts: number[] = [];
      let acc = 0;
      for (let i = 0; i <= frozenLastIndex + 1; i++) {
        lefts.push(acc);
        acc += headRefs.current[i]?.offsetWidth || 0;
      }
      setFrozenLefts(prev => (prev.length === lefts.length && prev.every((v, i) => v === lefts[i]) ? prev : lefts));
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    headRefs.current.slice(0, frozenLastIndex + 2).forEach(el => el && ro?.observe(el));
    return () => ro?.disconnect();
  });
  // col: -1 = Select column, otherwise displayFields index
  const frozenCell = (col: number, head: boolean) => {
    const pos = col + 1;
    if (col > frozenLastIndex) return { className: '', style: undefined };
    const last = col === frozenLastIndex || (frozenLastIndex < 0 && col === -1);
    return {
      className: `sticky ${head ? 'top-0 z-30 bg-card' : 'z-10 bg-card group-hover:bg-muted'}${last ? ' shadow-[inset_-1px_0_0_hsl(var(--border))]' : ''}`,
      style: { left: frozenLefts[pos] ?? 0 },
    };
  };

  const filtered = workOrders.filter(wo => {
    const matchSearch = wo.Description.toLowerCase().includes(search.toLowerCase()) || wo.OrderNumber.includes(search);
    const matchStatus = statusFilter === 'all' || wo.Status === statusFilter;
    const matchPriority = priorityFilter === 'all' || wo.Priority === priorityFilter;
    const matchOrderType = orderTypeFilter === 'all' || wo.OrderType === orderTypeFilter;
    const matchPlant = plantFilter === 'all' || wo.PlanningPlant === plantFilter;
    const matchEquipment = equipmentFilter === 'all' || wo.Equipment === equipmentFilter;
    const matchFuncLoc = funcLocFilter === 'all' || wo.FunctionalLocation === funcLocFilter;
    const matchDate = matchesCreatedDateRange(wo.CreatedDate, dateFrom, dateTo);
    return matchDate && matchSearch && matchStatus && matchPriority && matchOrderType && matchPlant && matchEquipment && matchFuncLoc;
  });

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setOrderTypeFilter('all');
    setPlantFilter('all');
    setEquipmentFilter('all');
    setFuncLocFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  const hasActiveFilters = search || statusFilter !== 'all' || priorityFilter !== 'all' || orderTypeFilter !== 'all' || plantFilter !== 'all' || equipmentFilter !== 'all' || funcLocFilter !== 'all' || dateFrom || dateTo;

  const orderTypes = useMemo(() => workOrderActionTypeOptions(workOrders.map(wo => wo.OrderType)), [workOrders]);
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
        <Button variant="info" size="sm" className="h-7 px-2.5 text-[13px]" onClick={fetchWorkOrders} disabled={loading}>
          {loading ? <RingSpinner className="h-4 w-4 mr-1 " /> : <RefreshCw className="h-4 w-4 mr-1" />} Refresh
        </Button>
      </PageHeader>

      {/* Filters */}
      <Card className="glass-card">
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Filter list</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search by order number or description..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
                </div>
                {hasActiveFilters && (
                  <Button variant="warning" size="sm" onClick={resetFilters} className="text-xs shrink-0 h-10">
                    <RotateCcw className="h-3 w-3 mr-1" /> Reset
                  </Button>
                )}
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="wo-date-from" className="text-xs font-medium text-muted-foreground">From date</label>
              <Input id="wo-date-from" type="date" value={dateFrom} max={dateTo || undefined} onChange={(e) => setDateFrom(e.target.value)} className="text-xs" />
            </div>
            <div className="space-y-1">
              <label htmlFor="wo-date-to" className="text-xs font-medium text-muted-foreground">To date</label>
              <Input id="wo-date-to" type="date" value={dateTo} min={dateFrom || undefined} onChange={(e) => setDateTo(e.target.value)} className="text-xs" />
            </div>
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
                {orderTypes.map(t => <SelectItem key={t} value={t}>{workOrderTypeFilterLabel(t)}</SelectItem>)}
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


      {/* Selected Order Toolbar */}
      <Card className="glass-card" aria-label="Selected work order">
        <CardContent className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 p-4">
          <div className="shrink-0 sm:flex-1">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Selected Work Order</p>
            <p className="text-sm font-medium font-mono text-primary whitespace-nowrap">{selectedOrder ?? 'None selected'}</p>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-3">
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
                  variant="success"
                  size="sm"
                  aria-label="Release selected work order"
                  onClick={handleRelease}
                >
                  {releasing ? <RingSpinner className="h-3.5 w-3.5 mr-1 " /> : <Play className="h-3.5 w-3.5 mr-1" />} Release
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
                  variant="teal"
                  size="sm"
                  aria-label="Technically complete selected work order"
                  onClick={openTechComplete}
                >
                  {techCompleting ? <RingSpinner className="h-3.5 w-3.5 mr-1 " /> : <CheckCircle className="h-3.5 w-3.5 mr-1" />} Technical Completion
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
                  variant="violet"
                  size="sm"
                  aria-label="Business complete selected work order"
                  onClick={handleBusinessComplete}
                >
                  {businessCompleting ? <RingSpinner className="h-3.5 w-3.5 mr-1 " /> : <CheckCircle className="h-3.5 w-3.5 mr-1" />} Business Completion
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
                  variant="warning"
                  size="sm"
                  aria-label="Cancel business completion of selected work order"
                  onClick={handleCancelBusinessComplete}
                >
                  {cancellingBusiness ? <RingSpinner className="h-3.5 w-3.5 mr-1 " /> : <XCircle className="h-3.5 w-3.5 mr-1" />} Cancel Business Completion
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {!cancelBusinessAvailable ? 'SAP action is not connected' : !selectedOrder ? 'Select a work order first' : 'Cancel the business completion of the selected work order in SAP'}
            </TooltipContent>
          </UITooltip>
          <UITooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0}>
                <Button
                  disabled={!selectedOrder || !techCancelAvailable || techCancelling}
                  variant="warning"
                  size="sm"
                  aria-label="Cancel TECO of selected work order"
                  onClick={handleTechCancel}
                >
                  {techCancelling ? <RingSpinner className="h-3.5 w-3.5 mr-1 " /> : <XCircle className="h-3.5 w-3.5 mr-1" />} Cancel TECO
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {!techCancelAvailable ? 'SAP action is not connected' : !selectedOrder ? 'Select a work order first' : 'Cancel the technical completion of the selected work order in SAP'}
            </TooltipContent>
          </UITooltip>
          </div>
        </CardContent>
      </Card>

      {/* Grid */}
      <Card className="glass-card">
        <CardContent className="p-0 [&>div]:max-h-[65vh] [&>div]:min-h-[320px]">
          <Table className="work-order-actions-table">
            <TableHeader className="sticky top-0 z-20 bg-card [&_th]:sticky [&_th]:top-0 [&_th]:bg-card [&_th]:shadow-[inset_0_-1px_0_hsl(var(--border))]">
                <TableRow>
                <TableHead ref={el => { headRefs.current[0] = el; }} style={frozenCell(-1, true).style} className={`w-12 text-[10px] uppercase ${frozenCell(-1, true).className}`}>Select</TableHead>
                {displayFields.map((field, fi) => (
                  <TableHead key={field.sapParameter} ref={el => { headRefs.current[fi + 1] = el; }} style={frozenCell(fi, true).style} className={`text-[10px] uppercase whitespace-nowrap ${frozenCell(fi, true).className}`}>
                    {displayFieldLabel(field.uiFieldName || field.sapParameter)}
                  </TableHead>
                ))}
                <TableHead className="w-24"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={displayFields.length + 2} className="text-center text-sm text-muted-foreground py-10">
                    <span className="inline-flex items-center gap-2"><RingSpinner className="h-4 w-4 " /> Loading work orders from SAP…</span>
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={displayFields.length + 2} className="py-10">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <AlertTriangle className="h-6 w-6 text-destructive" />
                      <p className="text-sm text-destructive max-w-xl break-words">{error}</p>
                      <Button variant="info" size="sm" onClick={fetchWorkOrders}><RefreshCw className="h-4 w-4 mr-1" /> Retry</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={displayFields.length + 2} className="text-center text-sm text-muted-foreground py-8">
                    {workOrders.length ? 'No work orders match the selected filters.' : 'SAP returned no work orders.'}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((wo) => {
                  const openChangeWorkOrder = () => setSelectedOrder(wo.OrderNumber);
                  return (
                  <TableRow key={wo.OrderNumber} onClick={openChangeWorkOrder} className="group cursor-pointer hover:bg-muted/50">
                    <TableCell style={frozenCell(-1, false).style} className={`w-12 ${frozenCell(-1, false).className}`} onClick={event => event.stopPropagation()}>
                      <Checkbox aria-label={`Select work order ${wo.OrderNumber}`} checked={selectedOrder === wo.OrderNumber} onCheckedChange={checked => setSelectedOrder(checked === true ? wo.OrderNumber : null)} />
                    </TableCell>
                     {displayFields.map((field, fi) => {
                       const fz = frozenCell(fi, false);
                       const path = String(field.sapParameter || '');
                       const pathKey = path.replace(/\[\]$/g, '').split('.').pop()?.toUpperCase() || '';
                       const value = displayValueForWorkOrder(wo, path);
                       if (pathKey === 'AUFNR') {
                         return (
                           <TableCell key={path} style={fz.style} className={`font-mono text-xs font-medium text-primary whitespace-nowrap ${fz.className}`}>
                             <button type="button" onClick={(event) => { event.stopPropagation(); openChangeWorkOrder(); }} className="hover:underline">
                               {wo.OrderNumber}
                             </button>
                           </TableCell>
                         );
                       }
                       if (pathKey === 'STATUS') return <TableCell key={path} style={fz.style} className={fz.className}><StatusBadge status={wo.Status} /></TableCell>;
                       if (pathKey === 'PRIOK' && ['1', '2', '3', '4'].includes(String(value ?? ''))) {
                         return <TableCell key={path} style={fz.style} className={fz.className}><PriorityBadge priority={wo.Priority} /></TableCell>;
                       }
                       const displayed = formatWorkOrderDisplayValue(value);
                       const complex = value !== null && typeof value === 'object';
                       return <TableCell key={path} style={fz.style} className={`${complex ? 'text-xs min-w-[220px] max-w-[360px] whitespace-normal break-words' : 'text-xs whitespace-nowrap'} ${fz.className}`} title={displayed}>{displayed}</TableCell>;
                     })}
                    <TableCell className="whitespace-nowrap" onClick={event => event.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" title="Display" aria-label={`Display work order ${wo.OrderNumber}`} onClick={() => navigate(`/work-orders/${encodeURIComponent(wo.OrderNumber)}/display`)}><Eye className="h-3.5 w-3.5" /></Button>
                        {hasAccess('/work-orders/edit') && <Button variant="ghost" size="icon" className="h-7 w-7" title="Change" aria-label={`Change work order ${wo.OrderNumber}`} onClick={() => navigate(`/work-orders/${encodeURIComponent(wo.OrderNumber)}`)}><Pencil className="h-3.5 w-3.5" /></Button>}
                      </div>
                    </TableCell>
                  </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <WorkOrderTechCompleteDialog
        open={Boolean(techCompleteTarget)}
        orderNumber={techCompleteTarget?.orderNumber || ''}
        notificationNumber={techCompleteTarget?.notificationNumber || ''}
        busy={techCompleting}
        onCancel={() => { if (!techSubmitting.current) setTechCompleteTarget(null); }}
        onConfirm={reference => { void handleTechComplete(reference); }}
      />
    </div>
  );
};

export default WorkOrders;

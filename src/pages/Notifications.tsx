import { hasWorkOrder } from '@/lib/notificationHasWorkOrder';
import { RingSpinner } from '@/components/shared/RingSpinner';
import { useState, useMemo, useEffect, useCallback, useRef, useLayoutEffect } from 'react';
import { createSingleFlight, type SapReadDiagnostic } from '@/lib/sapReadDiagnostics';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader, PriorityBadge, NotifStatusBadge } from '@/components/shared/StatusBadges';
import { Plus, Search, RotateCcw, RefreshCw, Pencil, AlertTriangle, Eye, Wrench, PanelRightOpen } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { humanizeSapField, displayFieldLabel } from '@/lib/sapFieldLabels';
import { isNotificationConversionField, workOrderPrefillFromNotification } from '@/lib/notificationToWorkOrder';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { toast } from 'sonner';
import { useRole } from '@/lib/roles';
import type { Notification } from '@/types/sap';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { NotificationActionToolbar } from '@/components/shared/NotificationActionToolbar';
import {
  buildNotificationDisplayFields,
  fetchNotificationDisplayData,
  formatNotificationDisplayValue,
  notificationFieldLabel,
  notificationValueAtPath,
  stripLeadingZeros,
  type SapNotification,
  type NotificationDisplayData,
} from '@/lib/sapNotifications';
import type { SapFieldMapping } from '@/lib/sapConfig';
import { callPostponeNotification, selectNotificationPostponeConfig } from '@/lib/sapNotificationPostpone';
import { callSetNotificationDeletionFlag, selectNotificationDeletionFlagConfig } from '@/lib/sapNotificationDeletionFlag';
import { callResetNotificationDeletionFlag, selectNotificationResetDeletionFlagConfig } from '@/lib/sapNotificationResetDeletionFlag';
import { callPutNotificationInProcess, getNotificationPutInProcessConfigs, selectNotificationPutInProcessConfig } from '@/lib/sapNotificationPutInProcess';
import { callCompleteNotification, selectNotificationCompleteConfig } from '@/lib/sapNotificationComplete';
import { notificationTaskSortNumber } from '@/lib/sapNotificationTaskComplete';
import { newestNotificationsFirst, notificationActionTypeOptions, notificationTypeFilterLabel } from '@/lib/notificationListPresentation';


const statusColors: Record<string, string> = {
  ORNO: 'hsl(var(--primary))',
  OSNO: 'hsl(var(--warning, 38 92% 50%))',
  NOCO: 'hsl(var(--success, 142 71% 45%))',
  NOPR: 'hsl(var(--info, 217 91% 60%))',
  NOPO: 'hsl(var(--muted-foreground))',
};
const statusLabels: Record<string, string> = { ORNO: 'Order Assigned', OSNO: 'Outstanding', NOCO: 'Completed', NOPR: 'In Process', NOPO: 'Postponed' };
const priorityColors = ['hsl(var(--destructive))', 'hsl(var(--warning, 38 92% 50%))', 'hsl(var(--primary))', 'hsl(var(--muted-foreground))'];
const priorityLabels: Record<string, string> = { '1': 'Very High', '2': 'High', '3': 'Medium', '4': 'Low' };

/** Maint Act remains in SapResponse for conversion, but is not a Notification Actions column. */
const isMaintActField = (field: SapFieldMapping): boolean => {
  const normalize = (value: unknown) => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = String(field.sapParameter || '').replace(/\[\]$/g, '');
  const leaf = path.split('.').pop() || path;
  const key = normalize(leaf);
  const label = normalize(displayFieldLabel(field.uiFieldName || ''));
  return key === 'maintact' || key === 'mainact' || label === 'maintact' || label === 'mainact';
};

/* SAP response parsing + technical-key mapping lives in @/lib/sapNotifications */


const Notifications = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isReadOnly, hasAccess } = useRole();
  const [searchParams, setSearchParams] = useSearchParams();
  const routeState = (location.state as { newNotification?: Notification; creationMessage?: string; createdNotificationNumber?: string } | null) ?? null;
  const newNotifNumber = searchParams.get('new');

  const [notifications, setNotifications] = useState<SapNotification[]>([]);
  const [displayFieldMappings, setDisplayFieldMappings] = useState<SapFieldMapping[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [readDiagnostic, setReadDiagnostic] = useState<SapReadDiagnostic>();
  const readFlight = useRef(createSingleFlight<NotificationDisplayData>());
  const readSequence = useRef(0);
  const [highlightId, setHighlightId] = useState<string | null>(newNotifNumber || routeState?.newNotification?.NotificationNumber || null);
  const [creationMessage, setCreationMessage] = useState(routeState?.creationMessage || '');
  const [createdNotificationNumber] = useState(routeState?.createdNotificationNumber || '');
  const [creationReadbackMessage, setCreationReadbackMessage] = useState('');
  const [pendingNewNotification, setPendingNewNotification] = useState<Notification | undefined>(routeState?.newNotification);
  const [arrayViewer, setArrayViewer] = useState<{ title: string; value: unknown[]; notificationNumber: string; taskMode: boolean; path: string } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedTaskState, setSelectedTaskState] = useState<{ id: string; row: number } | undefined>();
  const selectedTask = selectedTaskState?.id;
  const setSelectedTask = (_: undefined) => setSelectedTaskState(undefined);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [plantFilter, setPlantFilter] = useState<string>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('all');
  const [funcLocFilter, setFuncLocFilter] = useState<string>('all');
  const [dateFromFilter, setDateFromFilter] = useState<string>('');
  const [dateToFilter, setDateToFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;

  const fetchNotifications = useCallback(async () => {
    const sequence = ++readSequence.current;
    setLoading(true);
    setError('');
    setReadDiagnostic(undefined);
    try {
      const displayData = await readFlight.current(() => fetchNotificationDisplayData(setReadDiagnostic));
      if (sequence !== readSequence.current) return { success: false, message: 'A newer Notification refresh replaced this request.', rows: [] as SapNotification[] };
      let rows = newestNotificationsFirst(displayData.rows);
      setDisplayFieldMappings(displayData.fields);

      // Keep a just-created notification pinned on top until SAP indexes it.
      const pendingNumber = newNotifNumber || pendingNewNotification?.NotificationNumber || '';
      if (pendingNumber) {
        const idx = rows.findIndex(n => stripLeadingZeros(n.NotificationNumber) === stripLeadingZeros(pendingNumber));
        if (idx >= 0) {
          const [sapItem] = rows.splice(idx, 1);
          rows = [sapItem, ...rows];
        } else if (pendingNewNotification) {
          rows = [pendingNewNotification as SapNotification, ...rows];
        }
      }

      setNotifications(rows);
      if (createdNotificationNumber) {
        const found = rows.some(row => stripLeadingZeros(row.NotificationNumber) === stripLeadingZeros(createdNotificationNumber));
        setCreationReadbackMessage(found ? '' : `SAP confirmed notification ${createdNotificationNumber}, but it is not yet visible in the SAP list. Refresh to check again.`);
      }
      // The visible list confirms loading; do not compete with the operation
      // confirmation carried from Create/Change. Read failures still alert.
      return { success: true, message: '', rows };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load notifications from SAP';
      if (sequence !== readSequence.current) return { success: false, message, rows: [] as SapNotification[] };
      console.error('Error fetching notifications:', err);
      setNotifications(pendingNewNotification ? [pendingNewNotification as SapNotification] : []);
      setError(message);
      if (createdNotificationNumber) setCreationReadbackMessage(`SAP confirmed notification ${createdNotificationNumber}, but its list readback failed. Refresh to check again.`);
      toast.error(message);
      return { success: false, message, rows: [] as SapNotification[] };
    } finally {
      if (sequence === readSequence.current) setLoading(false);
    }
  }, [newNotifNumber, pendingNewNotification, createdNotificationNumber]);


  useEffect(() => {
    fetchNotifications();
    return () => { readSequence.current += 1; };
  }, [fetchNotifications]);

  useEffect(() => {
    if (routeState?.newNotification) {
      setPendingNewNotification(routeState.newNotification);
      setHighlightId(routeState.newNotification.NotificationNumber || null);
    }

    if (routeState?.creationMessage) {
      setCreationMessage(routeState.creationMessage);
    }

    if (routeState?.newNotification || routeState?.creationMessage) {
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    }
  }, [routeState, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!creationMessage) return;
    toast.success(creationMessage, { duration: 8000 });
    const t = setTimeout(() => setCreationMessage(''), 8000);
    return () => clearTimeout(t);
  }, [creationMessage]);

  // Clear the "new" highlight and URL param after 8s
  useEffect(() => {
    if (!highlightId) return;
    const t = setTimeout(() => {
      setHighlightId(null);
      if (searchParams.get('new')) {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('new');
        setSearchParams(nextParams, { replace: true });
      }
    }, 8000);
    return () => clearTimeout(t);
  }, [highlightId, searchParams, setSearchParams]);

  // Compute filter options from current data
  const notifTypes = useMemo(() => notificationActionTypeOptions(notifications.map(n => n.NotificationType)), [notifications]);
  const plants = useMemo(() => [...new Set(notifications.map(n => n.Plant))].filter(Boolean), [notifications]);
  const equipments = useMemo(() => [...new Set(notifications.map(n => n.Equipment))].filter(Boolean), [notifications]);
  const funcLocations = useMemo(() => [...new Set(notifications.map(n => n.FunctionalLocation))].filter(Boolean), [notifications]);

  const filtered = notifications.filter(n => {
    const matchSearch = n.Description.toLowerCase().includes(search.toLowerCase()) || n.NotificationNumber.includes(search);
    const matchStatus = statusFilter === 'all' || n.Status === statusFilter;
    const matchPriority = priorityFilter === 'all' || n.Priority === priorityFilter;
    const matchType = typeFilter === 'all' || n.NotificationType === typeFilter;
    const matchPlant = plantFilter === 'all' || n.Plant === plantFilter;
    const matchEquipment = equipmentFilter === 'all' || n.Equipment === equipmentFilter;
    const matchFuncLoc = funcLocFilter === 'all' || n.FunctionalLocation === funcLocFilter;
    // QMDAT range — compare ISO date strings (YYYY-MM-DD). Skip rows missing a date when a range is set.
    const reportedISO = (n.ReportedDate || '').slice(0, 10);
    const matchDateFrom = !dateFromFilter || (reportedISO && reportedISO >= dateFromFilter);
    const matchDateTo = !dateToFilter || (reportedISO && reportedISO <= dateToFilter);
    return matchSearch && matchStatus && matchPriority && matchType && matchPlant && matchEquipment && matchFuncLoc && matchDateFrom && matchDateTo;
  });

  // Reset page when filters change
  useEffect(() => { setCurrentPage(1); }, [search, statusFilter, priorityFilter, typeFilter, plantFilter, equipmentFilter, funcLocFilter, dateFromFilter, dateToFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginatedData = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const displayFields = useMemo(() => {
    const fields = buildNotificationDisplayFields(notifications, displayFieldMappings).filter(field => !isMaintActField(field) && !isNotificationConversionField(String(field.sapParameter || ''), displayFieldLabel(field.uiFieldName || '')));
    // Display-only column order (matches the requested layout); unlisted SAP columns keep SAP order after these.
    const ORDER: string[][] = [
      ['notificationtype', 'qmart'],
      ['notificationno', 'notificationnumber', 'qmnum'],
      ['shorttext', 'qmtxt'],
      ['notificationstatus', 'status'],
      ['dateofnotification', 'notificationdate', 'qmdat'],
      ['equipmentnumber', 'equipment', 'equnr'],
      ['functionallocation', 'tplnr'],
      ['priority', 'priok'],
      ['createdby', 'ernam'],
      ['maintenanceplant', 'iwerk', 'swerk'],
      ['ordernumber', 'aufnr'],
      ['ordertype', 'auart'],
    ];
    const norm = (v: unknown) => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const rank = (f: typeof fields[number]) => {
      const label = norm(displayFieldLabel(f.uiFieldName || String(f.sapParameter || '')));
      const key = norm(f.sapParameter);
      let i = ORDER.findIndex(a => a.includes(label));
      if (i < 0) i = ORDER.findIndex(a => a.includes(key));
      return i < 0 ? ORDER.length : i;
    };
    return fields.map((f, i) => ({ f, i, r: rank(f) })).sort((a, b) => a.r - b.r || a.i - b.i).map(x => x.f);
  }, [notifications, displayFieldMappings]);
  const tableColumnCount = displayFields.length + 1;
  // Freeze columns from Select up to and including Short Text while scrolling sideways.
  const frozenLastIndex = useMemo(() => displayFields.findIndex(field => {
    const key = String(field.sapParameter || '').replace(/\[\]$/g, '').split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
    const label = displayFieldLabel(field.uiFieldName || String(field.sapParameter || '')).toLowerCase().replace(/[^a-z0-9]/g, '');
    return key === 'qmtxt' || key === 'shorttext' || label === 'shorttext';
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
    if (col > frozenLastIndex) return { className: '', style: undefined };
    const last = col === frozenLastIndex || (frozenLastIndex < 0 && col === -1);
    return {
      className: `sticky ${head ? 'top-0 z-30' : 'z-10'}${last ? ' shadow-[inset_-1px_0_0_hsl(var(--border))]' : ''}`,
      style: { left: frozenLefts[col + 1] ?? 0 },
    };
  };
  const [drawerRow, setDrawerRow] = useState<SapNotification | null>(null);
  const convertToWorkOrder = (n: SapNotification) => navigate('/work-orders/create', { state: { fromNotification: workOrderPrefillFromNotification(n), returnTo: '/notifications' } });
  const shortNum = (v: string) => (v || '').replace(/^0+/, '') || v;
  const selectedNotification = !loading && !error ? paginatedData.find(row => row.NotificationNumber === selectedId && row.SapResponse) : undefined;
  const visibleSelectionId = selectedNotification?.NotificationNumber;
  const selectedDisplayNumber = selectedNotification ? shortNum(selectedNotification.NotificationNumber) : '';
  useEffect(() => {
    if (!visibleSelectionId) setSelectedId(null);
  }, [visibleSelectionId]);

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setTypeFilter('all');
    setPlantFilter('all');
    setEquipmentFilter('all');
    setFuncLocFilter('all');
    setDateFromFilter('');
    setDateToFilter('');
    setCurrentPage(1);
  };

  const hasActiveFilters = search || statusFilter !== 'all' || priorityFilter !== 'all' || typeFilter !== 'all' || plantFilter !== 'all' || equipmentFilter !== 'all' || funcLocFilter !== 'all' || dateFromFilter || dateToFilter;

  const statusData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(n => { counts[n.Status] = (counts[n.Status] || 0) + 1; });
    return Object.entries(counts).map(([status, count]) => ({
      name: statusLabels[status] || status, count, fill: statusColors[status] || 'hsl(var(--primary))',
    }));
  }, [filtered]);

  const priorityData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(n => { counts[n.Priority] = (counts[n.Priority] || 0) + 1; });
    return Object.entries(counts)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([p, count]) => ({
        name: priorityLabels[p] || p, count, fill: priorityColors[Number(p) - 1] || 'hsl(var(--primary))',
      }));
  }, [filtered]);

  const typeData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(n => { counts[n.NotificationType] = (counts[n.NotificationType] || 0) + 1; });
    return Object.entries(counts).map(([type, count]) => ({ name: type, count, fill: 'hsl(var(--primary))' }));
  }, [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description={
          loading
            ? 'Loading notifications from SAP…'
            : error
              ? 'Unable to load notifications from SAP'
              : `${notifications.length} notification${notifications.length === 1 ? '' : 's'} loaded`
        }

      >
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchNotifications} disabled={loading}>
            {loading ? <RingSpinner className="h-4 w-4 " /> : <RefreshCw className="h-4 w-4" />}
            <span className="ml-1 hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </PageHeader>

      {creationMessage && (
        <Card className="glass-card border-l-4 border-l-success">
          <CardContent className="p-4">
            <p className="text-sm font-medium text-success">{creationMessage}</p>
          </CardContent>
        </Card>
      )}

      {createdNotificationNumber && (
        <p role="status" className="text-sm text-muted-foreground">
          Notification {createdNotificationNumber}
          {creationReadbackMessage ? ` — ${creationReadbackMessage}` : ''}
        </p>
      )}

      {/* Filters */}
      <Card className="glass-card">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="relative min-w-0 sm:flex-[2]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by notification number or description..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9" />
            </div>
            <div className="flex min-w-0 flex-col gap-1 sm:flex-1">
              <label htmlFor="notification-date-from" className="text-[10px] uppercase tracking-wider text-muted-foreground">Notif. Date From</label>
              <Input id="notification-date-from" type="date" value={dateFromFilter} onChange={(e) => setDateFromFilter(e.target.value)} className="text-xs h-9 min-w-0" max={dateToFilter || undefined} />
            </div>
            <div className="flex min-w-0 flex-col gap-1 sm:flex-1">
              <label htmlFor="notification-date-to" className="text-[10px] uppercase tracking-wider text-muted-foreground">Notif. Date To</label>
              <Input id="notification-date-to" type="date" value={dateToFilter} onChange={(e) => setDateToFilter(e.target.value)} className="text-xs h-9 min-w-0" min={dateFromFilter || undefined} />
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
                <SelectItem value="ORNO">Order Assigned</SelectItem>
                <SelectItem value="OSNO">Outstanding</SelectItem>
                <SelectItem value="NOCO">Completed</SelectItem>
                <SelectItem value="NOPR">In Process</SelectItem>
                <SelectItem value="NOPO">Postponed</SelectItem>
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
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Notif. Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {notifTypes.map(t => <SelectItem key={t} value={t}>{notificationTypeFilterLabel(t)}</SelectItem>)}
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
        {(['OSNO', 'NOPR', 'NOCO', 'ORNO', 'NOPO'] as const).map(code => {
          const count = filtered.filter(n => n.Status === code).length;
          return (
            <Card key={code} className="glass-card">
              <CardContent className="p-3">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{statusLabels[code]}</p>
                <p className="text-2xl font-bold" style={{ color: statusColors[code] }}>{count}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Grid */}
      <Card className="glass-card">
        <NotificationActionToolbar
          notificationNumber={selectedNotification?.NotificationNumber}
          description={selectedNotification?.Description}
          status={selectedNotification?.Status}
          disabled={isReadOnly || loading || Boolean(error)}
          onClear={() => setSelectedId(null)}
          onComplete={async (number, _apiId, reference) => {
            if (isReadOnly || loading || error || number !== selectedNotification?.NotificationNumber) throw new Error('Select an available SAP notification first.');
            const config = selectNotificationCompleteConfig();
            if (!config) throw new Error('Configure an active Notification PUT API for Complete in API Settings.');
            const result = await callCompleteNotification(config, number, reference);
            if (!result.success) {
              return result;
            }
            const refresh = await fetchNotifications();
            return { ...result, refreshMessage: refresh.success ? undefined : `SAP confirmed completion, but the table could not be refreshed: ${refresh.message}` };
          }}
          getNotificationReleaseApis={() => getNotificationPutInProcessConfigs().map(({ id, name, system }) => ({ id, name, system }))}
          onPutInProcess={async (number, apiId) => {
            if (isReadOnly || loading || error || number !== selectedNotification?.NotificationNumber) throw new Error('Select an available SAP notification first.');
            const config = selectNotificationPutInProcessConfig(undefined, apiId);
            if (!config) throw new Error('Configure an active Notification PUT API for Put in Process in API Settings.');
            const result = await callPutNotificationInProcess(config, number);
            if (!result.success) {
              return result;
            }
            const refresh = await fetchNotifications();
            return { ...result, refreshMessage: refresh.success ? undefined : `SAP confirmed Put in Process, but the table could not be refreshed: ${refresh.message}` };
          }}
          onPostpone={async number => {
            if (isReadOnly || loading || error || number !== selectedNotification?.NotificationNumber) throw new Error('Select an available SAP notification first.');
            const config = selectNotificationPostponeConfig();
            if (!config) throw new Error('Configure an active Notification PUT API in API Settings before postponing.');
            const result = await callPostponeNotification(config, number);
            if (result.success) {
                await fetchNotifications();
            }
            return result;
          }}
          onSetDeletionFlag={async number => {
            if (isReadOnly || loading || error || number !== selectedNotification?.NotificationNumber) throw new Error('Select an available SAP notification first.');
            const config = selectNotificationDeletionFlagConfig();
            if (!config) throw new Error('Configure an active Notification PUT API for Set Deletion Flag in API Settings.');
            const result = await callSetNotificationDeletionFlag(config, number);
            if (!result.success) {
              return result;
            }
            const refresh = await fetchNotifications();
            return { ...result, refreshMessage: refresh.success ? undefined : `SAP confirmed the deletion flag, but the table could not be refreshed: ${refresh.message}` };
          }}
          onResetDeletionFlag={async number => {
            if (isReadOnly || loading || error || number !== selectedNotification?.NotificationNumber) throw new Error('Select an available SAP notification first.');
            const config = selectNotificationResetDeletionFlagConfig();
            if (!config) throw new Error('Configure an active Notification PUT API for Reset Deletion Flag in API Settings.');
            const result = await callResetNotificationDeletionFlag(config, number);
            if (!result.success) {
              return result;
            }
            const refresh = await fetchNotifications();
            return { ...result, refreshMessage: refresh.success ? undefined : `SAP confirmed the deletion flag reset, but the table could not be refreshed: ${refresh.message}` };
          }}
        />
        <div className="flex flex-col gap-2 border-b border-border bg-muted/20 px-4 py-3 sm:flex-row sm:items-center" role="group" aria-label="Quick Actions">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:w-28 sm:shrink-0">Quick Actions</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="h-8 px-2.5 text-[11px]" disabled={!selectedNotification} title="Display" aria-label={`Display notification ${selectedDisplayNumber}`} onClick={() => selectedNotification && navigate(`/notifications/${selectedNotification.NotificationNumber}/display`)}><Eye className="h-3.5 w-3.5 mr-1" /> Display</Button>
            {hasAccess('/notifications/edit') && <Button variant="outline" size="sm" className="h-8 px-2.5 text-[11px]" disabled={!selectedNotification} title="Change" aria-label={`Change notification ${selectedDisplayNumber}`} onClick={() => selectedNotification && navigate(`/notifications/${selectedNotification.NotificationNumber}`)}><Pencil className="h-3.5 w-3.5 mr-1" /> Change</Button>}
            {hasAccess('/work-orders/create') && <Button variant="outline" size="sm" className="h-8 px-2.5 text-[11px]" disabled={!selectedNotification || hasWorkOrder(selectedNotification)} title={selectedNotification && hasWorkOrder(selectedNotification) ? `Work order already created: ${selectedNotification.OrderNumber}` : 'Convert to Work Order'} onClick={() => selectedNotification && convertToWorkOrder(selectedNotification)}><Wrench className="h-3.5 w-3.5 mr-1" /> Work Order</Button>}
            <Button variant="outline" size="sm" className="h-8 px-2.5 text-[11px]" disabled={!selectedNotification} title="More actions" aria-label={`Open quick actions for ${selectedDisplayNumber}`} onClick={() => selectedNotification && setDrawerRow(selectedNotification)}><PanelRightOpen className="h-3.5 w-3.5 mr-1" /> More</Button>
          </div>
        </div>
        <CardContent className="p-0 [&>div]:max-h-[65vh] [&>div]:min-h-[320px]">
          <Table className="notification-actions-table">
            <TableHeader className="sticky top-0 z-20 [&_th]:sticky [&_th]:top-0 [&_th]:shadow-[inset_0_-1px_0_hsl(var(--border))]">
              <TableRow>
                <TableHead ref={el => { headRefs.current[0] = el; }} style={frozenCell(-1, true).style} className={`w-12 text-[10px] uppercase ${frozenCell(-1, true).className}`}>Select</TableHead>
                {displayFields.map((field, fi) => (
                  <TableHead key={field.sapParameter} ref={el => { headRefs.current[fi + 1] = el; }} style={frozenCell(fi, true).style} className={`text-[10px] uppercase whitespace-nowrap ${frozenCell(fi, true).className}`}>
                    {displayFieldLabel(field.uiFieldName || String(field.sapParameter || ''))}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={tableColumnCount} className="text-center text-sm text-muted-foreground py-10">
                    <span className="inline-flex items-center gap-2">
                      <RingSpinner className="h-4 w-4 " /> Loading notifications from SAP…
                    </span>
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={tableColumnCount} className="py-10">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <AlertTriangle className="h-6 w-6 text-destructive" />
                      <p className="text-sm text-destructive max-w-xl break-words">{error}</p>
                      {readDiagnostic && (
                        <details className="text-xs text-muted-foreground text-left max-w-xl">
                          <summary className="cursor-pointer">Request details</summary>
                          <pre className="mt-2 whitespace-pre-wrap break-all" aria-label="Notification request details">{JSON.stringify(readDiagnostic, null, 2)}</pre>
                        </details>
                      )}
                      <Button variant="info" size="sm" onClick={fetchNotifications}>
                        <RefreshCw className="h-4 w-4 mr-1" /> Retry
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : paginatedData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={tableColumnCount} className="text-center text-sm text-muted-foreground py-8">
                    {notifications.length === 0 ? 'SAP returned no notifications.' : 'No notifications match the selected filters.'}
                  </TableCell>
                </TableRow>
              ) : (

                paginatedData.map((n) => {
                  const displayNum = (n.NotificationNumber || '').replace(/^0+/, '') || n.NotificationNumber;
                  const isNew = !!highlightId && (n.NotificationNumber === highlightId || n.NotificationNumber === highlightId.padStart(12, '0') || displayNum === highlightId);
                  return (
                    <TableRow
                      key={n.NotificationNumber}
                      aria-selected={n.NotificationNumber === visibleSelectionId}
                      className={`group cursor-pointer hover:bg-muted/50 ${n.NotificationNumber === visibleSelectionId ? 'bg-primary/10 ring-1 ring-inset ring-primary/30' : isNew ? 'bg-success/10 ring-2 ring-success/40' : ''}`}
                      onClick={() => !isReadOnly && n.SapResponse && setSelectedId(n.NotificationNumber)}
                    >
                    <TableCell style={frozenCell(-1, false).style} className={frozenCell(-1, false).className} onClick={event => event.stopPropagation()}>
                      <Checkbox aria-label={`Select notification ${n.NotificationNumber}`} checked={n.NotificationNumber === visibleSelectionId} disabled={isReadOnly || !n.SapResponse} onCheckedChange={checked => setSelectedId(checked === true ? n.NotificationNumber : null)} />
                    </TableCell>
                    {displayFields.map((field, fi) => {
                      const fz = frozenCell(fi, false);
                      const path = String(field.sapParameter || '');
                      const pathKey = path.replace(/\[\]$/g, '').toLowerCase();
                      const value = notificationValueAtPath(n.SapResponse || {}, path);
                      if (pathKey === 'notificationnumber' || pathKey === 'qmnum') {
                        return (
                          <TableCell key={path} style={fz.style} className={`font-mono text-xs font-medium text-primary whitespace-nowrap ${fz.className}`}>
                            {displayNum}
                            {isNew && <span className="ml-2 text-[9px] uppercase tracking-wider text-success font-bold">New</span>}
                          </TableCell>
                        );
                      }
                      if (pathKey === 'notificationstatus' || pathKey === 'txt04') {
                        const rawStatus = formatNotificationDisplayValue(value);
                        return (
                          <TableCell key={path} style={fz.style} className={`text-xs whitespace-nowrap ${fz.className}`}>
                            <div className="flex items-center gap-2">
                              <NotifStatusBadge status={n.Status} />
                              {rawStatus !== '—' && rawStatus.toUpperCase() !== n.Status && (
                                <span className="text-muted-foreground">{rawStatus}</span>
                              )}
                            </div>
                          </TableCell>
                        );
                      }
                      if (pathKey === 'notification.priok' || pathKey === 'priok' || pathKey === 'priority') {
                        return <TableCell key={path} style={fz.style} className={fz.className}>{String(value ?? '').trim() ? <PriorityBadge priority={n.Priority} /> : null}</TableCell>;
                      }
                      const displayedRaw = formatNotificationDisplayValue(value);
                      const displayed = displayedRaw === '—' ? '' : displayedRaw;
                      const complex = value !== null && typeof value === 'object';
                      if (complex) {
                        const arr = Array.isArray(value) ? value : [value];
                        const isEmpty = arr.length === 0 || (arr.length === 1 && (arr[0] === null || arr[0] === undefined));
                        return (
                          <TableCell key={path} style={fz.style} className={`text-xs whitespace-nowrap ${fz.className}`}>
                            {isEmpty ? null : (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-6 px-2 text-[11px]"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedTask(undefined);
                                  setArrayViewer({ title: field.uiFieldName || notificationFieldLabel(path), value: arr, notificationNumber: n.NotificationNumber, taskMode: /(^|\.)(task|tasks)$/i.test(path.replace(/\[\]$/g, '')), path });
                                }}
                              >
                                <Eye className="h-3 w-3 mr-1" /> View
                              </Button>
                            )}
                          </TableCell>
                        );
                      }
                      return (
                        <TableCell key={path} style={fz.style} className={`text-xs whitespace-nowrap ${fz.className}`}>
                          {displayed}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 border-t border-border gap-2">
              <p className="text-xs text-muted-foreground">
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
              </p>
              <div className="flex items-center gap-1 flex-wrap justify-center">
                <Button variant="outline" size="sm" className="h-7 text-xs" disabled={currentPage === 1} onClick={() => setCurrentPage(1)}>
                  First
                </Button>
                <Button variant="outline" size="sm" className="h-7 text-xs" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>
                  Prev
                </Button>
                <span className="text-xs text-muted-foreground px-2 sm:hidden">{currentPage}/{totalPages}</span>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                  .reduce<(number | 'ellipsis')[]>((acc, p, i, arr) => {
                    if (i > 0 && p - (arr[i - 1]) > 1) acc.push('ellipsis');
                    acc.push(p);
                    return acc;
                  }, [])
                  .map((p, i) =>
                    p === 'ellipsis' ? (
                      <span key={`e${i}`} className="px-1 text-xs text-muted-foreground hidden sm:inline">…</span>
                    ) : (
                      <Button key={p} variant={p === currentPage ? 'default' : 'outline'} size="sm" className="h-7 w-7 text-xs p-0 hidden sm:inline-flex" onClick={() => setCurrentPage(p)}>
                        {p}
                      </Button>
                    )
                  )}
                <Button variant="outline" size="sm" className="h-7 text-xs" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>
                  Next
                </Button>
                <Button variant="outline" size="sm" className="h-7 text-xs" disabled={currentPage === totalPages} onClick={() => setCurrentPage(totalPages)}>
                  Last
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {arrayViewer && (
        <Dialog open onOpenChange={(open) => { if (!open) setArrayViewer(null); }}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-base">{arrayViewer.title}</DialogTitle>
            </DialogHeader>
            {arrayViewer.taskMode && <NotificationActionToolbar notificationNumber={arrayViewer.notificationNumber} taskMode taskSortNumber={selectedTask}
              actionKeys={[]} disabled={isReadOnly || loading || Boolean(error)} />}
            <ScrollArea className="max-h-[60vh] pr-3">
              <div className="space-y-3">
                {arrayViewer.value.map((entry, idx) => {
                  const isObject = !!entry && typeof entry === 'object' && !Array.isArray(entry);
                  const entries = isObject ? Object.entries(entry as Record<string, unknown>) : null;
                  const taskSortNumber = notificationTaskSortNumber(entry);
                  return (
                    <div key={idx} className="rounded-md border border-border p-3 space-y-1.5">
                      {arrayViewer.taskMode && <label className="flex items-center gap-2 pb-2 text-xs font-medium"><Checkbox aria-label={`Select task ${taskSortNumber || idx + 1}`} checked={Boolean(taskSortNumber && selectedTaskState?.row === idx)} disabled={isReadOnly || loading || Boolean(error) || !taskSortNumber} onCheckedChange={checked => setSelectedTaskState(checked === true && taskSortNumber ? { id: taskSortNumber, row: idx } : undefined)} />Task {taskSortNumber || '—'}</label>}
                      {arrayViewer.value.length > 1 && (
                        <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">#{idx + 1}</p>
                      )}
                      {entries ? (
                        entries.length === 0 ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : (
                          entries.map(([key, child]) => {
                            const label = notificationFieldLabel(key);
                            const childText = formatNotificationDisplayValue(child);
                            return (
                              <div key={key} className="flex gap-2 text-xs">
                                <span className="text-muted-foreground shrink-0">{label}:</span>
                                <span className="font-medium break-words whitespace-pre-line">{childText}</span>
                              </div>
                            );
                          })
                        )
                      ) : (
                        <span className="text-xs break-words">{formatNotificationDisplayValue(entry)}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
      )}
      <Sheet open={!!drawerRow} onOpenChange={o => { if (!o) setDrawerRow(null); }}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          {drawerRow && (<>
            <SheetHeader>
              <SheetTitle>Notification {shortNum(drawerRow.NotificationNumber)}</SheetTitle>
              <SheetDescription>{drawerRow.Description || 'No description'}</SheetDescription>
            </SheetHeader>
            <div className="mt-4 flex flex-wrap gap-2">
              <NotifStatusBadge status={drawerRow.Status} />
              {drawerRow.Priority && <PriorityBadge priority={drawerRow.Priority} />}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              {([['Notification Type', drawerRow.NotificationType], ['Equipment', drawerRow.Equipment], ['Functional Location', drawerRow.FunctionalLocation], ['Plant', drawerRow.Plant], ['Work Centre', drawerRow.WorkCenter], ['Reported By', drawerRow.ReportedBy], ['Reported On', drawerRow.ReportedDate]] as const).map(([label, value]) => (
                <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="font-medium break-words">{value || ''}</dd></div>
              ))}
            </dl>
            <div className="mt-6 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Next step</p>
              {hasAccess('/work-orders/create') && <Button className="w-full justify-start" disabled={hasWorkOrder(drawerRow)} title={hasWorkOrder(drawerRow) ? `Work order already created: ${drawerRow.OrderNumber}` : undefined} onClick={() => convertToWorkOrder(drawerRow)}><Wrench className="h-4 w-4 mr-2" /> Convert to Work Order</Button>}
              <Button variant="outline" className="w-full justify-start" onClick={() => navigate(`/notifications/${drawerRow.NotificationNumber}/display`)}><Eye className="h-4 w-4 mr-2" /> Display Notification</Button>
              {hasAccess('/notifications/edit') && <Button variant="outline" className="w-full justify-start" onClick={() => navigate(`/notifications/${drawerRow.NotificationNumber}`)}><Pencil className="h-4 w-4 mr-2" /> Change Notification</Button>}
              {!drawerRow.SapResponse ? null : <Button variant="ghost" className="w-full justify-start" disabled={isReadOnly} onClick={() => { setSelectedId(drawerRow.NotificationNumber); setDrawerRow(null); }}>Select for status actions</Button>}
            </div>
          </>)}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default Notifications;

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { createSingleFlight, type SapReadDiagnostic } from '@/lib/sapReadDiagnostics';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader, PriorityBadge, NotifStatusBadge } from '@/components/shared/StatusBadges';
import { Plus, Search, RotateCcw, RefreshCw, Loader2, Pencil, AlertTriangle, Eye } from 'lucide-react';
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
import { callReleaseNotificationTask, getNotificationTaskReleaseConfigs, selectNotificationTaskReleaseConfig } from '@/lib/sapNotificationTaskRelease';
import { callCompleteNotificationTask, selectNotificationTaskCompleteConfig, notificationTaskSortNumber } from '@/lib/sapNotificationTaskComplete';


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

/* SAP response parsing + technical-key mapping lives in @/lib/sapNotifications */


const Notifications = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isReadOnly } = useRole();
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
  const [taskActionPending, setTaskActionPending] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<string | undefined>();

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
      let rows = [...displayData.rows];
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
      if (rows.length) toast.success(`Loaded ${rows.length} notifications from SAP`);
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
  const notifTypes = useMemo(() => [...new Set(notifications.map(n => n.NotificationType))].filter(Boolean), [notifications]);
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
  const displayFields = useMemo(
    () => buildNotificationDisplayFields(notifications, displayFieldMappings),
    [notifications, displayFieldMappings],
  );
  const tableColumnCount = displayFields.length + 2;
  const selectedNotification = !loading && !error ? paginatedData.find(row => row.NotificationNumber === selectedId && row.SapResponse) : undefined;
  const visibleSelectionId = selectedNotification?.NotificationNumber;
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
              : `Live data from SAP — ${notifications.length} notification${notifications.length === 1 ? '' : 's'} loaded`
        }

      >
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchNotifications} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            <span className="ml-1 hidden sm:inline">Refresh</span>
          </Button>
          {!isReadOnly && (
            <Button onClick={() => navigate('/notifications/create')} className="gradient-primary border-0 text-white">
              <Plus className="h-4 w-4 mr-1" /> Create Notification
            </Button>
          )}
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
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by notification number or description..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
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
                {notifTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Notif. Date From (QMDAT)</label>
              <Input type="date" value={dateFromFilter} onChange={(e) => setDateFromFilter(e.target.value)} className="text-xs h-9" max={dateToFilter || undefined} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Notif. Date To (QMDAT)</label>
              <Input type="date" value={dateToFilter} onChange={(e) => setDateToFilter(e.target.value)} className="text-xs h-9" min={dateFromFilter || undefined} />
            </div>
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
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Type ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={typeData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={60} label={({ name, count }) => `${name} (${count})`}>
                  {typeData.map((_, i) => <Cell key={i} fill={`hsl(${210 + i * 40}, 70%, 55%)`} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Grid */}
      <Card className="glass-card">
        <NotificationActionToolbar
          notificationNumber={selectedNotification?.NotificationNumber}
          description={selectedNotification?.Description}
          status={selectedNotification?.Status}
          disabled={isReadOnly || loading || Boolean(error)}
          onClear={() => setSelectedId(null)}
          onComplete={async number => {
            if (isReadOnly || loading || error || number !== selectedNotification?.NotificationNumber) throw new Error('Select an available SAP notification first.');
            const config = selectNotificationCompleteConfig();
            if (!config) throw new Error('Configure an active Notification PUT API for Complete in API Settings.');
            const result = await callCompleteNotification(config, number);
            if (!result.success) {
              toast.error(result.message);
              return result;
            }
            toast.success(result.message);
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
              toast.error(result.message);
              return result;
            }
            toast.success(result.message);
            const refresh = await fetchNotifications();
            return { ...result, refreshMessage: refresh.success ? undefined : `SAP confirmed Put in Process, but the table could not be refreshed: ${refresh.message}` };
          }}
          onPostpone={async number => {
            if (isReadOnly || loading || error || number !== selectedNotification?.NotificationNumber) throw new Error('Select an available SAP notification first.');
            const config = selectNotificationPostponeConfig();
            if (!config) throw new Error('Configure an active Notification PUT API in API Settings before postponing.');
            const result = await callPostponeNotification(config, number);
            if (result.success) {
              toast.success(result.message);
              await fetchNotifications();
            } else toast.error(result.message);
            return result;
          }}
          onSetDeletionFlag={async number => {
            if (isReadOnly || loading || error || number !== selectedNotification?.NotificationNumber) throw new Error('Select an available SAP notification first.');
            const config = selectNotificationDeletionFlagConfig();
            if (!config) throw new Error('Configure an active Notification PUT API for Set Deletion Flag in API Settings.');
            const result = await callSetNotificationDeletionFlag(config, number);
            if (!result.success) {
              toast.error(result.message);
              return result;
            }
            toast.success(result.message);
            const refresh = await fetchNotifications();
            return { ...result, refreshMessage: refresh.success ? undefined : `SAP confirmed the deletion flag, but the table could not be refreshed: ${refresh.message}` };
          }}
          onResetDeletionFlag={async number => {
            if (isReadOnly || loading || error || number !== selectedNotification?.NotificationNumber) throw new Error('Select an available SAP notification first.');
            const config = selectNotificationResetDeletionFlagConfig();
            if (!config) throw new Error('Configure an active Notification PUT API for Reset Deletion Flag in API Settings.');
            const result = await callResetNotificationDeletionFlag(config, number);
            if (!result.success) {
              toast.error(result.message);
              return result;
            }
            toast.success(result.message);
            const refresh = await fetchNotifications();
            return { ...result, refreshMessage: refresh.success ? undefined : `SAP confirmed the deletion flag reset, but the table could not be refreshed: ${refresh.message}` };
          }}
        />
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
                <TableHead className="text-[10px] uppercase w-[60px]">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={tableColumnCount} className="text-center text-sm text-muted-foreground py-10">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" /> Loading notifications from SAP…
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
                      <Button variant="outline" size="sm" onClick={fetchNotifications}>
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
                      className={`cursor-pointer hover:bg-muted/50 ${n.NotificationNumber === visibleSelectionId ? 'bg-primary/10 ring-1 ring-inset ring-primary/30' : isNew ? 'bg-success/10 ring-2 ring-success/40' : ''}`}
                      onClick={() => !isReadOnly && navigate(`/notifications/${displayNum}`, { state: { notification: n } })}
                    >
                    <TableCell onClick={event => event.stopPropagation()}>
                      <Checkbox aria-label={`Select notification ${n.NotificationNumber}`} checked={n.NotificationNumber === visibleSelectionId} disabled={isReadOnly || !n.SapResponse} onCheckedChange={checked => setSelectedId(checked === true ? n.NotificationNumber : null)} />
                    </TableCell>
                    {displayFields.map(field => {
                      const path = String(field.sapParameter || '');
                      const pathKey = path.replace(/\[\]$/g, '').toLowerCase();
                      const value = notificationValueAtPath(n.SapResponse || {}, path);
                      if (pathKey === 'notificationnumber' || pathKey === 'qmnum') {
                        return (
                          <TableCell key={path} className="font-mono text-xs font-medium text-primary whitespace-nowrap">
                            <button
                              type="button"
                              className="underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                              onClick={(e) => { e.stopPropagation(); if (!isReadOnly) navigate(`/notifications/${displayNum}`, { state: { notification: n } }); }}
                            >
                              {displayNum}
                            </button>
                            {isNew && <span className="ml-2 text-[9px] uppercase tracking-wider text-success font-bold">New</span>}
                          </TableCell>
                        );
                      }
                      if (pathKey === 'notificationstatus' || pathKey === 'txt04') {
                        const rawStatus = formatNotificationDisplayValue(value);
                        return (
                          <TableCell key={path} className="text-xs whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <NotifStatusBadge status={n.Status} />
                              {rawStatus !== '—' && rawStatus.toUpperCase() !== n.Status && (
                                <span className="text-muted-foreground">{rawStatus}</span>
                              )}
                            </div>
                          </TableCell>
                        );
                      }
                      if (pathKey === 'notification.priok' || pathKey === 'priok') {
                        return <TableCell key={path}><PriorityBadge priority={n.Priority} /></TableCell>;
                      }
                      const displayed = formatNotificationDisplayValue(value);
                      const complex = value !== null && typeof value === 'object';
                      if (complex) {
                        const arr = Array.isArray(value) ? value : [value];
                        const isEmpty = arr.length === 0 || (arr.length === 1 && (arr[0] === null || arr[0] === undefined));
                        return (
                          <TableCell key={path} className="text-xs whitespace-nowrap">
                            {isEmpty ? (
                              <span className="text-muted-foreground">—</span>
                            ) : (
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
                        <TableCell key={path} className="text-xs whitespace-nowrap">
                          {displayed}
                        </TableCell>
                      );
                    })}
                    <TableCell>
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0" disabled={isReadOnly} onClick={(e) => { e.stopPropagation(); navigate(`/notifications/${displayNum}`, { state: { notification: n } }); }}>
                        <Pencil className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />
                      </Button>
                    </TableCell>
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
        <Dialog open onOpenChange={(open) => { if (!open && !taskActionPending) setArrayViewer(null); }}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-base">{arrayViewer.title}</DialogTitle>
            </DialogHeader>
            {arrayViewer.taskMode && <NotificationActionToolbar notificationNumber={arrayViewer.notificationNumber} taskMode taskSortNumber={selectedTask} disabled={isReadOnly || loading || Boolean(error) || taskActionPending}
              getTaskReleaseApis={() => getNotificationTaskReleaseConfigs().map(({ id, name, system }) => ({ id, name, system }))}
              onTaskRelease={async (number, taskNumber, apiId) => {
                const viewer = arrayViewer;
                const liveRow = notifications.find(row => row.NotificationNumber === number && row.SapResponse);
                const liveTasks = liveRow ? notificationValueAtPath(liveRow.SapResponse || {}, viewer.path) : undefined;
                if (isReadOnly || loading || error || taskActionPending || number !== viewer.notificationNumber || taskNumber !== selectedTask || !Array.isArray(liveTasks) || !liveTasks.some(task => notificationTaskSortNumber(task) === taskNumber)) {
                  throw new Error('Select an available live SAP task first.');
                }
                const config = selectNotificationTaskReleaseConfig(undefined, apiId);
                if (!config) throw new Error('Configure an active Notification PUT API for Task Release in API Settings.');
                setTaskActionPending(true);
                try {
                  const result = await callReleaseNotificationTask(config, number, taskNumber);
                  if (!result.success) { toast.error(result.message); return result; }
                  toast.success(result.message);
                  const refresh = await fetchNotifications();
                  const refreshedRow = refresh.rows.find(row => stripLeadingZeros(row.NotificationNumber) === stripLeadingZeros(number));
                  const tasks = refreshedRow ? notificationValueAtPath(refreshedRow.SapResponse || {}, viewer.path) : undefined;
                  const refreshed = refresh.success && Array.isArray(tasks);
                  setArrayViewer(current => current?.notificationNumber === number && current.path === viewer.path ? { ...current, value: Array.isArray(tasks) ? tasks : [] } : current);
                  if (!Array.isArray(tasks) || !tasks.some(task => notificationTaskSortNumber(task) === taskNumber)) setSelectedTask(undefined);
                  return { ...result, refreshMessage: refreshed ? undefined : `SAP confirmed task release, but the Tasks popup could not be refreshed: ${refresh.message || 'The notification or task collection was not returned by SAP.'}` };
                } finally { setTaskActionPending(false); }
              }}
              onTaskComplete={async (number, taskNumber) => {
                const viewer = arrayViewer;
                const liveRow = notifications.find(row => row.NotificationNumber === number && row.SapResponse);
                const liveTasks = liveRow ? notificationValueAtPath(liveRow.SapResponse || {}, viewer.path) : undefined;
                if (isReadOnly || loading || error || taskActionPending || number !== viewer.notificationNumber || taskNumber !== selectedTask || !Array.isArray(liveTasks) || !liveTasks.some(task => notificationTaskSortNumber(task) === taskNumber)) {
                  throw new Error('Select an available live SAP task first.');
                }
                const config = selectNotificationTaskCompleteConfig();
                if (!config) throw new Error('Configure an active Notification PUT API for Task Complete in API Settings.');
                setTaskActionPending(true);
                try {
                  const result = await callCompleteNotificationTask(config, number, taskNumber);
                  if (!result.success) { toast.error(result.message); return result; }
                  toast.success(result.message);
                  const refresh = await fetchNotifications();
                  const refreshedRow = refresh.rows.find(row => stripLeadingZeros(row.NotificationNumber) === stripLeadingZeros(number));
                  const tasks = refreshedRow ? notificationValueAtPath(refreshedRow.SapResponse || {}, viewer.path) : undefined;
                  const refreshed = refresh.success && Array.isArray(tasks);
                  setArrayViewer(current => current?.notificationNumber === number && current.path === viewer.path ? { ...current, value: Array.isArray(tasks) ? tasks : [] } : current);
                  if (!Array.isArray(tasks) || !tasks.some(task => notificationTaskSortNumber(task) === taskNumber)) setSelectedTask(undefined);
                  return { ...result, refreshMessage: refreshed ? undefined : `SAP confirmed task completion, but the Tasks popup could not be refreshed: ${refresh.message || 'The notification or task collection was not returned by SAP.'}` };
                } finally { setTaskActionPending(false); }
              }} />}
            <ScrollArea className="max-h-[60vh] pr-3">
              <div className="space-y-3">
                {arrayViewer.value.map((entry, idx) => {
                  const isObject = !!entry && typeof entry === 'object' && !Array.isArray(entry);
                  const entries = isObject ? Object.entries(entry as Record<string, unknown>) : null;
                  const taskSortNumber = notificationTaskSortNumber(entry);
                  return (
                    <div key={idx} className="rounded-md border border-border p-3 space-y-1.5">
                      {arrayViewer.taskMode && <label className="flex items-center gap-2 pb-2 text-xs font-medium"><Checkbox aria-label={`Select task ${taskSortNumber || idx + 1}`} checked={Boolean(taskSortNumber && selectedTask === taskSortNumber)} disabled={isReadOnly || loading || Boolean(error) || taskActionPending || !taskSortNumber} onCheckedChange={checked => setSelectedTask(checked === true ? taskSortNumber : undefined)} />Task {taskSortNumber || '—'}</label>}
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
    </div>
  );
};

export default Notifications;

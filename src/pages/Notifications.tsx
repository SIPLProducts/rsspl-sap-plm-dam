import { useState, useMemo, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader, PriorityBadge, NotifStatusBadge } from '@/components/shared/StatusBadges';
import { mockNotifications } from '@/data/mockData';
import { Plus, Search, RotateCcw, RefreshCw, Loader2, Pencil } from 'lucide-react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { findActiveConfig, callSapViaProxy } from '@/lib/sapConfig';
import { toast } from 'sonner';
import { useRole } from '@/lib/roles';
import type { Notification } from '@/types/sap';
import { getStoredNotifications } from '@/lib/notificationStore';

const statusColors: Record<string, string> = {
  ORNO: 'hsl(var(--primary))',
  OSNO: 'hsl(var(--warning, 38 92% 50%))',
  NOCO: 'hsl(var(--success, 142 71% 45%))',
  NOPR: 'hsl(var(--info, 217 91% 60%))',
};
const statusLabels: Record<string, string> = { ORNO: 'Order Assigned', OSNO: 'Outstanding', NOCO: 'Completed', NOPR: 'In Process' };
const priorityColors = ['hsl(var(--destructive))', 'hsl(var(--warning, 38 92% 50%))', 'hsl(var(--primary))', 'hsl(var(--muted-foreground))'];
const priorityLabels: Record<string, string> = { '1': 'Very High', '2': 'High', '3': 'Medium', '4': 'Low' };

/** Normalize SAP notification status codes */
const normalizeNotificationStatus = (sap: Record<string, unknown>): 'OSNO' | 'ORNO' | 'NOPR' | 'NOCO' => {
  const raw = String(sap.TXT04 || sap.STATUS || sap.Status || '').toUpperCase();
  if (raw === 'ORNO' || raw === 'NOPR' || raw === 'NOCO' || raw === 'OSNO') return raw;
  return 'OSNO';
};

/** Extract notification rows from multiple SAP/OData response shapes */
const extractNotificationItems = (parsed: unknown): Record<string, unknown>[] => {
  if (Array.isArray(parsed)) return parsed as Record<string, unknown>[];
  if (!parsed || typeof parsed !== 'object') return [];

  const obj = parsed as Record<string, unknown>;
  const dObj = obj.d as Record<string, unknown> | undefined;

  if (dObj && Array.isArray(dObj.results)) return dObj.results as Record<string, unknown>[];
  if (Array.isArray(obj.results)) return obj.results as Record<string, unknown>[];
  if (Array.isArray(obj.value)) return obj.value as Record<string, unknown>[];
  if (Array.isArray(obj.data)) return obj.data as Record<string, unknown>[];
  if (dObj && typeof dObj === 'object') return [dObj];
  return [];
};

/** Map SAP response fields to internal Notification type
 *  Strips leading zeros from QMNUM / AUFNR so the displayed number matches the
 *  user-friendly SAP business number rather than the zero-padded internal key. */
const stripLeadingZeros = (v: unknown): string => {
  const s = String(v ?? '').trim();
  if (!s) return '';
  const noZeros = s.replace(/^0+/, '');
  return noZeros || s;
};

const mapSapToNotification = (sap: Record<string, unknown>): Notification & { OrderNumber?: string } => {
  const hasItem = sap.QLFDPOS || sap.FETXT || sap.OTGRP || sap.OTEIL || sap.FEGRP || sap.FECOD;

  return {
    NotificationNumber: stripLeadingZeros(sap.QMNUM ?? sap.NotificationNumber),
    NotificationType: String(sap.QMART || sap.NotificationType || 'M1'),
    Description: String(sap.QMTXT || sap.Description || ''),
    Priority: String(sap.PRIOK || sap.Priority || '3') as '1' | '2' | '3' | '4',
    Status: normalizeNotificationStatus(sap),
    FunctionalLocation: String(sap.TPLNR || sap.FunctionalLocation || ''),
    Equipment: String(sap.EQUNR || sap.Equipment || ''),
    Plant: String(sap.IWERK || sap.SWERK || sap.Plant || ''),
    WorkCenter: String(sap.GEWRK || sap.ARBPL || sap.WorkCenter || ''),
    PlannerGroup: String(sap.INGRP || sap.PlannerGroup || ''),
    ReportedBy: String(sap.QMNAM || sap.ReportedBy || ''),
    ReportedDate: String(sap.QMDAT || sap.ReportedDate || ''),
    RequiredStartDate: String(sap.STRMN || sap.RequiredStartDate || ''),
    RequiredEndDate: String(sap.LTRMN || sap.RequiredEndDate || ''),
    BreakdownIndicator: sap.MSAUS === 'X' || sap.BreakdownIndicator === true,
    Notes: String(sap.TXT30 || sap.QMTXT || sap.Notes || ''),
    Items: hasItem ? [{
      ItemNumber: String(sap.QLFDPOS || '0001').padStart(4, '0'),
      ItemText: String(sap.FETXT || ''),
      DamageCode: String(sap.OTGRP || ''),
      CauseCode: String(sap.FEGRP || ''),
      PartNumber: String(sap.OTEIL || ''),
      OTGRP: String(sap.OTGRP || ''),
      OTEIL: String(sap.OTEIL || ''),
      FEGRP: String(sap.FEGRP || ''),
      FECOD: String(sap.FECOD || ''),
    }] : [],
    OrderNumber: stripLeadingZeros(sap.AUFNR ?? sap.OrderNumber),
  };
};

const Notifications = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isReadOnly } = useRole();
  const [searchParams, setSearchParams] = useSearchParams();
  const routeState = (location.state as { newNotification?: Notification; creationMessage?: string } | null) ?? null;
  const newNotifNumber = searchParams.get('new');

  const [notifications, setNotifications] = useState<Notification[]>(getStoredNotifications);
  const [loading, setLoading] = useState(false);
  const [usingSap, setUsingSap] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(newNotifNumber || routeState?.newNotification?.NotificationNumber || null);
  const [creationMessage, setCreationMessage] = useState(routeState?.creationMessage || '');
  const [pendingNewNotification, setPendingNewNotification] = useState<Notification | undefined>(routeState?.newNotification);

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
    const config =
      findActiveConfig('notification', 'GET') ||
      findActiveConfig('Get Notification', 'GET') ||
      findActiveConfig('notif', 'GET') ||
      findActiveConfig('QMNUM', 'GET');

    console.log('Found notification config:', config ? {
      name: config.name, method: config.method, endpoint: config.endpointPath,
      hasUsername: !!config.username, hasPassword: !!config.password,
      connectionModeUrl: config.connectionModeUrl || '(empty)',
      hasConnectionModePassword: !!config.connectionModePassword,
    } : 'None');

    if (!config) {
      console.log('No active GET Notification API config found, using mock data');
      toast.info('No GET Notification API configured. Go to SAP Integration to set it up.');
      setNotifications(getStoredNotifications());
      setUsingSap(false);
      return;
    }

    setLoading(true);
    try {
      console.log('Fetching notifications from SAP via proxy...');
      const res = await callSapViaProxy(config);
      console.log('SAP Notifications Response:', res);

      if (res.status >= 200 && res.status < 300) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(res.body);
        } catch {
          parsed = res.body;
        }
        console.log('Parsed SAP Notifications:', parsed);

        const items = extractNotificationItems(parsed);

        if (items.length > 0) {
          let mapped = Array.from(
            new Map(
              items
                .map(mapSapToNotification)
                .filter(n => n.NotificationNumber || n.Description)
                .map(n => [n.NotificationNumber || `${n.Description}-${n.Equipment}-${n.ReportedDate}`, n])
            ).values()
          ).sort((a, b) => Number(b.NotificationNumber || 0) - Number(a.NotificationNumber || 0));

          if (newNotifNumber) {
            const idx = mapped.findIndex(n => stripLeadingZeros(n.NotificationNumber) === stripLeadingZeros(newNotifNumber));

            if (idx >= 0) {
              // If the user just changed a notification, keep the edited values visible immediately.
              // Some SAP list APIs can return a cached/old row right after IW22 update.
              const [sapItem] = mapped.splice(idx, 1);
              mapped = [{ ...sapItem, ...(pendingNewNotification || {}) }, ...mapped];
            } else if (pendingNewNotification) {
              mapped = [pendingNewNotification, ...mapped];
            }
          }

          setNotifications(mapped);
          setUsingSap(true);
          toast.success(`Loaded ${mapped.length} notifications from SAP`);
        } else {
          if (pendingNewNotification) {
            setNotifications([pendingNewNotification]);
            setUsingSap(true);
          } else {
            toast.info('SAP returned no notifications, showing saved demo data');
            setNotifications(getStoredNotifications());
            setUsingSap(false);
          }
        }
      } else {
        toast.error(`SAP API error: ${res.status}`);
        setNotifications(getStoredNotifications());
        setUsingSap(false);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
      toast.error('Failed to fetch from SAP, using saved demo data');
      setNotifications(getStoredNotifications());
      setUsingSap(false);
    } finally {
      setLoading(false);
    }
  }, [newNotifNumber, pendingNewNotification]);

  useEffect(() => {
    fetchNotifications();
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
            : usingSap
              ? `Live data from SAP — ${notifications.length} notification${notifications.length === 1 ? '' : 's'} loaded`
              : `Showing mock data (${notifications.length} record${notifications.length === 1 ? '' : 's'})`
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
        {(['OSNO', 'NOPR', 'NOCO', 'ORNO'] as const).map(code => {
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
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] uppercase">Notif. No.</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Order No.</TableHead>
                <TableHead className="text-[10px] uppercase">Description</TableHead>
                <TableHead className="text-[10px] uppercase hidden sm:table-cell">Type</TableHead>
                <TableHead className="text-[10px] uppercase">Priority</TableHead>
                <TableHead className="text-[10px] uppercase">Status</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Plant</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Equipment</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Func. Location</TableHead>
                <TableHead className="text-[10px] uppercase hidden xl:table-cell">Reported By</TableHead>
                <TableHead className="text-[10px] uppercase hidden xl:table-cell">Date</TableHead>
                <TableHead className="text-[10px] uppercase w-[60px]">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={12} className="text-center text-sm text-muted-foreground py-8">
                    No notifications match the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedData.map((n) => {
                  const displayNum = (n.NotificationNumber || '').replace(/^0+/, '') || n.NotificationNumber;
                  const orderNum = ((n as Notification & { OrderNumber?: string }).OrderNumber || '').replace(/^0+/, '');
                  const isNew = !!highlightId && (n.NotificationNumber === highlightId || n.NotificationNumber === highlightId.padStart(12, '0') || displayNum === highlightId);
                  return (
                    <TableRow
                      key={n.NotificationNumber}
                      className={`cursor-pointer hover:bg-muted/50 ${isNew ? 'bg-success/10 ring-2 ring-success/40' : ''}`}
                      onClick={() => !isReadOnly && navigate(`/notifications/${displayNum}`, { state: { notification: n } })}
                    >
                    <TableCell className="font-mono text-xs font-medium text-primary whitespace-nowrap">
                      <button
                        type="button"
                        className="underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                        onClick={(e) => { e.stopPropagation(); if (!isReadOnly) navigate(`/notifications/${displayNum}`, { state: { notification: n } }); }}
                      >
                        {displayNum}
                      </button>
                      {isNew && <span className="ml-2 text-[9px] uppercase tracking-wider text-success font-bold">New</span>}
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap hidden md:table-cell text-muted-foreground">
                      {orderNum || '—'}
                    </TableCell>
                    <TableCell className="max-w-[150px] sm:max-w-[200px] truncate text-xs">{n.Description}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap hidden sm:table-cell">{n.NotificationType}</TableCell>
                    <TableCell><PriorityBadge priority={n.Priority} /></TableCell>
                    <TableCell><NotifStatusBadge status={n.Status} /></TableCell>
                    <TableCell className="text-xs whitespace-nowrap hidden md:table-cell">{n.Plant}</TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap hidden lg:table-cell">{n.Equipment}</TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap hidden lg:table-cell">{n.FunctionalLocation}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap hidden xl:table-cell">{n.ReportedBy}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap hidden xl:table-cell">{n.ReportedDate}</TableCell>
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
    </div>
  );
};

export default Notifications;

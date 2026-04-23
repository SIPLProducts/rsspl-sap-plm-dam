import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/shared/StatusBadges';
import { StatusBadge, PriorityBadge } from '@/components/shared/StatusBadges';
import { getDashboardSummary, mockEquipment } from '@/data/mockData';
import { differenceInDays, parseISO } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Plus, Wrench, Bell, TrendingUp, AlertTriangle, CheckCircle, Clock, Filter, X, Gauge, CalendarCheck, CalendarIcon, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRole } from '@/lib/roles';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

const moodPalettes = [
  { name: 'Ocean', emoji: '🌊', bg: 'from-blue-500/15 to-cyan-400/10', border: 'border-blue-400/30', text: 'text-blue-600 dark:text-blue-400' },
  { name: 'Sunset', emoji: '🌅', bg: 'from-orange-500/15 to-rose-400/10', border: 'border-orange-400/30', text: 'text-orange-600 dark:text-orange-400' },
  { name: 'Forest', emoji: '🌿', bg: 'from-emerald-500/15 to-green-400/10', border: 'border-emerald-400/30', text: 'text-emerald-600 dark:text-emerald-400' },
  { name: 'Lavender', emoji: '💜', bg: 'from-purple-500/15 to-violet-400/10', border: 'border-purple-400/30', text: 'text-purple-600 dark:text-purple-400' },
  { name: 'Golden', emoji: '✨', bg: 'from-amber-500/15 to-yellow-400/10', border: 'border-amber-400/30', text: 'text-amber-600 dark:text-amber-400' },
  { name: 'Rose', emoji: '🌸', bg: 'from-pink-500/15 to-rose-300/10', border: 'border-pink-400/30', text: 'text-pink-600 dark:text-pink-400' },
];

const Dashboard = () => {
  const navigate = useNavigate();
  const { isReadOnly, hasAccess } = useRole();
  const summary = getDashboardSummary();
  const [showFilters, setShowFilters] = useState(false);
  const [selectedMood, setSelectedMood] = useState(() => {
    const saved = localStorage.getItem('dashboard-mood');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [filters, setFilters] = useState({
    plant: '', orderNumber: '', orderType: '', equipmentNumber: '', status: '', priority: '',
  });
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);

  const updateFilter = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({ plant: '', orderNumber: '', orderType: '', equipmentNumber: '', status: '', priority: '' });
    setDateFrom(undefined);
    setDateTo(undefined);
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length + (dateFrom ? 1 : 0) + (dateTo ? 1 : 0);

  const calibrationDue = [
    { equipment: 'EQ-10001', description: 'Pressure Transmitter PT-101', dueDate: '2026-03-15', plant: '1000', status: 'Due Soon', daysLeft: 7 },
    { equipment: 'EQ-10008', description: 'Temperature Sensor TS-205', dueDate: '2026-03-12', plant: '1000', status: 'Overdue', daysLeft: -4 },
    { equipment: 'EQ-10015', description: 'Flow Meter FM-310', dueDate: '2026-03-20', plant: '2000', status: 'Due Soon', daysLeft: 12 },
    { equipment: 'EQ-10022', description: 'Level Gauge LG-402', dueDate: '2026-03-10', plant: '1000', status: 'Overdue', daysLeft: -2 },
    { equipment: 'EQ-10030', description: 'Vibration Analyzer VA-501', dueDate: '2026-03-25', plant: '3000', status: 'Upcoming', daysLeft: 17 },
  ];

  const scheduledMaintenance = [
    { plan: 'MP-001', description: 'Quarterly Pump Inspection', nextDue: '2026-03-14', equipment: 'EQ-10003', frequency: 'Quarterly', status: 'Due Soon', daysLeft: 6 },
    { plan: 'MP-005', description: 'Annual Boiler Certification', nextDue: '2026-03-11', equipment: 'EQ-10012', frequency: 'Annual', status: 'Overdue', daysLeft: -3 },
    { plan: 'MP-008', description: 'Monthly Conveyor Belt Check', nextDue: '2026-03-18', equipment: 'EQ-10007', frequency: 'Monthly', status: 'Due Soon', daysLeft: 10 },
    { plan: 'MP-012', description: 'Semi-Annual Transformer Test', nextDue: '2026-03-22', equipment: 'EQ-10019', frequency: '6 Months', status: 'Upcoming', daysLeft: 14 },
    { plan: 'MP-015', description: 'Weekly Safety Valve Test', nextDue: '2026-03-09', equipment: 'EQ-10025', frequency: 'Weekly', status: 'Overdue', daysLeft: -1 },
  ];

  const statCards = [
    { label: 'Total Work Orders', value: summary.workOrders.reduce((s, i) => s + i.count, 0), icon: Wrench, color: 'text-primary', link: '/work-orders' },
    { label: 'Open Notifications', value: summary.notifications[0].count + summary.notifications[1].count, icon: AlertTriangle, color: 'text-warning', link: '/notifications' },
    { label: 'Calibration Due', value: calibrationDue.filter(c => c.daysLeft <= 7).length, icon: Gauge, color: 'text-info', link: '/calibration-due' },
    { label: 'Maintenance Due', value: scheduledMaintenance.filter(m => m.daysLeft <= 7).length, icon: CalendarCheck, color: 'text-destructive', link: '/maintenance-due' },
  ];

  return (
    <div className="space-y-6">
      {(() => {
        const mood = moodPalettes[selectedMood];
        const handleMoodChange = (idx: number) => {
          setSelectedMood(idx);
          localStorage.setItem('dashboard-mood', String(idx));
        };
        return (
          <div className={`rounded-xl bg-gradient-to-r ${mood.bg} border ${mood.border} p-5 mb-2 transition-all duration-500`}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-foreground">
                  Welcome back, <span className={mood.text}>SAP User</span> {mood.emoji}
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} — Plant Maintenance Overview
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground mr-1">Mood:</span>
                {moodPalettes.map((p, i) => (
                  <button
                    key={p.name}
                    onClick={() => handleMoodChange(i)}
                    title={p.name}
                    className={cn(
                      'h-7 w-7 rounded-full text-sm flex items-center justify-center transition-all hover:scale-110',
                      selectedMood === i ? 'ring-2 ring-offset-1 ring-foreground/30 scale-110' : 'opacity-60 hover:opacity-100'
                    )}
                  >
                    {p.emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      })()}
      <PageHeader title="Dashboard" description="Plant Maintenance Overview">
        <Button
          variant={showFilters ? 'default' : 'outline'}
          onClick={() => setShowFilters(!showFilters)}
          className="relative"
        >
          <Filter className="h-4 w-4 mr-1" /> Filters
          {activeFilterCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center font-bold">
              {activeFilterCount}
            </span>
          )}
        </Button>
        {!isReadOnly && hasAccess('/work-orders/create') && (
          <Button onClick={() => navigate('/work-orders/create')} className="gradient-primary border-0 text-white">
            <Plus className="h-4 w-4 mr-1" /> Work Order
          </Button>
        )}
        {!isReadOnly && hasAccess('/notifications/create') && (
          <Button onClick={() => navigate('/notifications/create')} variant="outline">
            <Plus className="h-4 w-4 mr-1" /> Notification
          </Button>
        )}
      </PageHeader>

      {/* Filter Bar */}
      {showFilters && (
        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Filter className="h-4 w-4 text-primary" /> Filter Dashboard
              </h3>
              {activeFilterCount > 0 && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs text-muted-foreground h-7">
                  <X className="h-3 w-3 mr-1" /> Clear all
                </Button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-3">
              <div className="space-y-1">
                <Label className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Plant</Label>
                <Select value={filters.plant} onValueChange={(v) => updateFilter('plant', v)}>
                  <SelectTrigger className="h-9 text-sm bg-muted/30">
                    <SelectValue placeholder="All Plants" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1000">1000 - Main Plant</SelectItem>
                    <SelectItem value="2000">2000 - North Plant</SelectItem>
                    <SelectItem value="3000">3000 - South Plant</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Order Number</Label>
                <Input
                  placeholder="e.g. 4000012"
                  value={filters.orderNumber}
                  onChange={(e) => updateFilter('orderNumber', e.target.value)}
                  className="h-9 text-sm bg-muted/30"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Order Type</Label>
                <Select value={filters.orderType} onValueChange={(v) => updateFilter('orderType', v)}>
                  <SelectTrigger className="h-9 text-sm bg-muted/30">
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PM01">PM01 - Corrective</SelectItem>
                    <SelectItem value="PM02">PM02 - Preventive</SelectItem>
                    <SelectItem value="PM03">PM03 - Emergency</SelectItem>
                    <SelectItem value="PM04">PM04 - Calibration</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Equipment No.</Label>
                <Input
                  placeholder="e.g. EQ-10001"
                  value={filters.equipmentNumber}
                  onChange={(e) => updateFilter('equipmentNumber', e.target.value)}
                  className="h-9 text-sm bg-muted/30"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Status</Label>
                <Select value={filters.status} onValueChange={(v) => updateFilter('status', v)}>
                  <SelectTrigger className="h-9 text-sm bg-muted/30">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CRTD">Created</SelectItem>
                    <SelectItem value="REL">Released</SelectItem>
                    <SelectItem value="INPR">In Progress</SelectItem>
                    <SelectItem value="COMP">Completed</SelectItem>
                    <SelectItem value="TECO">Technically Complete</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Priority</Label>
                <Select value={filters.priority} onValueChange={(v) => updateFilter('priority', v)}>
                  <SelectTrigger className="h-9 text-sm bg-muted/30">
                    <SelectValue placeholder="All Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 - Very High</SelectItem>
                    <SelectItem value="2">2 - High</SelectItem>
                    <SelectItem value="3">3 - Medium</SelectItem>
                    <SelectItem value="4">4 - Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Date From</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("h-9 text-sm bg-muted/30 w-full justify-start font-normal", !dateFrom && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-3.5 w-3.5" />
                      {dateFrom ? format(dateFrom, 'dd/MM/yyyy') : 'From'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus className={cn("p-3 pointer-events-auto")} />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Date To</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("h-9 text-sm bg-muted/30 w-full justify-start font-normal", !dateTo && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-3.5 w-3.5" />
                      {dateTo ? format(dateTo, 'dd/MM/yyyy') : 'To'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={dateTo} onSelect={setDateTo} initialFocus className={cn("p-3 pointer-events-auto")} />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Card
            key={s.label}
            className="glass-card cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all"
            onClick={() => navigate(s.link)}
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="text-2xl font-bold mt-1">{s.value}</p>
                </div>
                <s.icon className={`h-8 w-8 ${s.color} opacity-80`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>



      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Work Orders Chart */}
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Wrench className="h-4 w-4 text-primary" /> Work Orders by Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="status">
              <TabsList className="mb-4 h-8">
                <TabsTrigger value="status" className="text-xs">By Status</TabsTrigger>
                <TabsTrigger value="priority" className="text-xs">By Priority</TabsTrigger>
              </TabsList>
              <TabsContent value="status">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={summary.workOrders}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {summary.workOrders.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </TabsContent>
              <TabsContent value="priority">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={summary.workOrdersByPriority} dataKey="count" nameKey="priority" cx="50%" cy="50%" outerRadius={80} label={({ priority, count }) => `${priority}: ${count}`}>
                      {summary.workOrdersByPriority.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Notifications Chart */}
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Bell className="h-4 w-4 text-warning" /> Notifications by Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="status">
              <TabsList className="mb-4 h-8">
                <TabsTrigger value="status" className="text-xs">By Status</TabsTrigger>
                <TabsTrigger value="priority" className="text-xs">By Priority</TabsTrigger>
              </TabsList>
              <TabsContent value="status">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={summary.notifications}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {summary.notifications.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </TabsContent>
              <TabsContent value="priority">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={summary.notificationsByPriority} dataKey="count" nameKey="priority" cx="50%" cy="50%" outerRadius={80} label={({ priority, count }) => `${priority}: ${count}`}>
                      {summary.notificationsByPriority.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* Calibration Due & Scheduled Maintenance Due */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Calibration Due */}
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Gauge className="h-4 w-4 text-info" /> Calibration Due
              </CardTitle>
              <Badge variant="outline" className="text-[10px] font-semibold">
                {calibrationDue.filter(c => c.daysLeft <= 0).length} Overdue
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[10px] uppercase">Equipment</TableHead>
                  <TableHead className="text-[10px] uppercase">Description</TableHead>
                  <TableHead className="text-[10px] uppercase">Due Date</TableHead>
                  <TableHead className="text-[10px] uppercase">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {calibrationDue.map((item) => (
                  <TableRow key={item.equipment} className="text-sm">
                    <TableCell className="font-mono text-xs text-primary font-medium">{item.equipment}</TableCell>
                    <TableCell className="text-xs truncate max-w-[160px]">{item.description}</TableCell>
                    <TableCell className="text-xs">{item.dueDate}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("text-[10px]",
                          item.status === 'Overdue' && 'border-destructive/50 text-destructive bg-destructive/5',
                          item.status === 'Due Soon' && 'border-warning/50 text-warning bg-warning/5',
                          item.status === 'Upcoming' && 'border-primary/50 text-primary bg-primary/5',
                        )}
                      >
                        {item.status} {item.daysLeft > 0 ? `(${item.daysLeft}d)` : `(${Math.abs(item.daysLeft)}d late)`}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Scheduled Maintenance Due */}
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <CalendarCheck className="h-4 w-4 text-success" /> Scheduled Maintenance Due
              </CardTitle>
              <Badge variant="outline" className="text-[10px] font-semibold">
                {scheduledMaintenance.filter(m => m.daysLeft <= 0).length} Overdue
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[10px] uppercase">Plan</TableHead>
                  <TableHead className="text-[10px] uppercase">Description</TableHead>
                  <TableHead className="text-[10px] uppercase">Frequency</TableHead>
                  <TableHead className="text-[10px] uppercase">Next Due</TableHead>
                  <TableHead className="text-[10px] uppercase">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scheduledMaintenance.map((item) => (
                  <TableRow key={item.plan} className="text-sm">
                    <TableCell className="font-mono text-xs text-primary font-medium">{item.plan}</TableCell>
                    <TableCell className="text-xs truncate max-w-[140px]">{item.description}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-[10px]">{item.frequency}</Badge>
                    </TableCell>
                    <TableCell className="text-xs">{item.nextDue}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("text-[10px]",
                          item.status === 'Overdue' && 'border-destructive/50 text-destructive bg-destructive/5',
                          item.status === 'Due Soon' && 'border-warning/50 text-warning bg-warning/5',
                          item.status === 'Upcoming' && 'border-primary/50 text-primary bg-primary/5',
                        )}
                      >
                        {item.status} {item.daysLeft > 0 ? `(${item.daysLeft}d)` : `(${Math.abs(item.daysLeft)}d late)`}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Warranty Expiring Equipment */}
      <Card className="glass-card">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-warning" /> Warranty Expiring Equipment
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[10px] font-semibold border-destructive/50 text-destructive">
                {mockEquipment.filter(e => differenceInDays(parseISO(e.WarrantyEndDate), new Date()) < 0).length} Expired
              </Badge>
              <Badge variant="outline" className="text-[10px] font-semibold border-warning/50 text-warning">
                {mockEquipment.filter(e => { const d = differenceInDays(parseISO(e.WarrantyEndDate), new Date()); return d >= 0 && d <= 180; }).length} Expiring Soon
              </Badge>
              <Button variant="ghost" size="sm" onClick={() => navigate('/equipment')} className="text-xs text-primary">View All</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] uppercase">Equipment</TableHead>
                <TableHead className="text-[10px] uppercase">Description</TableHead>
                <TableHead className="text-[10px] uppercase">Manufacturer</TableHead>
                <TableHead className="text-[10px] uppercase">Warranty End</TableHead>
                <TableHead className="text-[10px] uppercase">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockEquipment
                .map(e => ({ ...e, daysLeft: differenceInDays(parseISO(e.WarrantyEndDate), new Date()) }))
                .filter(e => e.daysLeft <= 180)
                .sort((a, b) => a.daysLeft - b.daysLeft)
                .map((e) => (
                  <TableRow key={e.EquipmentNumber} className="text-sm">
                    <TableCell className="font-mono text-xs text-primary font-medium">{e.EquipmentNumber}</TableCell>
                    <TableCell className="text-xs truncate max-w-[200px]">{e.Description}</TableCell>
                    <TableCell className="text-xs">{e.Manufacturer}</TableCell>
                    <TableCell className="text-xs">{e.WarrantyEndDate}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("text-[10px]",
                          e.daysLeft < 0 && 'border-destructive/50 text-destructive bg-destructive/5',
                          e.daysLeft >= 0 && e.daysLeft <= 90 && 'border-warning/50 text-warning bg-warning/5',
                          e.daysLeft > 90 && 'border-primary/50 text-primary bg-primary/5',
                        )}
                      >
                        {e.daysLeft < 0
                          ? `Expired (${Math.abs(e.daysLeft)}d ago)`
                          : e.daysLeft === 0
                          ? 'Expires Today'
                          : `${e.daysLeft}d remaining`}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Recent Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Recent Work Orders</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/work-orders')} className="text-xs text-primary">View All</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {summary.recentWorkOrders.map((wo) => (
                <div key={wo.OrderNumber} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-medium text-primary">{wo.OrderNumber}</span>
                      <PriorityBadge priority={wo.Priority} />
                    </div>
                    <p className="text-sm text-foreground truncate mt-0.5">{wo.Description}</p>
                  </div>
                  <StatusBadge status={wo.Status} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Recent Notifications</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/notifications')} className="text-xs text-primary">View All</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {summary.recentNotifications.map((n) => (
                <div key={n.NotificationNumber} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-medium text-primary">{n.NotificationNumber}</span>
                      <PriorityBadge priority={n.Priority} />
                    </div>
                    <p className="text-sm text-foreground truncate mt-0.5">{n.Description}</p>
                  </div>
                  {n.BreakdownIndicator && (
                    <span className="status-badge bg-destructive/10 text-destructive mr-2">BD</span>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;

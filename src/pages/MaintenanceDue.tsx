import { useAppBack } from '@/hooks/useAppBack';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/StatusBadges';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarCheck, ArrowLeft, Search, RotateCcw, CalendarIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

const maintenanceData = [
  { plan: 'MP-001', description: 'Quarterly Pump Inspection', nextDue: '2026-03-14', equipment: 'EQ-10003', location: 'FL-PUMP-001', frequency: 'Quarterly', lastExecuted: '2025-12-14', status: 'Due Soon', daysLeft: 6 },
  { plan: 'MP-005', description: 'Annual Boiler Certification', nextDue: '2026-03-11', equipment: 'EQ-10012', location: 'FL-BOIL-001', frequency: 'Annual', lastExecuted: '2025-03-11', status: 'Overdue', daysLeft: -3 },
  { plan: 'MP-008', description: 'Monthly Conveyor Belt Check', nextDue: '2026-03-18', equipment: 'EQ-10007', location: 'FL-CONV-002', frequency: 'Monthly', lastExecuted: '2026-02-18', status: 'Due Soon', daysLeft: 10 },
  { plan: 'MP-012', description: 'Semi-Annual Transformer Test', nextDue: '2026-03-22', equipment: 'EQ-10019', location: 'FL-ELEC-003', frequency: '6 Months', lastExecuted: '2025-09-22', status: 'Upcoming', daysLeft: 14 },
  { plan: 'MP-015', description: 'Weekly Safety Valve Test', nextDue: '2026-03-09', equipment: 'EQ-10025', location: 'FL-SAFE-001', frequency: 'Weekly', lastExecuted: '2026-03-02', status: 'Overdue', daysLeft: -1 },
  { plan: 'MP-018', description: 'Bi-Weekly Compressor Inspection', nextDue: '2026-03-16', equipment: 'EQ-10031', location: 'FL-COMP-001', frequency: 'Bi-Weekly', lastExecuted: '2026-03-02', status: 'Due Soon', daysLeft: 8 },
  { plan: 'MP-022', description: 'Annual Fire System Certification', nextDue: '2026-03-30', equipment: 'EQ-10040', location: 'FL-SAFE-003', frequency: 'Annual', lastExecuted: '2025-03-30', status: 'Upcoming', daysLeft: 22 },
  { plan: 'MP-025', description: 'Quarterly HVAC Filter Change', nextDue: '2026-03-05', equipment: 'EQ-10045', location: 'FL-HVAC-001', frequency: 'Quarterly', lastExecuted: '2025-12-05', status: 'Overdue', daysLeft: -3 },
  { plan: 'MP-028', description: 'Monthly Crane Load Test', nextDue: '2026-03-20', equipment: 'EQ-10052', location: 'FL-CRAN-001', frequency: 'Monthly', lastExecuted: '2026-02-20', status: 'Due Soon', daysLeft: 12 },
  { plan: 'MP-032', description: 'Daily Pressure Vessel Check', nextDue: '2026-03-08', equipment: 'EQ-10060', location: 'FL-TANK-002', frequency: 'Daily', lastExecuted: '2026-03-07', status: 'Overdue', daysLeft: 0 },
];

const statusOptions = [...new Set(maintenanceData.map(m => m.status))];
const frequencies = [...new Set(maintenanceData.map(m => m.frequency))];
const locations = [...new Set(maintenanceData.map(m => m.location))];

const chartColors = ['hsl(210, 70%, 55%)', 'hsl(250, 70%, 55%)', 'hsl(170, 70%, 45%)', 'hsl(30, 80%, 55%)', 'hsl(340, 70%, 55%)', 'hsl(90, 60%, 45%)'];
const statusChartColors: Record<string, string> = { Overdue: 'hsl(0, 70%, 55%)', 'Due Soon': 'hsl(40, 80%, 50%)', Upcoming: 'hsl(210, 70%, 55%)' };

const MaintenanceDue = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [frequencyFilter, setFrequencyFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);

  const filtered = maintenanceData.filter(m => {
    const matchSearch = m.description.toLowerCase().includes(search.toLowerCase()) || m.plan.toLowerCase().includes(search.toLowerCase()) || m.equipment.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || m.status === statusFilter;
    const matchFrequency = frequencyFilter === 'all' || m.frequency === frequencyFilter;
    const matchLocation = locationFilter === 'all' || m.location === locationFilter;
    const dueDate = new Date(m.nextDue);
    const matchDateFrom = !dateFrom || dueDate >= dateFrom;
    const matchDateTo = !dateTo || dueDate <= dateTo;
    return matchSearch && matchStatus && matchFrequency && matchLocation && matchDateFrom && matchDateTo;
  });

  const resetFilters = () => { setSearch(''); setStatusFilter('all'); setFrequencyFilter('all'); setLocationFilter('all'); setDateFrom(undefined); setDateTo(undefined); };
  const hasActiveFilters = search || statusFilter !== 'all' || frequencyFilter !== 'all' || locationFilter !== 'all' || dateFrom || dateTo;

  const overdue = filtered.filter(m => m.daysLeft <= 0).length;
  const dueSoon = filtered.filter(m => m.status === 'Due Soon').length;
  const upcoming = filtered.filter(m => m.status === 'Upcoming').length;

  const statusData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(m => { counts[m.status] = (counts[m.status] || 0) + 1; });
    return Object.entries(counts).map(([name, count]) => ({ name, count, fill: statusChartColors[name] || chartColors[0] }));
  }, [filtered]);

  const frequencyData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(m => { counts[m.frequency] = (counts[m.frequency] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  const locationData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(m => { counts[m.location] = (counts[m.location] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name: name.split('-').pop() || name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader title="Scheduled Maintenance Due" description="Preventive maintenance schedule and due items">
        <Button variant="outline" onClick={returnToPrevious}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Dashboard
        </Button>
      </PageHeader>

      {/* Filters */}
      <Card className="glass-card">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by plan, description or equipment..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs text-muted-foreground">
                <RotateCcw className="h-3 w-3 mr-1" /> Reset
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={frequencyFilter} onValueChange={setFrequencyFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Frequency" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Frequencies</SelectItem>
                {frequencies.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Location" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {locations.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
              </SelectContent>
            </Select>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn("justify-start text-left text-xs font-normal", !dateFrom && "text-muted-foreground")}>
                  <CalendarIcon className="mr-1 h-3.5 w-3.5" />
                  {dateFrom ? format(dateFrom, "PP") : "Due From"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus className={cn("p-3 pointer-events-auto")} />
              </PopoverContent>
            </Popover>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn("justify-start text-left text-xs font-normal", !dateTo && "text-muted-foreground")}>
                  <CalendarIcon className="mr-1 h-3.5 w-3.5" />
                  {dateTo ? format(dateTo, "PP") : "Due To"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={dateTo} onSelect={setDateTo} initialFocus className={cn("p-3 pointer-events-auto")} />
              </PopoverContent>
            </Popover>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="glass-card border-l-4 border-l-primary">
          <CardContent className="p-4">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total</p>
            <p className="text-2xl font-bold text-primary">{filtered.length}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4 border-l-destructive">
          <CardContent className="p-4">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Overdue</p>
            <p className="text-2xl font-bold text-destructive">{overdue}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4 border-l-warning">
          <CardContent className="p-4">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Due Soon</p>
            <p className="text-2xl font-bold text-warning">{dueSoon}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4 border-l-primary">
          <CardContent className="p-4">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Upcoming</p>
            <p className="text-2xl font-bold text-primary">{upcoming}</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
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
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Frequency ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={frequencyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 11, fontWeight: 600 }}>
                  {frequencyData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Location ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={locationData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={60} label={({ name, count }) => `${name} (${count})`}>
                  {locationData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card className="glass-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <CalendarCheck className="h-4 w-4 text-success" /> Maintenance Schedule
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] uppercase">Plan</TableHead>
                <TableHead className="text-[10px] uppercase">Description</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Equipment</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Location</TableHead>
                <TableHead className="text-[10px] uppercase">Frequency</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Last Executed</TableHead>
                <TableHead className="text-[10px] uppercase">Next Due</TableHead>
                <TableHead className="text-[10px] uppercase">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-8">
                    No maintenance items match the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((item) => (
                  <TableRow key={item.plan} className="text-sm hover:bg-muted/50">
                    <TableCell className="font-mono text-xs text-primary font-medium">{item.plan}</TableCell>
                    <TableCell className="text-xs">{item.description}</TableCell>
                    <TableCell className="hidden md:table-cell font-mono text-xs">{item.equipment}</TableCell>
                    <TableCell className="hidden md:table-cell font-mono text-xs">{item.location}</TableCell>
                    <TableCell><Badge variant="secondary" className="text-[10px]">{item.frequency}</Badge></TableCell>
                    <TableCell className="hidden lg:table-cell text-xs">{item.lastExecuted}</TableCell>
                    <TableCell className="text-xs font-medium">{item.nextDue}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("text-[10px]",
                          item.status === 'Overdue' && 'border-destructive/50 text-destructive bg-destructive/5',
                          item.status === 'Due Soon' && 'border-warning/50 text-warning bg-warning/5',
                          item.status === 'Upcoming' && 'border-primary/50 text-primary bg-primary/5',
                        )}
                      >
                        {item.status} {item.daysLeft > 0 ? `(${item.daysLeft}d)` : item.daysLeft === 0 ? '(Today)' : `(${Math.abs(item.daysLeft)}d late)`}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default MaintenanceDue;

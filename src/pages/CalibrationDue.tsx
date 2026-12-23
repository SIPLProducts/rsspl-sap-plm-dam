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
import { Gauge, ArrowLeft, Search, RotateCcw, CalendarIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

const calibrationData = [
  { equipment: 'EQ-10001', description: 'Pressure Transmitter PT-101', dueDate: '2026-03-15', plant: '1710', location: 'FL-PUMP-001', lastCalibrated: '2025-12-15', status: 'Due Soon', daysLeft: 7 },
  { equipment: 'EQ-10008', description: 'Temperature Sensor TS-205', dueDate: '2026-03-12', plant: '1710', location: 'FL-BOIL-002', lastCalibrated: '2025-09-12', status: 'Overdue', daysLeft: -4 },
  { equipment: 'EQ-10015', description: 'Flow Meter FM-310', dueDate: '2026-03-20', plant: '1710', location: 'FL-PIPE-003', lastCalibrated: '2025-12-20', status: 'Due Soon', daysLeft: 12 },
  { equipment: 'EQ-10022', description: 'Level Gauge LG-402', dueDate: '2026-03-10', plant: '1710', location: 'FL-TANK-001', lastCalibrated: '2025-09-10', status: 'Overdue', daysLeft: -2 },
  { equipment: 'EQ-10030', description: 'Vibration Analyzer VA-501', dueDate: '2026-03-25', plant: '1710', location: 'FL-TURB-002', lastCalibrated: '2025-12-25', status: 'Upcoming', daysLeft: 17 },
  { equipment: 'EQ-10035', description: 'Pressure Relief Valve PRV-102', dueDate: '2026-03-28', plant: '1710', location: 'FL-BOIL-001', lastCalibrated: '2025-12-28', status: 'Upcoming', daysLeft: 20 },
  { equipment: 'EQ-10042', description: 'Thermocouple TC-303', dueDate: '2026-03-08', plant: '1710', location: 'FL-FURN-001', lastCalibrated: '2025-09-08', status: 'Overdue', daysLeft: -8 },
  { equipment: 'EQ-10050', description: 'pH Meter PH-201', dueDate: '2026-03-18', plant: '1710', location: 'FL-CHEM-002', lastCalibrated: '2025-12-18', status: 'Due Soon', daysLeft: 10 },
  { equipment: 'EQ-10055', description: 'Ultrasonic Flow Sensor UFS-101', dueDate: '2026-04-02', plant: '1710', location: 'FL-PIPE-005', lastCalibrated: '2026-01-02', status: 'Upcoming', daysLeft: 25 },
  { equipment: 'EQ-10061', description: 'Gas Detector GD-401', dueDate: '2026-03-05', plant: '1710', location: 'FL-SAFE-001', lastCalibrated: '2025-09-05', status: 'Overdue', daysLeft: -3 },
];

const plants = [...new Set(calibrationData.map(c => c.plant))];
const locations = [...new Set(calibrationData.map(c => c.location))];
const statuses = [...new Set(calibrationData.map(c => c.status))];

const chartColors = ['hsl(210, 70%, 55%)', 'hsl(250, 70%, 55%)', 'hsl(170, 70%, 45%)', 'hsl(30, 80%, 55%)', 'hsl(340, 70%, 55%)', 'hsl(90, 60%, 45%)'];
const statusChartColors: Record<string, string> = { Overdue: 'hsl(0, 70%, 55%)', 'Due Soon': 'hsl(40, 80%, 50%)', Upcoming: 'hsl(210, 70%, 55%)' };

const CalibrationDue = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [plantFilter, setPlantFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);

  const filtered = calibrationData.filter(c => {
    const matchSearch = c.description.toLowerCase().includes(search.toLowerCase()) || c.equipment.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchPlant = plantFilter === 'all' || c.plant === plantFilter;
    const matchLocation = locationFilter === 'all' || c.location === locationFilter;
    const dueDate = new Date(c.dueDate);
    const matchDateFrom = !dateFrom || dueDate >= dateFrom;
    const matchDateTo = !dateTo || dueDate <= dateTo;
    return matchSearch && matchStatus && matchPlant && matchLocation && matchDateFrom && matchDateTo;
  });

  const resetFilters = () => { setSearch(''); setStatusFilter('all'); setPlantFilter('all'); setLocationFilter('all'); setDateFrom(undefined); setDateTo(undefined); };
  const hasActiveFilters = search || statusFilter !== 'all' || plantFilter !== 'all' || locationFilter !== 'all' || dateFrom || dateTo;

  const overdue = filtered.filter(c => c.status === 'Overdue').length;
  const dueSoon = filtered.filter(c => c.status === 'Due Soon').length;
  const upcoming = filtered.filter(c => c.status === 'Upcoming').length;

  const statusData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(c => { counts[c.status] = (counts[c.status] || 0) + 1; });
    return Object.entries(counts).map(([name, count]) => ({ name, count, fill: statusChartColors[name] || chartColors[0] }));
  }, [filtered]);

  const plantData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(c => { counts[c.plant] = (counts[c.plant] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name: `Plant ${name}`, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  const locationData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(c => { counts[c.location] = (counts[c.location] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name: name.split('-').pop() || name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader title="Calibration Due" description="Equipment calibration schedule and due items">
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
              <Input placeholder="Search by equipment ID or description..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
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
                {statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={plantFilter} onValueChange={setPlantFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Plant" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Plants</SelectItem>
                {plants.map(p => <SelectItem key={p} value={p}>Plant {p}</SelectItem>)}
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
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Plant ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={plantData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 11, fontWeight: 600 }}>
                  {plantData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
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
            <Gauge className="h-4 w-4 text-info" /> Calibration Schedule
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] uppercase">Equipment</TableHead>
                <TableHead className="text-[10px] uppercase">Description</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Plant</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Location</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Last Calibrated</TableHead>
                <TableHead className="text-[10px] uppercase">Due Date</TableHead>
                <TableHead className="text-[10px] uppercase">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                    No calibration items match the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((item) => (
                  <TableRow key={item.equipment} className="text-sm hover:bg-muted/50">
                    <TableCell className="font-mono text-xs text-primary font-medium">{item.equipment}</TableCell>
                    <TableCell className="text-xs">{item.description}</TableCell>
                    <TableCell className="hidden md:table-cell text-xs">{item.plant}</TableCell>
                    <TableCell className="hidden md:table-cell font-mono text-xs">{item.location}</TableCell>
                    <TableCell className="hidden lg:table-cell text-xs">{item.lastCalibrated}</TableCell>
                    <TableCell className="text-xs font-medium">{item.dueDate}</TableCell>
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
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default CalibrationDue;

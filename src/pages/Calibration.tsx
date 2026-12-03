import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, FileText, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/StatusBadges';
import { RingSpinner } from '@/components/shared/RingSpinner';
import { calibrationOrders, countCalibrationGroups } from '@/components/calibration/calibrationDashboardData';
import { fetchWorkOrderDisplayData, type SapWorkOrder } from '@/lib/sapWorkOrders';
import { STATUS_LABELS } from '@/types/sap';
import { useRole } from '@/lib/roles';

const chartColors = ['hsl(var(--primary))', 'hsl(var(--warning))', 'hsl(var(--info))', 'hsl(var(--success))', 'hsl(var(--muted-foreground))'];
const PAGE_SIZE = 20;

const Calibration = () => {
  const navigate = useNavigate();
  const { hasAccess } = useRole();
  const [rows, setRows] = useState<SapWorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const sequence = useRef(0);
  const [search, setSearch] = useState('');
  const [plant, setPlant] = useState('all');
  const [status, setStatus] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const canOpenCertificate = hasAccess('/calibration/certificate');

  const refresh = useCallback(async () => {
    const current = ++sequence.current;
    setLoading(true);
    setError('');
    try {
      const result = await fetchWorkOrderDisplayData();
      if (current === sequence.current) setRows(calibrationOrders(result.rows));
    } catch (e) {
      if (current === sequence.current) {
        setRows([]);
        setError(e instanceof Error ? e.message : 'Unable to load calibration orders');
      }
    } finally {
      if (current === sequence.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    void refresh();
    return () => { sequence.current += 1; };
  }, [refresh]);

  const filtered = useMemo(() => rows.filter(row => {
    const matchesSearch = [row.OrderNumber, row.Description, row.Equipment, row.FunctionalLocation].some(value => value.toLowerCase().includes(search.toLowerCase()));
    return matchesSearch && (plant === 'all' || row.PlanningPlant === plant) && (status === 'all' || row.Status === status)
      && (!dateFrom || row.StartDate >= dateFrom) && (!dateTo || (!!row.StartDate && row.StartDate <= dateTo));
  }), [rows, search, plant, status, dateFrom, dateTo]);
  useEffect(() => { setPage(1); }, [search, plant, status, dateFrom, dateTo]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const plants = [...new Set(rows.map(row => row.PlanningPlant).filter(Boolean))].sort();
  const statuses = [...new Set(rows.map(row => row.Status))];
  const charts = [
    { title: 'By Status', data: countCalibrationGroups(filtered, 'Status').map(group => ({ ...group, name: STATUS_LABELS[group.name as SapWorkOrder['Status']] || group.name })) },
    { title: 'By Plant', data: countCalibrationGroups(filtered, 'PlanningPlant') },
    { title: 'By Work Centre', data: countCalibrationGroups(filtered, 'WorkCenter') },
  ];
  const summaries = [
    { title: 'Total Calibration Orders', value: filtered.length, color: 'text-primary' },
    { title: 'Released', value: filtered.filter(row => row.Status === 'REL').length, color: 'text-warning' },
    { title: 'Confirmed', value: filtered.filter(row => row.Status === 'CNF').length, color: 'text-success' },
    { title: 'Technically Completed', value: filtered.filter(row => row.Status === 'TECO').length, color: 'text-info' },
  ];
  const openCertificate = (row?: SapWorkOrder) => {
    const params = new URLSearchParams();
    if (row) {
      params.set('order', row.OrderNumber);
      if (row.PlanningPlant) params.set('plant', row.PlanningPlant);
    }
    navigate(`/calibration/certificate${params.size ? `?${params}` : ''}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Calibration">
        <Button variant="outline" onClick={() => void refresh()} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Refresh</Button>
        {canOpenCertificate && <Button onClick={() => openCertificate()}><FileText className="mr-2 h-4 w-4" />Calibration Certificate</Button>}
      </PageHeader>
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Search calibration orders" placeholder="Search order, equipment or description…" className="pl-9" value={search} onChange={e => setSearch(e.target.value)} /></div>
          <Button variant="ghost" onClick={() => { setSearch(''); setPlant('all'); setStatus('all'); setDateFrom(''); setDateTo(''); }}><RotateCcw className="mr-2 h-4 w-4" />Reset</Button>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Select value={plant} onValueChange={setPlant}><SelectTrigger aria-label="Plant filter"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Plants</SelectItem>{plants.map(value => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select>
          <Select value={status} onValueChange={setStatus}><SelectTrigger aria-label="Status filter"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Statuses</SelectItem>{statuses.map(value => <SelectItem key={value} value={value}>{STATUS_LABELS[value]}</SelectItem>)}</SelectContent></Select>
          <Input type="date" aria-label="Start date from" title="Start date from" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          <Input type="date" aria-label="Start date to" title="Start date to" value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {summaries.map(summary => <Card key={summary.title} className="glass-card"><CardContent className="p-4"><p className="text-xs text-muted-foreground">{summary.title}</p><p className={`mt-1 text-2xl font-bold ${summary.color}`}>{loading || error ? '—' : summary.value}</p></CardContent></Card>)}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {charts.map((chart, index) => <Card key={chart.title} className="glass-card"><CardHeader className="pb-2"><CardTitle className="text-sm">{chart.title}</CardTitle></CardHeader><CardContent>
          {loading || error || !filtered.length ? <div className="flex h-[180px] items-center justify-center text-sm text-muted-foreground">{loading ? 'Loading…' : error ? 'Data unavailable' : 'No calibration orders'}</div> : <ResponsiveContainer width="100%" height={180}>
            {index === 2 ? <PieChart><Pie data={chart.data} dataKey="count" nameKey="name" outerRadius={65}>{chart.data.map((entry, i) => <Cell key={entry.name} fill={chartColors[i % chartColors.length]} />)}</Pie><Tooltip /></PieChart> : <BarChart data={chart.data}><CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" /><XAxis dataKey="name" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="count" radius={[4, 4, 0, 0]}>{chart.data.map((entry, i) => <Cell key={entry.name} fill={chartColors[i % chartColors.length]} />)}</Bar></BarChart>}
          </ResponsiveContainer>}
        </CardContent></Card>)}
      </div>
      <div className="space-y-3">
        <h2 className="text-base font-semibold">Calibration Orders <span className="text-muted-foreground">({loading || error ? '—' : filtered.length})</span></h2>
        <div className="overflow-x-auto rounded-md border">
          <Table><TableHeader><TableRow>{['Maintenance Order No', 'Description', 'Plant', 'Equipment', 'Status', 'Start Date', 'End Date', ...(canOpenCertificate ? ['Certificate'] : [])].map(label => <TableHead key={label} className="whitespace-nowrap text-xs">{label}</TableHead>)}</TableRow></TableHeader>
            <TableBody>{loading ? <TableRow><TableCell colSpan={8} className="py-10 text-center"><RingSpinner className="mx-auto h-8 w-8" /><p className="mt-2 text-sm text-muted-foreground">Loading calibration orders from SAP…</p></TableCell></TableRow> : error ? <TableRow><TableCell colSpan={8} className="py-8 text-center"><AlertTriangle className="mx-auto mb-2 h-5 w-5 text-destructive" /><p className="text-sm text-destructive">{error}</p><Button variant="outline" className="mt-3" onClick={() => void refresh()}><RefreshCw className="mr-2 h-4 w-4" />Retry</Button></TableCell></TableRow> : !filtered.length ? <TableRow><TableCell colSpan={8} className="py-10 text-center text-muted-foreground">No calibration orders match the selected filters.</TableCell></TableRow> : filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map(row => <TableRow key={row.OrderNumber}>
              <TableCell className="whitespace-nowrap font-mono text-xs">{row.OrderNumber}</TableCell><TableCell className="min-w-48 text-xs">{row.Description || '—'}</TableCell><TableCell>{row.PlanningPlant || '—'}</TableCell><TableCell className="font-mono text-xs">{row.Equipment || '—'}</TableCell><TableCell><Badge variant="outline" className={row.Status === 'CNF' ? 'border-success/30 bg-success/10 text-success' : 'text-muted-foreground'}>{STATUS_LABELS[row.Status]}</Badge></TableCell><TableCell className="whitespace-nowrap text-xs">{row.StartDate || '—'}</TableCell><TableCell className="whitespace-nowrap text-xs">{row.EndDate || '—'}</TableCell>{canOpenCertificate && <TableCell><Button size="icon" variant="ghost" title={`Open certificate for ${row.OrderNumber}`} aria-label={`Open certificate for ${row.OrderNumber}`} onClick={() => openCertificate(row)}><FileText className="h-4 w-4" /></Button></TableCell>}
            </TableRow>)}</TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground"><span>Page {currentPage} of {totalPages}</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</Button><Button size="sm" variant="outline" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next</Button></div></div>
      </div>
    </div>
  );
};

export default Calibration;

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/StatusBadges';
import { mockMeasuringDocuments } from '@/data/mockData';
import { Plus, Search, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

const characteristics = [...new Set(mockMeasuringDocuments.map(md => md.Characteristic))];
const equipments = [...new Set(mockMeasuringDocuments.map(md => md.Equipment))];
const measuringPoints = [...new Set(mockMeasuringDocuments.map(md => md.MeasuringPoint))];

const chartColors = ['hsl(210, 70%, 55%)', 'hsl(250, 70%, 55%)', 'hsl(170, 70%, 45%)', 'hsl(30, 80%, 55%)', 'hsl(340, 70%, 55%)', 'hsl(90, 60%, 45%)'];

const charColors: Record<string, string> = {
  TEMP: 'bg-red-100 text-red-700', PRES: 'bg-blue-100 text-blue-700',
  FLOW: 'bg-cyan-100 text-cyan-700', VIBR: 'bg-amber-100 text-amber-700',
};

const MeasuringDocuments = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [charFilter, setCharFilter] = useState<string>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('all');
  const [pointFilter, setPointFilter] = useState<string>('all');

  const filtered = mockMeasuringDocuments.filter(md => {
    const matchSearch = md.Description.toLowerCase().includes(search.toLowerCase()) || md.DocumentId.toLowerCase().includes(search.toLowerCase());
    const matchChar = charFilter === 'all' || md.Characteristic === charFilter;
    const matchEquipment = equipmentFilter === 'all' || md.Equipment === equipmentFilter;
    const matchPoint = pointFilter === 'all' || md.MeasuringPoint === pointFilter;
    return matchSearch && matchChar && matchEquipment && matchPoint;
  });

  const resetFilters = () => { setSearch(''); setCharFilter('all'); setEquipmentFilter('all'); setPointFilter('all'); };
  const hasActiveFilters = search || charFilter !== 'all' || equipmentFilter !== 'all' || pointFilter !== 'all';

  const charData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(md => { counts[md.Characteristic] = (counts[md.Characteristic] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  const equipmentData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(md => { counts[md.Equipment] = (counts[md.Equipment] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  const pointData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(md => { counts[md.MeasuringPoint] = (counts[md.MeasuringPoint] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader title="Measuring Documents" description="Record and view measurement readings">
        <Button variant="success" onClick={() => navigate('/measuring-documents/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create Document</Button>
        <Button variant="outline" onClick={() => navigate('/measuring-documents/display')}><Search className="h-4 w-4 mr-1" /> Display Document</Button>
      </PageHeader>

      {/* Filters */}
      <Card className="glass-card">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by doc ID or description..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs text-muted-foreground">
                <RotateCcw className="h-3 w-3 mr-1" /> Reset
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Select value={charFilter} onValueChange={setCharFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Characteristic" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Characteristics</SelectItem>
                {characteristics.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={equipmentFilter} onValueChange={setEquipmentFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Equipment" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Equipment</SelectItem>
                {equipments.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={pointFilter} onValueChange={setPointFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Measuring Point" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Points</SelectItem>
                {measuringPoints.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Card className="glass-card border-l-4 border-l-primary">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total</p>
            <p className="text-2xl font-bold text-primary">{filtered.length}</p>
          </CardContent>
        </Card>
        {charData.map(c => (
          <Card key={c.name} className="glass-card">
            <CardContent className="p-3">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{c.name}</p>
              <p className="text-2xl font-bold" style={{ color: c.fill }}>{c.count}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Characteristic ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={charData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 11, fontWeight: 600 }}>
                  {charData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Equipment ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={equipmentData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 11, fontWeight: 600 }}>
                  {equipmentData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Point ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={pointData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={60} label={({ name, count }) => `${name} (${count})`}>
                  {pointData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card className="glass-card">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] uppercase">Doc ID</TableHead>
                <TableHead className="text-[10px] uppercase">Equipment</TableHead>
                <TableHead className="text-[10px] uppercase">Characteristic</TableHead>
                <TableHead className="text-[10px] uppercase">Reading</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Point</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Date</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Description</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                    No measuring documents match the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map(md => (
                  <TableRow key={md.DocumentId} className="hover:bg-muted/50">
                    <TableCell className="font-mono text-xs font-medium text-primary">{md.DocumentId}</TableCell>
                    <TableCell className="text-xs">{md.Equipment}</TableCell>
                    <TableCell><Badge variant="outline" className={`text-[11px] ${charColors[md.Characteristic] || ''}`}>{md.Characteristic}</Badge></TableCell>
                    <TableCell className="text-sm font-medium">{md.CountReading} {md.Unit}</TableCell>
                    <TableCell className="hidden md:table-cell font-mono text-xs">{md.MeasuringPoint}</TableCell>
                    <TableCell className="hidden md:table-cell text-xs">{md.MeasurementDate}</TableCell>
                    <TableCell className="hidden lg:table-cell text-xs">{md.Description}</TableCell>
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

export default MeasuringDocuments;

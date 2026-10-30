import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/StatusBadges';
import { mockMeasuringPoints } from '@/data/mockData';
import { Plus, Gauge, Search, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

const pointTypes = [...new Set(mockMeasuringPoints.map(mp => mp.PointType))];
const equipments = [...new Set(mockMeasuringPoints.map(mp => mp.Equipment))];
const funcLocations = [...new Set(mockMeasuringPoints.map(mp => mp.FunctionalLocation))];
const categories = [...new Set(mockMeasuringPoints.map(mp => mp.MeasuringCategory))];

const chartColors = ['hsl(210, 70%, 55%)', 'hsl(250, 70%, 55%)', 'hsl(170, 70%, 45%)', 'hsl(30, 80%, 55%)', 'hsl(340, 70%, 55%)', 'hsl(90, 60%, 45%)'];

const typeColors: Record<string, string> = {
  Temperature: 'bg-red-100 text-red-700', Pressure: 'bg-blue-100 text-blue-700',
  'Flow Rate': 'bg-cyan-100 text-cyan-700', Vibration: 'bg-amber-100 text-amber-700',
  Level: 'bg-green-100 text-green-700', Speed: 'bg-purple-100 text-purple-700',
};

const MeasuringPoints = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const filtered = mockMeasuringPoints.filter(mp => {
    const matchSearch = mp.Description.toLowerCase().includes(search.toLowerCase()) || mp.MeasuringPointId.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === 'all' || mp.PointType === typeFilter;
    const matchEquipment = equipmentFilter === 'all' || mp.Equipment === equipmentFilter;
    const matchLocation = locationFilter === 'all' || mp.FunctionalLocation === locationFilter;
    const matchCategory = categoryFilter === 'all' || mp.MeasuringCategory === categoryFilter;
    return matchSearch && matchType && matchEquipment && matchLocation && matchCategory;
  });

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setEquipmentFilter('all');
    setLocationFilter('all');
    setCategoryFilter('all');
  };

  const hasActiveFilters = search || typeFilter !== 'all' || equipmentFilter !== 'all' || locationFilter !== 'all' || categoryFilter !== 'all';

  const typeData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(mp => { counts[mp.PointType] = (counts[mp.PointType] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(mp => { counts[mp.MeasuringCategory] = (counts[mp.MeasuringCategory] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  const locationData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(mp => { counts[mp.FunctionalLocation] = (counts[mp.FunctionalLocation] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader title="Measuring Points" description="Manage equipment measuring positions">
        <Button variant="success" onClick={() => navigate('/measuring-points/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create Point</Button>
      </PageHeader>

      {/* Filters */}
      <Card className="glass-card">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by point ID or description..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs text-muted-foreground">
                <RotateCcw className="h-3 w-3 mr-1" /> Reset
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Point Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {pointTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={equipmentFilter} onValueChange={setEquipmentFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Equipment" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Equipment</SelectItem>
                {equipments.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Func. Location" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {funcLocations.map(fl => <SelectItem key={fl} value={fl}>{fl}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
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
        {typeData.map(t => (
          <Card key={t.name} className="glass-card">
            <CardContent className="p-3">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{t.name}</p>
              <p className="text-2xl font-bold" style={{ color: t.fill }}>{t.count}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Type ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={typeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 11, fontWeight: 600 }}>
                  {typeData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Category ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 11, fontWeight: 600 }}>
                  {categoryData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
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
                <Pie data={locationData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={60} label={({ name, count }) => `${name.split('-').pop()} (${count})`}>
                  {locationData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Grid */}
      <Card className="glass-card">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] uppercase">Point ID</TableHead>
                <TableHead className="text-[10px] uppercase">Description</TableHead>
                <TableHead className="text-[10px] uppercase">Type</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Equipment</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Target</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Func. Location</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Position</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                    No measuring points match the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map(mp => (
                  <TableRow key={mp.MeasuringPointId} className="hover:bg-muted/50">
                    <TableCell className="font-mono text-xs font-medium text-primary">{mp.MeasuringPointId}</TableCell>
                    <TableCell className="text-sm">{mp.Description}</TableCell>
                    <TableCell><Badge variant="outline" className={`text-[11px] ${typeColors[mp.PointType] || ''}`}>{mp.PointType}</Badge></TableCell>
                    <TableCell className="hidden md:table-cell text-xs">{mp.Equipment}</TableCell>
                    <TableCell className="hidden md:table-cell text-xs">{mp.TargetValue} {mp.Unit}</TableCell>
                    <TableCell className="hidden lg:table-cell font-mono text-xs">{mp.FunctionalLocation}</TableCell>
                    <TableCell className="hidden lg:table-cell text-xs">{mp.MeasuringPosition}</TableCell>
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

export default MeasuringPoints;

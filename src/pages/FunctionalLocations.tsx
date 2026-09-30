import { Fragment, useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/StatusBadges';
import { Plus, MapPin, Search, RotateCcw, RefreshCw, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { toast } from 'sonner';
import {
  fetchFunctionalLocationsDisplayFromSap,
  formatSapFieldValue,
  getFunctionalLocationColumns,
  getFunctionalLocationEquipmentFieldLabels,
  getFunctionalLocationFieldLabels,
  getSapFieldValue,
  isSapCheckboxField,
  isSapChecked,
} from '@/lib/sapFunctionalLocations';
import { Checkbox } from '@/components/ui/checkbox';
import type { SapFieldMapping } from '@/lib/sapConfig';
import type { FunctionalLocation } from '@/types/sap';

const chartColors = ['hsl(210, 70%, 55%)', 'hsl(250, 70%, 55%)', 'hsl(170, 70%, 45%)', 'hsl(30, 80%, 55%)', 'hsl(340, 70%, 55%)', 'hsl(90, 60%, 45%)'];

const FunctionalLocations = () => {
  const navigate = useNavigate();
  const [locations, setLocations] = useState<FunctionalLocation[]>([]);
  const [fieldMappings, setFieldMappings] = useState<SapFieldMapping[]>([]);
  const [configuredColumns, setConfiguredColumns] = useState<string[]>([]);
  const [configuredEquipmentColumns, setConfiguredEquipmentColumns] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [plantFilter, setPlantFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [parentFilter, setParentFilter] = useState<string>('all');

  const loadFunctionalLocations = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { locations: sapLocations, fields, columns, equipmentColumns } = await fetchFunctionalLocationsDisplayFromSap();
      setLocations(sapLocations);
      setFieldMappings(fields);
      setConfiguredColumns(columns);
      setConfiguredEquipmentColumns(equipmentColumns);
      if (sapLocations.length) {
        toast.success(`Loaded ${sapLocations.length} functional locations from SAP`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load functional locations from SAP';
      setLocations([]);
      setFieldMappings([]);
      setConfiguredColumns([]);
      setConfiguredEquipmentColumns([]);
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFunctionalLocations();
  }, []);

  const objectTypes = useMemo(() => [...new Set(locations.map(fl => fl.ObjectType).filter(Boolean))], [locations]);
  const plants = useMemo(() => [...new Set(locations.map(fl => fl.MaintenancePlant).filter(Boolean))], [locations]);
  const categories = useMemo(() => [...new Set(locations.map(fl => fl.Category).filter(Boolean))], [locations]);
  const parents = useMemo(() => [...new Set(locations.map(fl => fl.ParentLocation).filter(Boolean))], [locations]);
  const tableColumns = useMemo(
    () => configuredColumns.length > 0 ? configuredColumns : getFunctionalLocationColumns(locations),
    [configuredColumns, locations],
  );
  const tableLabels = useMemo(
    () => getFunctionalLocationFieldLabels(tableColumns, fieldMappings),
    [tableColumns, fieldMappings],
  );
  const tableColumnCount = Math.max(tableColumns.length, 1);

  const filtered = locations.filter(fl => {
    const matchSearch = fl.Description.toLowerCase().includes(search.toLowerCase()) || fl.LocationId.toLowerCase().includes(search.toLowerCase());
    const matchPlant = plantFilter === 'all' || fl.MaintenancePlant === plantFilter;
    const matchType = typeFilter === 'all' || fl.ObjectType === typeFilter;
    const matchCategory = categoryFilter === 'all' || fl.Category === categoryFilter;
    const matchParent = parentFilter === 'all' || fl.ParentLocation === parentFilter;
    return matchSearch && matchPlant && matchType && matchCategory && matchParent;
  });
  const equipmentColumns = configuredEquipmentColumns;
  const equipmentLabels = useMemo(
    () => getFunctionalLocationEquipmentFieldLabels(equipmentColumns, fieldMappings),
    [equipmentColumns, fieldMappings],
  );

  const resetFilters = () => {
    setSearch('');
    setPlantFilter('all');
    setTypeFilter('all');
    setCategoryFilter('all');
    setParentFilter('all');
  };

  const hasActiveFilters = search || plantFilter !== 'all' || typeFilter !== 'all' || categoryFilter !== 'all' || parentFilter !== 'all';

  const typeData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(fl => { counts[fl.ObjectType] = (counts[fl.ObjectType] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(fl => { counts[fl.Category] = (counts[fl.Category] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  const plantData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(fl => { counts[fl.MaintenancePlant] = (counts[fl.MaintenancePlant] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader title="Functional Locations" description="Manage functional location hierarchy">
        <Button variant="outline" onClick={loadFunctionalLocations} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} /> Refresh SAP
        </Button>
        <Button onClick={() => navigate('/functional-locations/create')} className="gradient-primary border-0 text-white">
          <Plus className="h-4 w-4 mr-1" /> Create Location
        </Button>
      </PageHeader>

      {loadError && !loading && (
        <Card className="glass-card border-l-4 border-l-destructive">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
            <p className="text-sm text-muted-foreground flex-1 break-all">{loadError}</p>
            <Button variant="outline" size="sm" onClick={loadFunctionalLocations}>
              <RefreshCw className="h-3.5 w-3.5 mr-1" /> Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card className="glass-card">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by location ID or description..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs text-muted-foreground">
                <RotateCcw className="h-3 w-3 mr-1" /> Reset
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Select value={plantFilter} onValueChange={setPlantFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Plant" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Plants</SelectItem>
                {plants.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {objectTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={parentFilter} onValueChange={setParentFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Parent" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Parents</SelectItem>
                {parents.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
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
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Plant ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={plantData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={60} label={({ name, count }) => `${name} (${count})`}>
                  {plantData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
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
          <Table className="min-w-max">
            <TableHeader>
              <TableRow>
                {tableColumns.map(column => (
                  <TableHead key={column} className="whitespace-nowrap text-[10px] uppercase">
                    {tableLabels[column]}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={tableColumnCount} className="text-center text-sm text-muted-foreground py-8">
                    Loading functional locations from SAP...
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={tableColumnCount} className="text-center text-sm text-muted-foreground py-8">
                    {loadError
                      ? 'Could not load functional locations from SAP.'
                      : locations.length === 0
                        ? 'SAP returned no functional locations.'
                        : 'No functional locations match the selected filters.'}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map(fl => {
                  const equipmentRows = fl.EquipmentRows ?? [];
                  return (
                    <Fragment key={fl.LocationId}>
                      <TableRow className="hover:bg-muted/50">
                        {tableColumns.map(column => (
                          <TableCell key={column} className="max-w-72 whitespace-nowrap text-xs">
                            {column.toUpperCase() === 'TPLNR' && fl.LocationId ? (
                              <Button
                                type="button"
                                variant="link"
                                className="h-auto gap-1.5 p-0 font-mono text-xs"
                                onClick={() => navigate(`/functional-locations/${encodeURIComponent(fl.LocationId)}`, { state: { location: fl } })}
                              >
                                <MapPin className="h-3 w-3" />{formatSapFieldValue(getSapFieldValue(fl.SapFields, column))}
                              </Button>
                            ) : (
                              formatSapFieldValue(getSapFieldValue(fl.SapFields, column))
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                      {equipmentRows.length > 0 && (
                        <TableRow className="hover:bg-transparent">
                          <TableCell colSpan={tableColumnCount} className="bg-muted/20 p-3 sm:p-4">
                            <section className="overflow-hidden rounded border border-border bg-card">
                              <div className="flex min-h-9 items-center justify-between gap-3 border-b border-border bg-secondary px-3 py-2">
                                <h3 className="text-xs font-semibold text-secondary-foreground">Equipment</h3>
                                <span className="truncate font-mono text-[10px] text-muted-foreground">{fl.LocationId}</span>
                              </div>
                              <div className="overflow-x-auto">
                                <Table className="min-w-[680px] table-fixed">
                                  <TableHeader className="bg-muted/70">
                                    <TableRow className="hover:bg-transparent">
                                      {equipmentColumns.map(column => (
                                        <TableHead key={column} className={column.toUpperCase() === 'POS' ? 'w-14 px-2 text-left text-[11px] font-semibold normal-case' : 'min-w-32 px-2 text-left text-[11px] font-semibold normal-case'}>
                                          {equipmentLabels[column]}
                                        </TableHead>
                                      ))}
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {equipmentRows.map((row, rowIndex) => (
                                      <TableRow key={`${fl.LocationId}-equipment-${rowIndex}`} className="h-8 hover:bg-muted/40">
                                        {equipmentColumns.map(column => {
                                          const value = getSapFieldValue(row, column);
                                          const positionValue = ['POS', 'POSITION'].includes(column.toUpperCase()) && !formatSapFieldValue(value) ? rowIndex + 1 : value;
                                          return (
                                            <TableCell key={column} className="truncate border-r border-border/70 px-2 py-1.5 text-left text-xs last:border-r-0">
                                              {isSapCheckboxField(column) ? (
                                                <Checkbox checked={isSapChecked(value)} disabled aria-label={`${equipmentLabels[column]} row ${rowIndex + 1}`} className="mx-auto disabled:cursor-default disabled:opacity-100" />
                                              ) : formatSapFieldValue(positionValue)}
                                            </TableCell>
                                          );
                                        })}
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            </section>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default FunctionalLocations;

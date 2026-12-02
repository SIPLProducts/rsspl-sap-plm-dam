import { RingSpinner } from '@/components/shared/RingSpinner';
import { useEffect, useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/StatusBadges';
import { TablePagination, usePagination } from '@/components/shared/TablePagination';
import { Plus, Search, RotateCcw, AlertTriangle, Pencil, Eye, ChevronDown, ChevronRight, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import {
  fetchWorkCentersDisplayFromSap,
  formatWorkCenterFieldValue,
  getWorkCenterColumns,
  getWorkCenterFieldLabels,
  getWorkCenterItemColumns,
  type SapWorkCenter,
} from '@/lib/sapWorkCenter';
import type { SapFieldMapping } from '@/lib/sapConfig';

const chartColors = ['hsl(210, 70%, 55%)', 'hsl(250, 70%, 55%)', 'hsl(170, 70%, 45%)', 'hsl(30, 80%, 55%)', 'hsl(340, 70%, 55%)', 'hsl(90, 60%, 45%)'];

const fieldValue = (fields: Record<string, unknown>, key: string): unknown =>
  Object.entries(fields).find(([field]) => field.toUpperCase() === key.toUpperCase())?.[1];

const WorkCentres = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<SapWorkCenter[] | null>(null);
  const [fieldMappings, setFieldMappings] = useState<SapFieldMapping[]>([]);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [plantFilter, setPlantFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [controlKeyFilter, setControlKeyFilter] = useState<string>('all');

  const rows = data || [];
  const plants = useMemo(() => [...new Set(rows.map(wc => wc.WERKS).filter(Boolean))], [rows]);
  const categories = useMemo(() => [...new Set(rows.map(wc => wc.VERWE).filter(Boolean))], [rows]);
  const controlKeys = useMemo(() => [...new Set(rows.map(wc => wc.STEUS).filter(Boolean))], [rows]);
  const tableColumns = useMemo(() => getWorkCenterColumns(rows), [rows]);
  const itemColumns = useMemo(() => getWorkCenterItemColumns(rows), [rows]);
  const tableLabels = useMemo(() => getWorkCenterFieldLabels(tableColumns, fieldMappings), [tableColumns, fieldMappings]);
  const itemLabels = useMemo(() => getWorkCenterFieldLabels(itemColumns, fieldMappings, true), [itemColumns, fieldMappings]);
  const tableColumnCount = Math.max(tableColumns.length + 2, 1);

  const loadWorkCenters = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchWorkCentersDisplayFromSap();
      setData(result.rows);
      setFieldMappings(result.fields);
      setExpandedRows(new Set());
    } catch (e) {
      setData(null);
      setError(e instanceof Error ? e.message : 'Failed to load work centres from SAP');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkCenters();
  }, []);

  const filtered = rows.filter(wc => {
    const matchSearch = wc.KTEXT.toLowerCase().includes(search.toLowerCase()) || wc.ARBPL.toLowerCase().includes(search.toLowerCase());
    const matchPlant = plantFilter === 'all' || wc.WERKS === plantFilter;
    const matchCategory = categoryFilter === 'all' || wc.VERWE === categoryFilter;
    const matchControlKey = controlKeyFilter === 'all' || wc.STEUS === controlKeyFilter;
    return matchSearch && matchPlant && matchCategory && matchControlKey;
  });
  const pager = usePagination(filtered, filtered.length + '|' + JSON.stringify(filtered.slice(0, 1)));

  const resetFilters = () => { setSearch(''); setPlantFilter('all'); setCategoryFilter('all'); setControlKeyFilter('all'); };
  const hasActiveFilters = search || plantFilter !== 'all' || categoryFilter !== 'all' || controlKeyFilter !== 'all';

  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(wc => { counts[wc.VERWE] = (counts[wc.VERWE] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name: `Cat ${name}`, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  const plantData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(wc => { counts[wc.WERKS] = (counts[wc.WERKS] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name: `Plant ${name}`, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  const controlKeyData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(wc => { counts[wc.STEUS] = (counts[wc.STEUS] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader title="Work Centres" description="Manage maintenance work centres">
        <Button variant="info" onClick={loadWorkCenters} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} /> Refresh SAP
        </Button>
        <Button variant="success" onClick={() => navigate('/work-centres/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create</Button>
      </PageHeader>

      <Card className="glass-card">
        <CardContent className="p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Quick Actions</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { label: 'Create', hint: 'Register a new work centre', icon: Plus, url: '/work-centres/create' },
              { label: 'Change', hint: 'Update master data and capacity', icon: Pencil, url: '/work-centres/edit' },
              { label: 'Display', hint: 'Read-only view', icon: Eye, url: '/work-centres/display' },
            ].map(a => (
              <button key={a.url} type="button" onClick={() => navigate(a.url)} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/5">
                <span className="rounded-md bg-primary/10 p-2 text-primary"><a.icon className="h-4 w-4" /></span>
                <span><span className="block text-sm font-medium text-foreground">{a.label}</span><span className="block text-xs text-muted-foreground">{a.hint}</span></span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card className="glass-card">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by ID or description..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs text-muted-foreground">
                <RotateCcw className="h-3 w-3 mr-1" /> Reset
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Select value={plantFilter} onValueChange={setPlantFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Plant" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Plants</SelectItem>
                {plants.map(p => <SelectItem key={p} value={p}>Plant {p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map(c => <SelectItem key={c} value={c}>Category {c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={controlKeyFilter} onValueChange={setControlKeyFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Control Key" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Control Keys</SelectItem>
                {controlKeys.map(k => <SelectItem key={k} value={k}>{k}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading && (
        <Card className="glass-card"><CardContent className="p-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <RingSpinner className="h-4 w-4 " /> Fetching work centres from SAP...
        </CardContent></Card>
      )}

      {!loading && error && (
        <Card className="glass-card border-l-4 border-l-destructive">
          <CardContent className="p-4 space-y-2">
            <p className="text-sm font-medium flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-4 w-4" /> Could not load work centres
            </p>
            <p className="text-xs text-muted-foreground break-all">{error}</p>
            <Button size="sm" variant="outline" onClick={loadWorkCenters}>Retry</Button>
          </CardContent>
        </Card>
      )}

      {!loading && !error && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="glass-card border-l-4 border-l-primary">
              <CardContent className="p-3">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total</p>
                <p className="text-2xl font-bold text-primary">{filtered.length}</p>
              </CardContent>
            </Card>
            {categoryData.map(c => (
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
              <CardHeader className="pb-2"><CardTitle className="text-sm">By Control Key ({filtered.length})</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={controlKeyData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={60} label={({ name, count }) => `${name} (${count})`}>
                      {controlKeyData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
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
              <Table className="min-w-max">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12" />
                    {tableColumns.map(column => (
                      <TableHead key={column} className="whitespace-nowrap text-[10px] uppercase">
                        {tableLabels[column]}
                      </TableHead>
                    ))}
                    <TableHead className="text-[10px] uppercase text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={tableColumnCount} className="text-center text-sm text-muted-foreground py-8">
                        {data === null
                          ? 'Could not load work centres from SAP.'
                          : rows.length === 0
                            ? 'SAP returned no work centres.'
                            : 'No work centres match the selected filters.'}
                      </TableCell>
                    </TableRow>
                  ) : (
                    pager.pageRows.map((wc, idx) => {
                      const i = pager.offset + idx;
                      const rowKey = `${wc.ARBPL}-${wc.WERKS}-${i}`;
                      const expanded = expandedRows.has(rowKey);
                      return [
                        <TableRow key={rowKey} className="hover:bg-muted/50">
                          <TableCell className="px-2">
                            {wc.items.length > 0 && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                aria-label={`${expanded ? 'Hide' : 'Show'} capacity details for ${wc.ARBPL}`}
                                onClick={() => setExpandedRows(previous => {
                                  const next = new Set(previous);
                                  if (next.has(rowKey)) next.delete(rowKey); else next.add(rowKey);
                                  return next;
                                })}
                              >
                                {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                              </Button>
                            )}
                          </TableCell>
                          {tableColumns.map(column => (
                            <TableCell key={column} className="max-w-72 whitespace-nowrap text-xs">
                              {column.toUpperCase() === 'ARBPL' ? (
                                <Button
                                  variant="link"
                                  className="h-auto p-0 font-mono text-xs"
                                  onClick={() => navigate(`/work-centres/edit/${encodeURIComponent(wc.ARBPL)}?werks=${encodeURIComponent(wc.WERKS)}`)}
                                >
                                  {formatWorkCenterFieldValue(fieldValue(wc.SapFields, column))}
                                </Button>
                              ) : formatWorkCenterFieldValue(fieldValue(wc.SapFields, column))}
                            </TableCell>
                          ))}
                          <TableCell className="text-right whitespace-nowrap">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-xs"
                              onClick={() => navigate(`/work-centres/display/${encodeURIComponent(wc.ARBPL)}?werks=${encodeURIComponent(wc.WERKS)}`)}
                            >
                              <Eye className="h-3.5 w-3.5 mr-1" /> View
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-xs"
                              onClick={() => navigate(`/work-centres/edit/${encodeURIComponent(wc.ARBPL)}?werks=${encodeURIComponent(wc.WERKS)}`)}
                            >
                              <Pencil className="h-3.5 w-3.5 mr-1" /> Change
                            </Button>
                          </TableCell>
                        </TableRow>,
                        expanded && (
                          <TableRow key={`${rowKey}-items`}>
                            <TableCell colSpan={tableColumnCount} className="bg-muted/30 p-4">
                              <div className="mb-2 text-xs font-semibold text-foreground">Capacity details</div>
                              <Table className="min-w-max border">
                                <TableHeader>
                                  <TableRow>
                                    {itemColumns.map(column => (
                                      <TableHead key={column} className="whitespace-nowrap text-[10px] uppercase">
                                        {itemLabels[column]}
                                      </TableHead>
                                    ))}
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {wc.items.map((item, itemIndex) => (
                                    <TableRow key={`${rowKey}-item-${itemIndex}`}>
                                      {itemColumns.map(column => (
                                        <TableCell key={column} className="whitespace-nowrap text-xs">
                                          {formatWorkCenterFieldValue(fieldValue(item, column))}
                                        </TableCell>
                                      ))}
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </TableCell>
                          </TableRow>
                        ),
                      ];
                    })
                  )}
                </TableBody>
              </Table>
              <TablePagination {...pager} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default WorkCentres;

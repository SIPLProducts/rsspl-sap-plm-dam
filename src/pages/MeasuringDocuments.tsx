import { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/StatusBadges';
import { Plus, Search, RotateCcw, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { emptyMdListFilters, fetchMeasuringDocumentList, type MdListFilters, type MeasuringDocumentRow } from '@/lib/sapMeasuringDocumentList';

const chartColors = ['hsl(210, 70%, 55%)', 'hsl(250, 70%, 55%)', 'hsl(170, 70%, 45%)', 'hsl(30, 80%, 55%)', 'hsl(340, 70%, 55%)', 'hsl(90, 60%, 45%)'];

const sapFilterFields: Array<{ key: keyof MdListFilters; label: string; type?: string }> = [
  { key: 'mpt_from', label: 'Measuring Point From' }, { key: 'mpt_to', label: 'Measuring Point To' },
  { key: 'equnr_from', label: 'Equipment From' }, { key: 'equnr_to', label: 'Equipment To' },
  { key: 'date_from', label: 'Date From', type: 'date' }, { key: 'date_to', label: 'Date To', type: 'date' },
  { key: 'time_from', label: 'Time From', type: 'time' }, { key: 'time_to', label: 'Time To', type: 'time' },
  { key: 'mdocm_from', label: 'Measuring Document From' }, { key: 'mdocm_to', label: 'Measuring Document To' },
  { key: 'catlog', label: 'Catalog Type' }, { key: 'codgr', label: 'Code Group' }, { key: 'vlcod', label: 'Valuation Code' },
];

const uniq = (v: string[]) => [...new Set(v.filter(Boolean))];

const MeasuringDocuments = () => {
  const navigate = useNavigate();
  const [sapFilters, setSapFilters] = useState<MdListFilters>(emptyMdListFilters);
  const [rows, setRows] = useState<MeasuringDocumentRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('all');
  const [pointFilter, setPointFilter] = useState<string>('all');

  const runSearch = async () => {
    if (loading) return;
    setLoading(true); setError('');
    try { setRows(await fetchMeasuringDocumentList(sapFilters)); }
    catch (e) { setRows([]); setError(e instanceof Error ? e.message : 'Could not load measuring documents from SAP.'); }
    finally { setLoading(false); setSearched(true); }
  };

  const units = useMemo(() => uniq(rows.map(r => r.unit)), [rows]);
  const equipments = useMemo(() => uniq(rows.map(r => r.equipment)), [rows]);
  const points = useMemo(() => uniq(rows.map(r => r.position || r.point)), [rows]);

  const filtered = rows.filter(md => {
    const q = search.toLowerCase();
    const matchSearch = !q || md.measDoc.toLowerCase().includes(q) || md.pointText.toLowerCase().includes(q);
    return matchSearch && (unitFilter === 'all' || md.unit === unitFilter)
      && (equipmentFilter === 'all' || md.equipment === equipmentFilter)
      && (pointFilter === 'all' || (md.position || md.point) === pointFilter);
  });

  const resetFilters = () => { setSearch(''); setUnitFilter('all'); setEquipmentFilter('all'); setPointFilter('all'); };
  const hasActiveFilters = search || unitFilter !== 'all' || equipmentFilter !== 'all' || pointFilter !== 'all';

  const unitData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(md => { if (md.unit) counts[md.unit] = (counts[md.unit] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  const emptyText = loading ? 'Loading measuring documents from SAP…' : error ? error
    : !searched ? 'Enter search values and press Search to load measuring documents from SAP.'
    : rows.length === 0 ? 'No measuring documents found in SAP.' : 'No measuring documents match the selected filters.';

  return (
    <div className="space-y-6">
      <PageHeader title="Measuring Documents" description="Record and view measurement readings">
        <Button variant="success" onClick={() => navigate('/measuring-documents/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create Document</Button>
        <Button variant="outline" onClick={() => navigate('/measuring-documents/display')}><Search className="h-4 w-4 mr-1" /> Display Document</Button>
      </PageHeader>

      {/* SAP search */}
      <Card className="glass-card">
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {sapFilterFields.map(f => (
              <div key={f.key} className="space-y-1">
                <Label htmlFor={`md-${f.key}`} className="text-xs">{f.label}</Label>
                <Input id={`md-${f.key}`} type={f.type || 'text'} value={sapFilters[f.key]} onChange={e => setSapFilters(p => ({ ...p, [f.key]: e.target.value }))} onKeyDown={e => { if (e.key === 'Enter') void runSearch(); }} className="h-9 text-xs" />
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setSapFilters(emptyMdListFilters())} disabled={loading}><RotateCcw className="h-3 w-3 mr-1" /> Clear</Button>
            <Button size="sm" onClick={() => void runSearch()} disabled={loading}>{loading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Search className="h-4 w-4 mr-1" />} Search</Button>
          </div>
        </CardContent>
      </Card>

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
            <Select value={unitFilter} onValueChange={setUnitFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Unit" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Units</SelectItem>
                {units.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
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
                {points.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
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
        {unitData.map(c => (
          <Card key={c.name} className="glass-card">
            <CardContent className="p-3">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{c.name}</p>
              <p className="text-2xl font-bold" style={{ color: c.fill }}>{c.count}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      <Card className="glass-card">
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {['Measuring Document', 'Measuring Point', 'Point Description', 'Equipment', 'Date', 'Time', 'Reading', 'Difference', 'Annual Estimate', 'Created By', 'Created On', 'Cancelled'].map(h => <TableHead key={h} className="text-[10px] uppercase whitespace-nowrap">{h}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={12} className={`text-center text-sm py-8 ${error ? 'text-destructive' : 'text-muted-foreground'}`}>{emptyText}</TableCell>
                </TableRow>
              ) : (
                filtered.map((md, i) => (
                  <TableRow key={`${md.measDoc}-${i}`} className="hover:bg-muted/50">
                    <TableCell className="font-mono text-xs font-medium text-primary">{md.measDoc}</TableCell>
                    <TableCell className="font-mono text-xs">{md.position || md.point}{md.position && md.point ? <span className="text-muted-foreground"> ({md.point})</span> : null}</TableCell>
                    <TableCell className="text-xs">{md.pointText}</TableCell>
                    <TableCell className="text-xs">{md.equipment}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap">{md.date}</TableCell>
                    <TableCell className="text-xs">{md.time}</TableCell>
                    <TableCell className="text-sm font-medium whitespace-nowrap">{md.counter || md.reading} {md.unit}</TableCell>
                    <TableCell className="text-xs">{md.difference}</TableCell>
                    <TableCell className="text-xs">{md.annualEstimate}</TableCell>
                    <TableCell className="text-xs">{md.createdBy}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap">{[md.createdOn, md.createdAt].filter(Boolean).join(' ')}</TableCell>
                    <TableCell>{md.cancelled ? <Badge variant="outline" className="text-[11px]">Cancelled</Badge> : null}</TableCell>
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

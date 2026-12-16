import { useState, useEffect, useMemo, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/StatusBadges';
import { Plus, Search, RotateCcw, Loader2, Undo2 } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { confirmDialog } from '@/components/shared/ConfirmDialog';
import Swal from 'sweetalert2';
import { reverseMeasuringDocument } from '@/lib/sapMeasuringDocumentReverse';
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

const tableColumns = ['Measuring Document', 'Measuring Point', 'Mea. Point Description', 'Measuring position', 'Equipment', 'Date', 'Time', 'Reading', 'Difference', 'Annual Estimate', 'Created By', 'Created On', 'Cancelled'] as const;
const frozenLastPosition = 3; // Select, Measuring Document, Measuring Point, Mea. Point Description.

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
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const headRefs = useRef<(HTMLTableCellElement | null)[]>([]);
  const [frozenLefts, setFrozenLefts] = useState<number[]>([]);
  useLayoutEffect(() => {
    const measure = () => {
      const lefts: number[] = [];
      let accumulated = 0;
      for (let position = 0; position <= frozenLastPosition; position += 1) {
        lefts.push(accumulated);
        accumulated += headRefs.current[position]?.offsetWidth || 0;
      }
      setFrozenLefts(previous => previous.length === lefts.length && previous.every((value, index) => value === lefts[index]) ? previous : lefts);
    };
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    headRefs.current.slice(0, frozenLastPosition + 1).forEach(cell => cell && observer?.observe(cell));
    return () => observer?.disconnect();
  });

  // Position 0 is Select; positions 1–13 follow tableColumns. Only 0–3 are frozen.
  const frozenCell = (position: number, head: boolean, active = false) => {
    if (position > frozenLastPosition) return { className: '', style: undefined as CSSProperties | undefined };
    const last = position === frozenLastPosition;
    const shadow = head
      ? (last ? 'shadow-[inset_-1px_0_0_hsl(var(--border))]' : '')
      : (last ? 'shadow-[inset_0_1px_0_hsl(var(--border)),inset_-1px_0_0_hsl(var(--border))]' : 'shadow-[inset_0_1px_0_hsl(var(--border))]');
    // Sticky headers use the opaque app-wide header rule; body cells paint their own base and state tint.
    const tint = !head && active ? 'linear-gradient(hsl(var(--primary)/0.1),hsl(var(--primary)/0.1))' : '';
    return {
      className: `sticky ${head ? 'z-20' : 'z-10'} ${head || active ? '' : 'group-hover:bg-[linear-gradient(hsl(var(--primary)/0.05),hsl(var(--primary)/0.05))]'} ${shadow}`.trim(),
      style: (head
        ? { left: frozenLefts[position] ?? 0 }
        : { left: frozenLefts[position] ?? 0, backgroundColor: 'hsl(var(--card))', ...(tint ? { backgroundImage: tint } : {}) }) as CSSProperties,
    };
  };

  const runSearch = async () => {
    if (loading) return;
    setLoading(true); setError(''); setSelected(new Set());
    try { setRows(await fetchMeasuringDocumentList(sapFilters)); }
    catch (e) { setRows([]); setError(e instanceof Error ? e.message : 'Could not load measuring documents from SAP.'); }
    finally { setLoading(false); setSearched(true); }
  };

  useEffect(() => { void runSearch(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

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

  const selectedDocs = rows.map(r => r.measDoc).filter(d => selected.has(d));
  const allShownSelected = filtered.length > 0 && filtered.every(r => selected.has(r.measDoc));
  const toggleRow = (doc: string, on: boolean) => setSelected(prev => { const n = new Set(prev); on ? n.add(doc) : n.delete(doc); return n; });
  const toggleAll = (on: boolean) => setSelected(prev => { const n = new Set(prev); filtered.forEach(r => on ? n.add(r.measDoc) : n.delete(r.measDoc)); return n; });
  const [reversing, setReversing] = useState(false);
  const handleReverse = async () => {
    const docs = uniq(selectedDocs);
    if (docs.length !== 1 || reversing) return;
    const ok = await confirmDialog({ title: 'Reverse Indicator Set', description: `Set reverse indicator for document ${docs[0]}?`, confirmText: 'Continue' });
    if (!ok) return;
    setReversing(true);
    try {
      const r = await reverseMeasuringDocument(docs[0]);
      await Swal.fire({ icon: r.ok ? 'success' : (r.type === 'E' || r.type === 'A' || !r.type) ? 'error' : 'warning', title: 'Reverse Indicator Set', text: r.message, confirmButtonColor: 'hsl(var(--primary))' });
      if (r.ok) { setSelected(new Set()); void runSearch(); }
    } catch (e) {
      await Swal.fire({ icon: 'error', title: 'Reverse Indicator Set', text: e instanceof Error ? e.message : 'Request failed.', confirmButtonColor: 'hsl(var(--primary))' });
    } finally { setReversing(false); }
  };

  const resetFilters = () => { setSearch(''); setUnitFilter('all'); setEquipmentFilter('all'); setPointFilter('all'); };
  const hasActiveFilters = search || unitFilter !== 'all' || equipmentFilter !== 'all' || pointFilter !== 'all';

  const emptyText = loading ? 'Loading measuring documents from SAP…' : error ? error
    : !searched ? 'Loading measuring documents from SAP…'
    : rows.length === 0 ? 'No measuring documents found in SAP.' : 'No measuring documents match the selected filters.';

  return (
    <div className="space-y-6">
      <PageHeader title="Measuring Documents" description="Record and view measurement readings">
        <Button variant="success" onClick={() => navigate('/measuring-documents/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create Document</Button>
        <Button variant="outline" disabled={uniq(selectedDocs).length > 1} title={uniq(selectedDocs).length > 1 ? 'Select one document' : undefined} onClick={() => { const d = uniq(selectedDocs); navigate(d.length === 1 ? `/measuring-documents/display?doc=${encodeURIComponent(d[0])}` : '/measuring-documents/display'); }}><Search className="h-4 w-4 mr-1" /> Display Document</Button>
        <Button variant="outline" disabled={uniq(selectedDocs).length !== 1 || reversing} title={uniq(selectedDocs).length > 1 ? 'Select one document' : undefined} onClick={handleReverse}>{reversing ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Undo2 className="h-4 w-4 mr-1" />} Reverse Indicator Set{selectedDocs.length > 1 ? ' (select one)' : ''}</Button>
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
                <RotateCcw className="h-4 w-4 mr-1" /> Reset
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

      {/* Table */}
      <Card className="glass-card">
        <CardContent className="p-0 overflow-x-auto">
          <Table className="measuring-documents-table">
            <TableHeader>
              <TableRow>
                <TableHead ref={cell => { headRefs.current[0] = cell; }} style={frozenCell(0, true).style} className={`w-10 ${frozenCell(0, true).className}`}><Checkbox aria-label="Select all documents" checked={allShownSelected} onCheckedChange={v => toggleAll(v === true)} disabled={!filtered.length} /></TableHead>
                {tableColumns.map((heading, index) => {
                  const position = index + 1;
                  const frozen = frozenCell(position, true);
                  const headerGroup = position >= 4 && position <= 7 ? 'context' : position >= 8 && position <= 10 ? 'values' : 'identity';
                  return <TableHead key={heading} data-header-group={headerGroup} ref={cell => { headRefs.current[position] = cell; }} style={frozen.style} className={`text-[10px] uppercase whitespace-nowrap ${frozen.className}`}>{heading}</TableHead>;
                })}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={14} className={`text-center text-sm py-8 ${error ? 'text-destructive' : 'text-muted-foreground'}`}>{emptyText}</TableCell>
                </TableRow>
              ) : (
                filtered.map((md, i) => {
                  const active = selected.has(md.measDoc);
                  const selectFrozen = frozenCell(0, false, active);
                  const documentFrozen = frozenCell(1, false, active);
                  const pointFrozen = frozenCell(2, false, active);
                  const descriptionFrozen = frozenCell(3, false, active);
                  return (
                  <TableRow key={`${md.measDoc}-${i}`} className="group hover:bg-muted/50" data-state={active ? 'selected' : undefined}>
                    <TableCell style={selectFrozen.style} className={selectFrozen.className}><Checkbox aria-label={`Select document ${md.measDoc}`} checked={active} onCheckedChange={v => toggleRow(md.measDoc, v === true)} /></TableCell>
                    <TableCell style={documentFrozen.style} className={`font-mono text-xs font-medium text-primary ${documentFrozen.className}`}>{md.measDoc}</TableCell>
                    <TableCell style={pointFrozen.style} className={`font-mono text-xs ${pointFrozen.className}`}>{md.point}</TableCell>
                    <TableCell style={descriptionFrozen.style} className={`text-xs ${descriptionFrozen.className}`}>{md.pointText}</TableCell>
                    <TableCell className="font-mono text-xs">{md.position}</TableCell>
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

export default MeasuringDocuments;

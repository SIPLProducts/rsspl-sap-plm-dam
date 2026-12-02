import { RingSpinner } from '@/components/shared/RingSpinner';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, RotateCcw, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { RGP_DEPARTMENTS } from './RgpCreateScreen';
import { EMPTY_REPORT_FILTERS, fetchRgpReport, findRlReportConfig, validateRgpReportFilters, type RgpReportFilters } from '@/lib/sapRgpReport';
import type { RgpRecord } from '@/lib/sapRgpChange';
import { PlantF4Input } from '@/components/shared/PlantF4Input';
import { SAP_PLANTS, getPlantName } from '@/lib/sapPlantMaster';

const PAGE = 20;
const ALL = '__all__';
const toDDMMYYYY = (iso: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; };
const STATUS: Record<string, string> = { P: 'Pending', A: 'Approved', R: 'Rejected' };

const RangeField = ({ label, low, high, onLow, onHigh, type = 'text', max, list, hint }: { label: string; low: string; high: string; onLow: (v: string) => void; onHigh: (v: string) => void; type?: string; max?: number; list?: string; hint?: (v: string) => string }) => (
  <div className="space-y-1.5">
    <Label>{label}</Label>
    <div className="flex items-center gap-2">
      {list === 'report-plant-list' ? <PlantF4Input placeholder="From" value={low} onChange={onLow} aria-label={`${label} from`} /> : <Input type={type} maxLength={max} list={list} placeholder="From" value={low} onChange={e => onLow(e.target.value)} aria-label={`${label} from`} />}
      <span className="text-xs text-muted-foreground">to</span>
      {list === 'report-plant-list' ? <PlantF4Input placeholder="To" value={high} onChange={onHigh} aria-label={`${label} to`} /> : <Input type={type} maxLength={max} list={list} placeholder="To" value={high} onChange={e => onHigh(e.target.value)} aria-label={`${label} to`} />}
    </div>
    {hint && (hint(low) || hint(high)) && <div className="flex gap-2 text-xs text-muted-foreground"><span className="flex-1 truncate">{hint(low)}</span><span className="w-4" /><span className="flex-1 truncate">{hint(high)}</span></div>}
  </div>
);

const RgpReportScreen = () => {
  const navigate = useNavigate();
  const [f, setF] = useState<RgpReportFilters>(EMPTY_REPORT_FILTERS);
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState<RgpRecord[] | null>(null);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const set = (k: keyof RgpReportFilters) => (v: string) => setF(p => ({ ...p, [k]: v }));

  const search = async () => {
    const config = findRlReportConfig();
    if (!config) { toast.error('No active "RL Report" API found in SAP API Settings.'); return; }
    const invalid = validateRgpReportFilters(f);
    if (invalid) { setError(invalid); return; }
    setLoading(true); setError(''); setRecords(null); setPage(0);
    try { setRecords(await fetchRgpReport(config, f)); }
    catch (err) { setError(err instanceof Error ? err.message : String(err)); }
    finally { setLoading(false); }
  };
  const reset = () => { setF(EMPTY_REPORT_FILTERS); setRecords(null); setError(''); setPage(0); };

  const pages = records ? Math.max(1, Math.ceil(records.length / PAGE)) : 1;
  const shown = useMemo(() => records?.slice(page * PAGE, page * PAGE + PAGE) ?? [], [records, page]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/gate-pass/rgp')} aria-label="Back"><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">REQUISITION LETTER RETURNABLE GATE PASS — REPORT</h1>
            <p className="text-sm text-muted-foreground">Search requisition letters</p>
          </div>
        </div>
        <Badge variant="secondary" className="w-fit font-mono">T-Code: ZPM_RGPRL</Badge>
      </div>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Filters</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-xl gap-4">
            <RangeField label="Plant" low={f.plantLow} high={f.plantHigh} onLow={set('plantLow')} onHigh={set('plantHigh')} max={4} list="report-plant-list" hint={getPlantName} />
            <datalist id="report-plant-list">{SAP_PLANTS.map(pl => <option key={pl.code} value={pl.code}>{pl.name}</option>)}</datalist>
            <RangeField label="Date" type="date" low={f.dateLow} high={f.dateHigh} onLow={set('dateLow')} onHigh={set('dateHigh')} />
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select value={f.department || ALL} onValueChange={v => set('department')(v === ALL ? '' : v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All departments</SelectItem>
                  {RGP_DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <RangeField label="Maintenance Order" low={f.orderLow} high={f.orderHigh} onLow={set('orderLow')} onHigh={set('orderHigh')} max={12} />
            <RangeField label="Purchase Order" low={f.poLow} high={f.poHigh} onLow={set('poLow')} onHigh={set('poHigh')} max={10} />
          </div>
          <div className="flex max-w-xl justify-end gap-2">
            <Button variant="warning" onClick={reset} disabled={loading}><RotateCcw className="mr-2 h-4 w-4" />Reset</Button>
            <Button onClick={search} disabled={loading}>{loading ? <RingSpinner className="mr-2 h-4 w-4 " /> : <Search className="mr-2 h-4 w-4" />}{loading ? 'Searching…' : 'Search'}</Button>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>

      {records && (
        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Results ({records.length})</CardTitle></CardHeader>
          <CardContent>
            {records.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No requisition letters match these filters.</p> : (<>
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full min-w-[1100px] text-sm">
                  <thead><tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                    {['RL No.', 'Plant', 'Department', 'Date', 'Requester', 'Maint. Order', 'Purchase Order', 'Materials', 'Purpose', 'Return Date', 'Vehicle No.', 'Status', ''].map(h => <th key={h} className="p-2 whitespace-nowrap">{h}</th>)}
                  </tr></thead>
                  <tbody>{shown.map(r => (
                    <tr key={r.rlNo} className="border-b last:border-0 align-top">
                      <td className="p-2 font-mono">{r.rlNo}</td>
                      <td className="p-2">{r.plant}{(r.plantName || getPlantName(r.plant)) && <div className="text-xs text-muted-foreground">{r.plantName || getPlantName(r.plant)}</div>}</td>
                      <td className="p-2">{r.department}</td>
                      <td className="p-2 whitespace-nowrap">{toDDMMYYYY(r.passDate)}</td>
                      <td className="p-2">{r.reqName}</td>
                      <td className="p-2">{r.order}</td>
                      <td className="p-2">{r.po}</td>
                      <td className="p-2">{r.rows.filter(i => i.code || i.desc).map((i, n) => <div key={n} className="whitespace-nowrap">{i.code || i.desc}{i.code && i.desc ? ` – ${i.desc}` : ''}: {i.qty} {i.uom}</div>)}</td>
                      <td className="p-2">{r.purpose}</td>
                      <td className="p-2 whitespace-nowrap">{toDDMMYYYY(r.returnDate)}</td>
                      <td className="p-2">{r.vehicle}</td>
                      <td className="p-2"><Badge variant="outline">{STATUS[r.status.toUpperCase()] || r.status}</Badge></td>
                      <td className="p-2"><Button size="sm" variant="ghost" onClick={() => navigate(`/gate-pass/rgp/display?rl=${encodeURIComponent(r.rlNo)}`)} aria-label={`Display ${r.rlNo}`}><Eye className="h-4 w-4" /></Button></td>
                    </tr>))}</tbody>
                </table>
              </div>
              {pages > 1 && (
                <div className="mt-3 flex items-center justify-end gap-2 text-sm">
                  <Button size="icon" variant="outline" disabled={page === 0} onClick={() => setPage(p => p - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
                  <span>Page {page + 1} of {pages}</span>
                  <Button size="icon" variant="outline" disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button>
                </div>
              )}
            </>)}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default RgpReportScreen;

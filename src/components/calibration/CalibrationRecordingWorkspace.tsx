import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ClipboardCheck, Download, Eye, ListChecks, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { calDate } from '@/lib/sapCalibration';
import { CalibrationPlantInput } from './CalibrationPlantInput';
import { CalibrationRecordingDate } from './CalibrationRecordingDate';
import { CalibrationCharacteristics, CalibrationRecordingActions } from './CalibrationCharacteristics';
import { fetchInspectionLots, fetchLotCharacteristics, fetchUsageDecisionDetail } from '@/lib/sapCalibrationRecording';
import { decisionColumns, recordingColumns, filterCalibrationLots, type CalibrationLot } from './calibrationRecordingData';

export interface RecordingFilters { plant: string; fromDate: string; toDate: string; inspectionType: string }

/** Presentation only: the future SAP adapter supplies records; never use spreadsheet sample rows as live data. */
export function CalibrationRecordingWorkspace({ decision = false, loadLots = fetchInspectionLots }: {
  decision?: boolean;
  loadLots?: (filters: RecordingFilters) => Promise<CalibrationLot[]>;
}) {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<RecordingFilters>({ plant: '', fromDate: '', toDate: '', inspectionType: '14' });
  const [rows, setRows] = useState<CalibrationLot[]>([]);
  const [selected, setSelected] = useState<CalibrationLot | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [requested, setRequested] = useState(false);
  const [viewResults, setViewResults] = useState(false);
  const [testEquipment, setTestEquipment] = useState<CalibrationLot | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [systemDate, setSystemDate] = useState('');
  const openLot = async (row: CalibrationLot) => {
    setSelected({ ...row }); setError(''); setSystemDate(''); setDetailLoading(true);
    try {
      if (decision) {
        const [d, characteristics] = await Promise.all([fetchUsageDecisionDetail(row.inspectionLot), fetchLotCharacteristics(row.inspectionLot).catch(() => [])]);
        setSystemDate(d.systemDate);
        setSelected(cur => cur?.inspectionLot === row.inspectionLot ? { ...cur, orderNo: d.orderNo || cur.orderNo, equipmentNo: d.equipmentNo || cur.equipmentNo, equipmentDescription: d.equipmentDescription || cur.equipmentDescription, plant: d.plant || cur.plant, completionDate: d.completionDate, udCode: cur.udCode || d.codes[0]?.code || '', valuation: cur.valuation || d.codes[0]?.valuation || '', characteristics } : cur);
      } else {
        const characteristics = await fetchLotCharacteristics(row.inspectionLot);
        setSelected(cur => cur?.inspectionLot === row.inspectionLot ? { ...cur, characteristics } : cur);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load inspection lot details.'); }
    finally { setDetailLoading(false); }
  };
  const visible = useMemo(() => filterCalibrationLots(rows, query), [rows, query]);
  const columns: ReadonlyArray<readonly [typeof recordingColumns[number][0], string]> = decision ? decisionColumns : recordingColumns;
  const title = decision ? 'Usage Decision' : 'Results Recording';
  const Icon = decision ? ClipboardCheck : ListChecks;
  const updateFilter = (key: keyof RecordingFilters, value: string) => {
    setFilters(current => ({ ...current, [key]: value }));
    setRows([]); setSelected(null); setError(''); setRequested(false);
  };
  const getDetails = async () => {
    if (loading) return;
    setSelected(null); setRows([]); setError(''); setRequested(true);
    if (!loadLots) { setError('SAP API is not connected yet. Inspection lot data is unavailable.'); return; }
    setLoading(true);
    try { setRows(await loadLots(filters)); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to load inspection lots.'); }
    finally { setLoading(false); }
  };
  const field = (label: string, value: string, editable = false, onChange?: (value: string) => void) => <div className="min-w-0 space-y-1.5" key={label}><Label htmlFor={`ud-${label.replace(/ /g, '-')}`}>{label}</Label><Input id={`ud-${label.replace(/ /g, '-')}`} value={value} readOnly={!editable} disabled={!selected} className={!editable ? 'bg-muted/50' : ''} onChange={e => onChange?.(e.target.value)} /></div>;
  return <div className="min-w-0 space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-3"><h1 className="flex items-center gap-2 text-2xl font-bold"><Icon className="h-6 w-6 text-primary" />{title}</h1><Button variant="outline" onClick={() => navigate('/calibration')}><ArrowLeft className="mr-2 h-4 w-4" />Back to Calibration</Button></header>
    <section aria-label="Inspection lot filters" className="grid gap-4 border-y border-border py-5 sm:grid-cols-2 xl:grid-cols-5">
      <div className="space-y-1.5"><Label htmlFor="cal-plant">Plant</Label><CalibrationPlantInput value={filters.plant} onChange={plant => updateFilter('plant', plant)} onSelect={plant => updateFilter('plant', plant.code)} /></div>
      <div className="space-y-1.5"><Label htmlFor="cal-from">From Date</Label><CalibrationRecordingDate id="cal-from" value={filters.fromDate} onChange={date => updateFilter('fromDate', date)} /></div>
      <div className="space-y-1.5"><Label htmlFor="cal-to">To Date</Label><CalibrationRecordingDate id="cal-to" value={filters.toDate} onChange={date => updateFilter('toDate', date)} /></div>
      {!decision && <div className="space-y-1.5"><Label htmlFor="cal-inspection-type">Inspection Type</Label><Input id="cal-inspection-type" value={filters.inspectionType} onChange={e => updateFilter('inspectionType', e.target.value)} /></div>}
      <div className="flex items-end"><Button variant="outline" disabled={loading} onClick={() => void getDetails()}><Download className="mr-2 h-4 w-4" />{loading ? 'Loading…' : 'Get Details'}</Button></div>
    </section>
    {error && <Alert variant="destructive" className="bg-destructive/10"><AlertCircle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription></Alert>}
    <section aria-label="Inspection lots" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-base font-semibold">Inspection Lots</h2><div className="w-full space-y-1.5 sm:w-80"><Label htmlFor="cal-filter-order">Filter Order</Label><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input id="cal-filter-order" className="pl-9" value={query} onChange={e => setQuery(e.target.value)} /></div></div></div>
      <div className="overflow-x-auto rounded-md border border-border"><Table className={decision ? 'min-w-[800px]' : 'min-w-[1300px]'}><TableHeader><TableRow className="bg-muted/50">{columns.map(([key, label]) => <TableHead key={key} className="whitespace-nowrap">{label}</TableHead>)}</TableRow></TableHeader><TableBody>
        {!visible.length ? <TableRow><TableCell colSpan={columns.length} className="h-28 text-left text-muted-foreground">{loading ? 'Loading inspection lots…' : rows.length ? 'No matching inspection lots.' : requested && !error ? 'No inspection lots found.' : 'No inspection lots loaded.'}</TableCell></TableRow> : visible.map(row => <TableRow key={`${row.plant}-${row.inspectionLot}`} className={selected?.inspectionLot === row.inspectionLot && selected?.plant === row.plant ? 'bg-muted/50' : ''}>{columns.map(([key]) => <TableCell key={key}>{key === 'inspectionLot' ? <Button variant="link" className="h-auto p-0" onClick={() => void openLot(row)}>{row.inspectionLot}</Button> : key === 'testEquipment' ? <Button variant="outline" size="sm" onClick={() => setTestEquipment(row)}><Eye className="mr-1 h-4 w-4" />View</Button> : key === 'lotCreatedDate' ? calDate(row[key]) : row[key]}</TableCell>)}</TableRow>)}</TableBody></Table></div>
    </section>
    {decision ? <section aria-label="Usage decision details" className="space-y-4 border-t border-border pt-5"><h2 className="text-base font-semibold">Usage Decision Details{detailLoading ? ' — Loading…' : ''}</h2><div className="grid gap-4 sm:grid-cols-2">
      {field('Inspection Lot', selected?.inspectionLot || '')}{field('Order No', selected?.orderNo || '')}
      {field('Equipment No', selected?.equipmentNo || '')}{field('Equipment Description', selected?.equipmentDescription || '')}
      {field('Plant', selected?.plant || '')}{field('Completion Date', selected ? calDate(selected.completionDate) : '')}{field('System Date', selected ? calDate(systemDate) : '')}
      {field('UD Code', selected?.udCode || '', true, value => setSelected(row => row ? { ...row, udCode: value } : row))}
      <div className="flex items-end"><Button variant="outline" disabled={!selected} onClick={() => setViewResults(true)}><Eye className="mr-2 h-4 w-4" />Result Recording View</Button></div>
      {field('Valuation', selected?.valuation || '', true, value => setSelected(row => row ? { ...row, valuation: value } : row))}
    </div><CalibrationRecordingActions decision /></section> : <section aria-label="Characteristic details" className="space-y-4 border-t border-border pt-5"><h2 className="text-base font-semibold">Characteristics{selected ? ` — ${selected.inspectionLot}` : ''}{detailLoading ? ' (Loading…)' : ''}</h2><CalibrationCharacteristics key={selected?.inspectionLot || 'empty'} rows={selected?.characteristics || []} onChange={characteristics => setSelected(row => row ? { ...row, characteristics } : row)} /><CalibrationRecordingActions /></section>}
    <Dialog open={viewResults} onOpenChange={setViewResults}><DialogContent aria-describedby={undefined} className="max-h-[85vh] max-w-5xl overflow-y-auto"><DialogHeader><DialogTitle>Result Recording — {selected?.inspectionLot}</DialogTitle></DialogHeader><CalibrationCharacteristics rows={selected?.characteristics || []} readOnly /></DialogContent></Dialog>
    <Dialog open={!!testEquipment} onOpenChange={open => { if (!open) setTestEquipment(null); }}><DialogContent aria-describedby={undefined}><DialogHeader><DialogTitle>Test Equipment</DialogTitle></DialogHeader><p className="break-words text-sm">{testEquipment?.testEquipment || 'No test equipment available.'}</p></DialogContent></Dialog>
  </div>;
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ClipboardCheck, Download, Eye, ListChecks, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Swal from 'sweetalert2';
import { calDate } from '@/lib/sapCalibration';
import { CalibrationPlantInput } from './CalibrationPlantInput';
import { CalibrationRecordingDate } from './CalibrationRecordingDate';
import { CalibrationCharacteristics, CalibrationRecordingActions } from './CalibrationCharacteristics';
import { fetchInspectionLots, fetchRecordingLots, fetchLotCharacteristics, fetchUsageDecisionDetail, fetchCharacteristicSplit, saveRecordingResults, submitRecordingLot, saveUsageDecision, submitUsageDecision, type UdCode } from '@/lib/sapCalibrationRecording';
import { CalibrationTestEquipment } from './CalibrationTestEquipment';
import { decisionColumns, recordingColumns, filterCalibrationLots, type CalibrationLot } from './calibrationRecordingData';

export interface RecordingFilters { plant: string; fromDate: string; toDate: string; inspectionType: string }

/** Shared QA32 read workspace; write actions require separately documented contracts. */
export function CalibrationRecordingWorkspace({ decision = false, loadLots = decision ? fetchInspectionLots : fetchRecordingLots,
  loadCharacteristics = fetchLotCharacteristics, loadDecision = fetchUsageDecisionDetail, loadSplit = fetchCharacteristicSplit }: {
  loadSplit?: typeof fetchCharacteristicSplit;
  decision?: boolean;
  loadLots?: (filters: RecordingFilters) => Promise<CalibrationLot[]>;
  loadCharacteristics?: typeof fetchLotCharacteristics;
  loadDecision?: typeof fetchUsageDecisionDetail;
}) {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<RecordingFilters>({ plant: '', fromDate: '', toDate: '', inspectionType: '14' });
  const operation = '0010';
  const [rows, setRows] = useState<CalibrationLot[]>([]);
  const [selected, setSelected] = useState<CalibrationLot | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [requested, setRequested] = useState(false);
  const [viewResults, setViewResults] = useState(false);
  const [testEquipment, setTestEquipment] = useState<CalibrationLot | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [udDone, setUdDone] = useState('');
  const [codes, setCodes] = useState<UdCode[]>([]);
  const [writing, setWriting] = useState(false);
  const writeBusy = useRef(false);
  const write = async (action: () => Promise<string>, reloadRecording = false) => {
    if (writeBusy.current) return;
    writeBusy.current = true;
    const lot = selected?.inspectionLot;
    const sequence = detailSequence.current;
    setWriting(true);
    try {
      const message = await action();
      if (reloadRecording && lot && sequence === detailSequence.current) {
        try {
          const characteristics = await loadCharacteristics(lot, operation);
          if (sequence === detailSequence.current) setSelected(row => row?.inspectionLot === lot ? { ...row, characteristics } : row);
        } catch (e) {
          if (sequence === detailSequence.current) setError(`Saved, but recorded values could not be reloaded: ${e instanceof Error ? e.message : 'SAP read failed.'}`);
        }
      }
      await Swal.fire({ icon: 'success', text: message });
    }
    catch (e) { await Swal.fire({ icon: 'error', text: e instanceof Error ? e.message : 'SAP request failed.' }); }
    finally { writeBusy.current = false; setWriting(false); }
  };
  const listSequence = useRef(0);
  const detailSequence = useRef(0);
  const listBusy = useRef(false);
  const resultsBusy = useRef(false);
  useEffect(() => () => { listSequence.current++; detailSequence.current++; }, []);
  const clearDetail = () => {
    detailSequence.current++; resultsBusy.current = false;
    setSelected(null); setCodes([]); setUdDone('');
    setDetailLoading(false); setResultsLoading(false); setViewResults(false);
  };
  const openLot = async (row: CalibrationLot) => {
    clearDetail();
    const sequence = ++detailSequence.current;
    setSelected({ ...row, characteristics: [] }); setError(''); setDetailLoading(true);
    try {
      if (decision) {
        const d = await loadDecision(row.inspectionLot);
        if (sequence !== detailSequence.current) return;
        setCodes(d.codes); setUdDone(d.udDone);
        setSelected({ ...row, orderNo: d.orderNo || row.orderNo, equipmentNo: d.equipmentNo || row.equipmentNo,
          equipmentDescription: d.equipmentDescription || row.equipmentDescription, plant: d.plant || row.plant,
          completionDate: d.completionDate, udCode: d.udCode, valuation: d.valuation, characteristics: [] });
        if (d.unmappedCodes) setError('SAP returned usage decision codes with undocumented fields. Please provide a complete usage decision detail response.');
      } else {
        const characteristics = await loadCharacteristics(row.inspectionLot, operation);
        if (sequence !== detailSequence.current) return;
        setSelected({ ...row, characteristics });
      }
    } catch (e) {
      if (sequence === detailSequence.current) { setSelected(null); setError(e instanceof Error ? e.message : 'Unable to load inspection lot details.'); }
    } finally { if (sequence === detailSequence.current) setDetailLoading(false); }
  };
  const openResults = async () => {
    if (!selected || detailLoading || resultsBusy.current) return;
    const sequence = detailSequence.current;
    resultsBusy.current = true; setResultsLoading(true); setError('');
    try {
      const characteristics = await loadCharacteristics(selected.inspectionLot, operation);
      if (sequence !== detailSequence.current) return;
      setSelected(row => row ? { ...row, characteristics } : row); setViewResults(true);
    } catch (e) { if (sequence === detailSequence.current) setError(e instanceof Error ? e.message : 'Unable to load inspection results.'); }
    finally { if (sequence === detailSequence.current) { resultsBusy.current = false; setResultsLoading(false); } }
  };
  const visible = useMemo(() => filterCalibrationLots(rows, query), [rows, query]);
  const columns: ReadonlyArray<readonly [typeof recordingColumns[number][0], string]> = decision ? decisionColumns : recordingColumns;
  const title = decision ? 'Usage Decision' : 'Results Recording';
  const Icon = decision ? ClipboardCheck : ListChecks;
  const updateFilter = (key: keyof RecordingFilters, value: string) => {
    listSequence.current++; listBusy.current = false; setLoading(false);
    setFilters(current => ({ ...current, [key]: value }));
    setRows([]); clearDetail(); setTestEquipment(null); setError(''); setRequested(false);
  };
  const getDetails = async () => {
    if (listBusy.current) return;
    listBusy.current = true;
    const sequence = ++listSequence.current;
    clearDetail(); setRows([]); setError(''); setRequested(true); setLoading(true);
    try { const lots = await loadLots(filters); if (sequence === listSequence.current) setRows(lots); }
    catch (e) { if (sequence === listSequence.current) setError(e instanceof Error ? e.message : 'Unable to load inspection lots.'); }
    finally { if (sequence === listSequence.current) { listBusy.current = false; setLoading(false); } }
  };
  const field = (label: string, value: string, editable = false, onChange?: (value: string) => void) => <div className="min-w-0 space-y-1.5" key={label}><Label htmlFor={`ud-${label.replace(/ /g, '-')}`}>{label}</Label><Input id={`ud-${label.replace(/ /g, '-')}`} value={value} readOnly={!editable} disabled={!selected || detailLoading} className={!editable ? 'bg-muted/50' : ''} onChange={e => onChange?.(e.target.value)} /></div>;
  return <div className="calibration-data-tables min-w-0 space-y-6">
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
      {field('Plant', selected?.plant || '')}{field('Completion Date', selected ? calDate(selected.completionDate) : '')}
      <div className="space-y-1.5"><Label htmlFor="ud-code">UD Code</Label><select id="ud-code" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" disabled={!selected || detailLoading || !codes.length} value={selected?.udCode || ''} onChange={e => { const code = codes.find(c => c.code === e.target.value); setSelected(row => row ? { ...row, udCode: e.target.value, valuation: code?.valuation || '' } : row); }}><option value="">Select</option>{selected?.udCode && !codes.some(c => c.code === selected.udCode) && <option value={selected.udCode}>{selected.udCode}</option>}{codes.map((code, index) => <option key={`${code.code}-${index}`} value={code.code}>{code.text ? `${code.code} — ${code.text}` : code.code}</option>)}</select></div>
      <div className="flex items-end"><Button variant="outline" disabled={!selected || detailLoading || resultsLoading} onClick={() => void openResults()}><Eye className="mr-2 h-4 w-4" />{resultsLoading ? 'Loading…' : 'Result Recording View'}</Button></div>
      {field('Valuation', selected?.valuation || '')}{field('Usage Decision Completed', udDone === 'X' ? 'Yes' : udDone ? udDone : '')}
    </div><CalibrationRecordingActions decision busy={writing || !selected || detailLoading} onSave={() => selected && void write(() => saveUsageDecision(selected.inspectionLot, selected.udCode || '', selected.completionDate || ''))} onSubmit={() => selected && void write(() => submitUsageDecision(selected.inspectionLot))} /></section> : <section aria-label="Characteristic details" className="space-y-4 border-t border-border pt-5"><h2 className="text-base font-semibold">Characteristics{selected ? ` — ${selected.inspectionLot}` : ''}{detailLoading ? ' (Loading…)' : ''}</h2><CalibrationCharacteristics key={selected?.inspectionLot || 'empty'} rows={selected?.characteristics || []} lot={selected?.inspectionLot} loadSplit={loadSplit} onChange={characteristics => setSelected(row => row ? { ...row, characteristics } : row)} /><CalibrationRecordingActions busy={writing || !selected || detailLoading} onSave={() => selected && void write(() => saveRecordingResults(selected.inspectionLot, operation, selected.characteristics), true)} onSubmit={() => selected && void write(() => submitRecordingLot(selected.inspectionLot, operation))} /></section>}
    <Dialog open={viewResults} onOpenChange={setViewResults}><DialogContent aria-describedby={undefined} className="max-h-[85vh] max-w-5xl overflow-y-auto"><DialogHeader><DialogTitle>Result Recording — {selected?.inspectionLot}</DialogTitle></DialogHeader><CalibrationCharacteristics rows={selected?.characteristics || []} lot={selected?.inspectionLot} loadSplit={loadSplit} readOnly /></DialogContent></Dialog>
    <Dialog open={!!testEquipment} onOpenChange={open => { if (!open) setTestEquipment(null); }}><DialogContent aria-describedby={undefined} className="max-h-[85vh] max-w-3xl overflow-y-auto"><DialogHeader><DialogTitle>Test Equipment — {testEquipment?.inspectionLot}</DialogTitle></DialogHeader>{testEquipment && <CalibrationTestEquipment key={`${testEquipment.plant}-${testEquipment.inspectionLot}`} lot={testEquipment.inspectionLot} operation={operation} />}</DialogContent></Dialog>
  </div>;
}

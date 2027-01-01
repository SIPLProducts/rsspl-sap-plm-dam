import { useAppBack } from '@/hooks/useAppBack';
import { useEffect, useRef, useState } from 'react';
import Swal from 'sweetalert2';
import { CalibrationChangeCharacteristics } from '@/components/calibration/CalibrationChangeCharacteristics';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Download, Eye, Pencil, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { filterCalibrationLots, recordingColumns } from '@/components/calibration/calibrationRecordingData';
import { fetchRecordingChangeDetail } from '@/lib/sapCalibrationRecordingChange';
import { getActiveSapSystem } from '@/lib/sapConfig';
import { calDate } from '@/lib/sapCalibration';

export default function CalibrationResultsRecordingChange() {
  const returnToPrevious = useAppBack('/calibration');
  const [params, setParams] = useSearchParams();
  const enteredLot = params.get('lot') || '';
  const system = getActiveSapSystem();
  const [request, setRequest] = useState<{ lot: string; system: string; id: number } | null>(null);
  const requestSequence = useRef(0);
  const [entryError, setEntryError] = useState('');
  const [lot, setLot] = useState('');
  const detail = useQuery({ queryKey: ['recording-change-detail', request, system], enabled: !!request && request.system === system,
    queryFn: () => fetchRecordingChangeDetail(request!.lot, system), retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false });
  const announced = useRef<string>('');
  useEffect(() => {
    if (!request || request.system !== system || enteredLot.trim() !== request.lot || detail.isFetching) return;
    const outcome = `${request.id}:${request.lot}:${system}:${detail.dataUpdatedAt}:${detail.errorUpdatedAt}`;
    if (announced.current === outcome || (!detail.data && !detail.error)) return;
    announced.current = outcome;
    void Swal.fire({ icon: detail.error ? 'error' : 'success', text: detail.error?.message || detail.data?.message });
  }, [request, system, enteredLot, detail.isFetching, detail.data, detail.error, detail.dataUpdatedAt, detail.errorUpdatedAt]);
  const update = (key: string, value: string) => {
    setParams(previous => { const next = new URLSearchParams(previous); next.set(key, value); return next; });
    if (key === 'lot') { setRequest(null); setLot(''); setEntryError(''); }
  };
  const currentRequest = request?.system === system && request?.lot === enteredLot.trim();
  const rows = filterCalibrationLots(currentRequest ? detail.data?.lots || [] : [], params.get('query') || '');
  const columns = recordingColumns.filter(([key]) => key !== 'testEquipment');
  const error = entryError || (currentRequest ? detail.error?.message : '');
  const getDetails = () => {
    setLot('');
    setEntryError('');
    if (!enteredLot.trim()) { setRequest(null); setEntryError('Inspection Lot is required.'); void Swal.fire({ icon: 'error', text: 'Inspection Lot is required.' }); return; }
    const selectedLot = enteredLot.trim();
    setRequest({ lot: selectedLot, system, id: ++requestSequence.current });
    setLot(selectedLot);
  };
  return <div className="calibration-data-tables min-w-0 space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-3"><h1 className="flex items-center gap-2 text-2xl font-bold"><Pencil className="h-6 w-6 text-primary" />Result Recording Change</h1><Button variant="outline" onClick={returnToPrevious}><ArrowLeft className="mr-2 h-4 w-4" />Back to Calibration</Button></header>
    <section aria-label="Inspection lot entry" className="flex flex-wrap items-end gap-4 border-y border-border py-5">
      <div className="w-full space-y-1.5 sm:w-80"><Label htmlFor="change-inspection-lot">Inspection Lot</Label><Input id="change-inspection-lot" value={enteredLot} onChange={e => update('lot', e.target.value)} /></div>
      <Button variant="outline" disabled={detail.isFetching} onClick={getDetails}><Download className="mr-2 h-4 w-4" />{detail.isFetching ? 'Loading…' : 'Get Details'}</Button>
    </section>
    <Alert><AlertDescription>Fetch only: permitted Measured Value edits are temporary and are not saved to SAP. Save, Submit and unlock integration are pending.</AlertDescription></Alert>
    {currentRequest && detail.data && <section aria-label="Inspection lot status" className="grid gap-3 rounded-md border border-border p-4 sm:grid-cols-2">
      <div><span className="text-sm text-muted-foreground">Activity</span><p>{detail.data.activity || '—'}</p></div>
      <div><span className="text-sm text-muted-foreground">Submission</span><p>{detail.data.submitted ? 'Submitted' : 'Not submitted'}</p></div>
      {!detail.data.editable && <p className="text-sm text-muted-foreground sm:col-span-2">Usage decision is already made for this lot</p>}
    </section>}
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    <section aria-label="Inspection lots" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-base font-semibold">Inspection Lots</h2><div className="w-full space-y-1.5 sm:w-80"><Label htmlFor="display-query">Filter Order</Label><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input id="display-query" className="pl-9" value={params.get('query') || ''} onChange={e => update('query', e.target.value)} /></div></div></div>
      <div className="overflow-x-auto rounded-md border border-border"><Table className="min-w-[1300px]"><TableHeader><TableRow>{columns.map(([key, label]) => <TableHead key={key} className="whitespace-nowrap">{label}</TableHead>)}<TableHead>Action</TableHead></TableRow></TableHeader><TableBody>
        {!rows.length ? <TableRow><TableCell colSpan={columns.length + 1} className="h-28 text-muted-foreground">{detail.isFetching ? 'Loading inspection lots…' : (currentRequest && detail.data?.info) || (request ? 'No inspection lots found.' : 'No inspection lots loaded.')}</TableCell></TableRow> : rows.map(row => <TableRow key={`${row.plant}-${row.inspectionLot}`} className={lot === row.inspectionLot ? 'bg-muted/50' : ''}>{columns.map(([key]) => <TableCell key={key}>{key === 'inspectionLot' ? <Button variant="link" className="h-auto p-0" onClick={() => setLot(row.inspectionLot)}>{row.inspectionLot}</Button> : key === 'lotCreatedDate' ? calDate(row[key]) : row[key]}</TableCell>)}<TableCell><Button variant="outline" size="sm" onClick={() => setLot(row.inspectionLot)}><Eye className="mr-1 h-4 w-4" />View</Button></TableCell></TableRow>)}
      </TableBody></Table></div>
    </section>
    <section aria-label="Characteristic details" className="space-y-4 border-t border-border pt-5"><h2 className="text-base font-semibold">Characteristics{lot ? ` — ${lot}` : ''}</h2>
      <CalibrationChangeCharacteristics key={`${lot}-${request?.id}-${system}-${detail.dataUpdatedAt}`} rows={currentRequest && lot === request?.lot ? detail.data?.characteristics || [] : []} editable={currentRequest && !!detail.data?.editable} loading={detail.isFetching} info={currentRequest ? detail.data?.info : ''} />
    </section>
  </div>;
}
import { useAppBack } from '@/hooks/useAppBack';
import { useRef, useState } from 'react';
import { CalibrationDisplayCharacteristics } from '@/components/calibration/CalibrationDisplayCharacteristics';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Swal from 'sweetalert2';
import { CalibrationRecordingActions } from '@/components/calibration/CalibrationCharacteristics';
import { ArrowLeft, Download, Eye, Pencil, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { filterCalibrationLots, decisionColumns, type CalibrationLot } from '@/components/calibration/calibrationRecordingData';
import { fetchRecordingDisplayCharacteristics } from '@/lib/sapCalibrationRecordingDisplay';
import { fetchUsageChangeDetail, submitUsageChange } from '@/lib/sapCalibrationUsageDecisionChange';
import { getActiveSapSystem } from '@/lib/sapConfig';
import { calDate } from '@/lib/sapCalibration';

export default function CalibrationUsageDecisionChange() {
  const queryClient = useQueryClient();
  const writeBusy = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [writeError, setWriteError] = useState('');
  const [refreshWarning, setRefreshWarning] = useState('');
  const returnToPrevious = useAppBack('/calibration');
  const [params, setParams] = useSearchParams();
  const enteredLot = params.get('lot') || '';
  const system = getActiveSapSystem();
  const [request, setRequest] = useState<{ lot: string; system: string; id: number } | null>(null);
  const [lot, setLot] = useState('');
  const [viewLot, setViewLot] = useState('');
  const openLot = (value: string) => { if (writeBusy.current) return; setDraft(null); setWriteError(''); setRefreshWarning(''); setViewLot(''); setLot(value); };
  const decision = useQuery({ queryKey: ['usage-change-detail', lot, request, system], enabled: !!lot && !!request && request.system === system,
    queryFn: () => fetchUsageChangeDetail(lot, system), retry: false, refetchOnWindowFocus: false });
  const detail = useQuery({ queryKey: ['usage-change-characteristics', lot, request, system], enabled: !!lot && viewLot === lot && !!decision.data?.detail && request?.system === system,
    queryFn: () => fetchRecordingDisplayCharacteristics(lot, system), retry: false, refetchOnWindowFocus: false });
  const update = (key: string, value: string) => {
    if (writeBusy.current) return;
    setParams(previous => { const next = new URLSearchParams(previous); next.set(key, value); return next; });
    if (key === 'lot') { setRequest(null); openLot(''); }
  };
  const columns = decisionColumns;
  const error = decision.error || detail.error;
  const saved = request?.system === system && request.lot === lot ? decision.data?.detail : null;
  const loadedRows: CalibrationLot[] = saved ? [{ ...saved, lotCreatedDate: '', orderDescription: '', testEquipment: '', characteristics: [] }] : [];
  const rows = filterCalibrationLots(loadedRows, params.get('query') || '');
  const getDetails = () => {
    if (writeBusy.current || decision.isFetching) return;
    openLot('');
    if (!enteredLot.trim()) { setRequest(null); setWriteError('Inspection Lot is required.'); return; }
    const selectedLot = enteredLot.trim();
    setRequest({ lot: selectedLot, system, id: (request?.id || 0) + 1 });
    setLot(selectedLot);
  };
  const codes = decision.data?.codes || [];
  const udCode = draft ?? saved?.udCode ?? '';
  const mutation = useMutation({
    mutationFn: async () => {
      if (!saved || decision.isFetching || request?.system !== getActiveSapSystem()) throw new Error('Load the selected inspection lot again before submitting.');
      if (!udCode.trim()) throw new Error('Select a UD Code before submitting.');
      if (!codes.some(code => code.code === udCode)) throw new Error('Select a valid UD Code returned by SAP.');
      return submitUsageChange(saved.inspectionLot, udCode, request.system);
    },
    retry: false,
  });
  const submit = async () => {
    if (writeBusy.current) return;
    writeBusy.current = true; setSubmitting(true); setWriteError(''); setRefreshWarning('');
    try {
      const result = await mutation.mutateAsync();
      await Swal.fire({ icon: 'success', text: result.message });
      // Readback failure cannot turn a confirmed write into a failed submission.
      try {
        await Promise.all(['usage-display-list', 'usage-display-detail'].map(key => queryClient.invalidateQueries({ queryKey: [key] })));
        const refreshed = await decision.refetch();
        if (refreshed.error || !refreshed.data?.detail) throw new Error('readback failed');
        setDraft(null);
      } catch {
        setRefreshWarning('SAP confirmed the change, but refreshed details could not be loaded. Get Details again; do not resubmit.');
      }
    }
    catch (e) { const message = e instanceof Error ? e.message : 'SAP request failed.'; setWriteError(message); await Swal.fire({ icon: 'error', text: message }); }
    finally { writeBusy.current = false; setSubmitting(false); }
  };
  return <div className="calibration-data-tables min-w-0 space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-3"><h1 className="flex items-center gap-2 text-2xl font-bold"><Pencil className="h-6 w-6 text-primary" />Usage Decision Change</h1><Button variant="outline" disabled={(mutation.isPending || submitting)} onClick={returnToPrevious}><ArrowLeft className="mr-2 h-4 w-4" />Back to Calibration</Button></header>
    <section aria-label="Inspection lot entry" className="flex flex-wrap items-end gap-4 border-y border-border py-5">
      <div className="w-full space-y-1.5 sm:w-80"><Label htmlFor="change-inspection-lot">Inspection Lot</Label><Input id="change-inspection-lot" value={enteredLot} disabled={(mutation.isPending || submitting)} onChange={e => update('lot', e.target.value)} /></div>
      <Button variant="outline" disabled={decision.isFetching || (mutation.isPending || submitting)} onClick={getDetails}><Download className="mr-2 h-4 w-4" />{decision.isFetching ? 'Loading…' : 'Get Details'}</Button>
    </section>
    {refreshWarning && <Alert><AlertDescription>{refreshWarning}</AlertDescription></Alert>}
    {(error || writeError) && <Alert variant="destructive"><AlertDescription>{writeError || error?.message}</AlertDescription></Alert>}
    <section aria-label="Inspection lots" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-base font-semibold">Inspection Lots</h2><div className="w-full space-y-1.5 sm:w-80"><Label htmlFor="display-query">Filter Order</Label><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input id="display-query" className="pl-9" value={params.get('query') || ''} onChange={e => update('query', e.target.value)} /></div></div></div>
      <div className="overflow-x-auto rounded-md border border-border"><Table className="min-w-[800px]"><TableHeader><TableRow>{columns.map(([key, label]) => <TableHead key={key} className="whitespace-nowrap">{label}</TableHead>)}<TableHead>Action</TableHead></TableRow></TableHeader><TableBody>
        {!rows.length ? <TableRow><TableCell colSpan={columns.length + 1} className="h-28 text-muted-foreground">{decision.isFetching ? 'Loading inspection lot…' : decision.data?.info || (request ? 'No inspection lots found.' : 'No inspection lots loaded.')}</TableCell></TableRow> : rows.map(row => <TableRow key={`${row.plant}-${row.inspectionLot}`} className={lot === row.inspectionLot ? 'bg-muted/50' : ''}>{columns.map(([key]) => <TableCell key={key}>{key === 'inspectionLot' ? <Button variant="link" className="h-auto p-0" onClick={() => openLot(row.inspectionLot)}>{row.inspectionLot}</Button> : row[key]}</TableCell>)}<TableCell><Button variant="outline" size="sm" onClick={() => openLot(row.inspectionLot)}><Eye className="mr-1 h-4 w-4" />View</Button></TableCell></TableRow>)}
      </TableBody></Table></div>
    </section>
    <section aria-label="Usage decision details" className="space-y-4 border-t border-border pt-5">
      <h2 className="text-base font-semibold">Usage Decision Details{decision.isFetching ? ' — Loading…' : ''}</h2>
      {decision.data?.info && <p className="text-sm text-muted-foreground">{decision.data.info}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {([['Inspection Lot', saved?.inspectionLot], ['Order No', saved?.orderNo], ['Equipment No', saved?.equipmentNo], ['Equipment Description', saved?.equipmentDescription], ['Plant', saved?.plant], ['UD Code', udCode], ['Valuation', saved?.valuation], ['Completion Date', saved ? calDate(saved.completionDate) : '']] as const).map(([label, value]) => label === 'UD Code' ? <div key={label} className="min-w-0 space-y-1.5"><Label htmlFor="change-ud-code">UD Code</Label><select id="change-ud-code" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" disabled={!saved || decision.isFetching || (mutation.isPending || submitting) || !codes.length} value={udCode} onChange={e => setDraft(e.target.value)}><option value="">Select</option>{udCode && !codes.some(code => code.code === udCode) && <option value={udCode}>{udCode}</option>}{codes.map((code, index) => <option key={`${code.code}-${index}`} value={code.code}>{code.text ? `${code.code} — ${code.text}` : code.code}</option>)}</select></div> : <div key={label} className="min-w-0 space-y-1.5"><Label htmlFor={`saved-${label.replace(/ /g, '-')}`}>{label}</Label><Input id={`saved-${label.replace(/ /g, '-')}`} value={value || ''} readOnly className="bg-muted/50" /></div>)}
      </div>
      <CalibrationRecordingActions decision showSave={false} busy={!saved || decision.isFetching || (mutation.isPending || submitting)} onSubmit={() => void submit()} />
      <Button variant="outline" disabled={!saved || decision.isFetching || detail.isFetching} onClick={() => setViewLot(viewLot === lot ? '' : lot)}><Eye className="mr-2 h-4 w-4" />{lot && viewLot === lot ? 'Close Result Recording View' : 'Result Recording View'}</Button>
    </section>
    {viewLot === lot && !!lot && <section aria-label="Characteristic details" className="space-y-4 border-t border-border pt-5"><h2 className="text-base font-semibold">Characteristics{lot ? ` — ${lot}` : ''}</h2>
      <CalibrationDisplayCharacteristics key={`${lot}-${request?.id}-${system}`} rows={detail.data?.characteristics || []} loading={detail.isFetching} info={detail.data?.info} />
    </section>}
  </div>;
}
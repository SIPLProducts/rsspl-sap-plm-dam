import { useAppBack } from '@/hooks/useAppBack';
import { useRef, useState } from 'react';
import { CalibrationDisplayCharacteristics } from '@/components/calibration/CalibrationDisplayCharacteristics';
import { CalibrationPlantInput } from '@/components/calibration/CalibrationPlantInput';
import { CalibrationRecordingDate } from '@/components/calibration/CalibrationRecordingDate';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Swal from 'sweetalert2';
import { fetchUsageDecisionDetail, submitUsageDecisionWithSave } from '@/lib/sapCalibrationRecording';
import { CalibrationRecordingActions } from '@/components/calibration/CalibrationCharacteristics';
import { ArrowLeft, Download, Eye, Pencil, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { filterCalibrationLots, decisionColumns } from '@/components/calibration/calibrationRecordingData';
import { fetchRecordingDisplayCharacteristics } from '@/lib/sapCalibrationRecordingDisplay';
import { fetchUsageDisplayLots, fetchUsageDisplayDetail, type UsageDisplayFilters } from '@/lib/sapCalibrationUsageDecisionDisplay';
import { getActiveSapSystem } from '@/lib/sapConfig';
import { calDate } from '@/lib/sapCalibration';

export default function CalibrationUsageDecisionChange() {
  const queryClient = useQueryClient();
  const writeBusy = useRef(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [writeError, setWriteError] = useState('');
  const returnToPrevious = useAppBack('/calibration');
  const [params, setParams] = useSearchParams();
  const filters: UsageDisplayFilters = { plant: params.get('plant') || '', fromDate: params.get('from') || '', toDate: params.get('to') || '' };
  const system = getActiveSapSystem();
  const [request, setRequest] = useState<{ filters: UsageDisplayFilters; system: string; id: number } | null>(null);
  const [lot, setLot] = useState('');
  const [viewLot, setViewLot] = useState('');
  const openLot = (value: string) => { if (writeBusy.current) return; setDraft(null); setWriteError(''); setViewLot(''); setLot(value); };
  const list = useQuery({ queryKey: ['usage-change-list', request, system], enabled: !!request && request.system === system,
    queryFn: () => fetchUsageDisplayLots(request!.filters, system), retry: false, refetchOnWindowFocus: false });
  const decision = useQuery({ queryKey: ['usage-change-detail', lot, request, system], enabled: !!lot && !!request && request.system === system,
    queryFn: async () => {
      const saved = await fetchUsageDisplayDetail(lot, system);
      if (!saved.detail) return { ...saved, codes: [] };
      const choices = await fetchUsageDecisionDetail(lot);
      if (getActiveSapSystem() !== system) throw new Error('SAP environment changed. Get Details again.');
      if (choices.unmappedCodes) throw new Error('SAP returned usage decision codes with undocumented fields. Please provide a complete usage decision detail response.');
      return { ...saved, codes: choices.codes };
    }, retry: false, refetchOnWindowFocus: false });
  const detail = useQuery({ queryKey: ['usage-change-characteristics', lot, request, system], enabled: !!lot && viewLot === lot && !!decision.data?.detail && request?.system === system,
    queryFn: () => fetchRecordingDisplayCharacteristics(lot, system), retry: false, refetchOnWindowFocus: false });
  const update = (key: string, value: string) => {
    if (writeBusy.current) return;
    setParams(previous => { const next = new URLSearchParams(previous); next.set(key, value); return next; });
    if (key !== 'query') { setRequest(null); openLot(''); }
  };
  const rows = filterCalibrationLots(list.data?.lots || [], params.get('query') || '');
  const columns = decisionColumns;
  const error = list.error || decision.error || detail.error;
  const saved = request?.system === system ? decision.data?.detail : null;
  const codes = decision.data?.codes || [];
  const udCode = draft ?? saved?.udCode ?? '';
  const mutation = useMutation({
    mutationFn: async () => {
      if (!saved || decision.isFetching || request?.system !== getActiveSapSystem()) throw new Error('Load the selected inspection lot again before submitting.');
      if (!saved.completionDate.trim()) throw new Error('SAP did not return a saved Completion Date. Reload the inspection lot before submitting.');
      return submitUsageDecisionWithSave(saved.inspectionLot, udCode, saved.completionDate);
    },
    onSuccess: async () => {
      await Promise.all(['usage-change-list', 'usage-change-detail', 'usage-display-list', 'usage-display-detail'].map(key => queryClient.invalidateQueries({ queryKey: [key] })));
    },
  });
  const submit = async () => {
    if (writeBusy.current) return;
    writeBusy.current = true; setWriteError('');
    try { const message = await mutation.mutateAsync(); setDraft(null); await Swal.fire({ icon: 'success', text: message }); }
    catch (e) { const message = e instanceof Error ? e.message : 'SAP request failed.'; setWriteError(message); await Swal.fire({ icon: 'error', text: message }); }
    finally { writeBusy.current = false; }
  };
  return <div className="calibration-data-tables min-w-0 space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-3"><h1 className="flex items-center gap-2 text-2xl font-bold"><Pencil className="h-6 w-6 text-primary" />Usage Decision Change</h1><Button variant="outline" disabled={mutation.isPending} onClick={returnToPrevious}><ArrowLeft className="mr-2 h-4 w-4" />Back to Calibration</Button></header>
    <section aria-label="Inspection lot filters" className="grid gap-4 border-y border-border py-5 sm:grid-cols-2 xl:grid-cols-5">
      {([['Plant', 'plant', filters.plant], ['From Date', 'from', filters.fromDate], ['To Date', 'to', filters.toDate]] as const).map(([label, key, value]) => <div key={key} className="space-y-1.5"><Label htmlFor={`display-${key}`}>{label}</Label>{key === 'from' || key === 'to' ? <CalibrationRecordingDate id={`display-${key}`} label={label} value={value} onInputChange={date => update(key, date)} onChange={date => update(key, date)} /> : key === 'plant' ? <CalibrationPlantInput id="display-plant" showF4 value={value} onChange={plant => update(key, plant)} onSelect={plant => update(key, plant.code)} /> : <Input id={`display-${key}`} value={value} onChange={e => update(key, e.target.value)} />}</div>)}
      <div className="flex items-end"><Button variant="outline" disabled={list.isFetching || mutation.isPending} onClick={() => { if (writeBusy.current) return; openLot(''); setRequest({ filters, system, id: (request?.id || 0) + 1 }); }}><Download className="mr-2 h-4 w-4" />{list.isFetching ? 'Loading…' : 'Get Details'}</Button></div>
    </section>
    {(error || writeError) && <Alert variant="destructive"><AlertDescription>{writeError || error?.message}</AlertDescription></Alert>}
    <section aria-label="Inspection lots" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-base font-semibold">Inspection Lots</h2><div className="w-full space-y-1.5 sm:w-80"><Label htmlFor="display-query">Filter Order</Label><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input id="display-query" className="pl-9" value={params.get('query') || ''} onChange={e => update('query', e.target.value)} /></div></div></div>
      <div className="overflow-x-auto rounded-md border border-border"><Table className="min-w-[800px]"><TableHeader><TableRow>{columns.map(([key, label]) => <TableHead key={key} className="whitespace-nowrap">{label}</TableHead>)}<TableHead>Action</TableHead></TableRow></TableHeader><TableBody>
        {!rows.length ? <TableRow><TableCell colSpan={columns.length + 1} className="h-28 text-muted-foreground">{list.isFetching ? 'Loading inspection lots…' : list.data?.info || (request ? 'No inspection lots found.' : 'No inspection lots loaded.')}</TableCell></TableRow> : rows.map(row => <TableRow key={`${row.plant}-${row.inspectionLot}`} className={lot === row.inspectionLot ? 'bg-muted/50' : ''}>{columns.map(([key]) => <TableCell key={key}>{key === 'inspectionLot' ? <Button variant="link" className="h-auto p-0" onClick={() => openLot(row.inspectionLot)}>{row.inspectionLot}</Button> : row[key]}</TableCell>)}<TableCell><Button variant="outline" size="sm" onClick={() => openLot(row.inspectionLot)}><Eye className="mr-1 h-4 w-4" />View</Button></TableCell></TableRow>)}
      </TableBody></Table></div>
    </section>
    <section aria-label="Usage decision details" className="space-y-4 border-t border-border pt-5">
      <h2 className="text-base font-semibold">Usage Decision Details{decision.isFetching ? ' — Loading…' : ''}</h2>
      {decision.data?.info && <p className="text-sm text-muted-foreground">{decision.data.info}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {([['Inspection Lot', saved?.inspectionLot], ['Order No', saved?.orderNo], ['Equipment No', saved?.equipmentNo], ['Equipment Description', saved?.equipmentDescription], ['Plant', saved?.plant], ['UD Code', udCode], ['Valuation', saved?.valuation], ['Completion Date', saved ? calDate(saved.completionDate) : '']] as const).map(([label, value]) => label === 'UD Code' ? <div key={label} className="min-w-0 space-y-1.5"><Label htmlFor="change-ud-code">UD Code</Label><select id="change-ud-code" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" disabled={!saved || decision.isFetching || mutation.isPending || !codes.length} value={udCode} onChange={e => setDraft(e.target.value)}><option value="">Select</option>{udCode && !codes.some(code => code.code === udCode) && <option value={udCode}>{udCode}</option>}{codes.map((code, index) => <option key={`${code.code}-${index}`} value={code.code}>{code.text ? `${code.code} — ${code.text}` : code.code}</option>)}</select></div> : <div key={label} className="min-w-0 space-y-1.5"><Label htmlFor={`saved-${label.replace(/ /g, '-')}`}>{label}</Label><Input id={`saved-${label.replace(/ /g, '-')}`} value={value || ''} readOnly className="bg-muted/50" /></div>)}
      </div>
      <CalibrationRecordingActions decision showSave={false} busy={!saved || decision.isFetching || mutation.isPending} onSubmit={() => void submit()} />
      <Button variant="outline" disabled={!saved || decision.isFetching || detail.isFetching} onClick={() => setViewLot(viewLot === lot ? '' : lot)}><Eye className="mr-2 h-4 w-4" />{lot && viewLot === lot ? 'Close Result Recording View' : 'Result Recording View'}</Button>
    </section>
    {viewLot === lot && !!lot && <section aria-label="Characteristic details" className="space-y-4 border-t border-border pt-5"><h2 className="text-base font-semibold">Characteristics{lot ? ` — ${lot}` : ''}</h2>
      <CalibrationDisplayCharacteristics key={`${lot}-${request?.id}-${system}`} rows={detail.data?.characteristics || []} loading={detail.isFetching} info={detail.data?.info} />
    </section>}
  </div>;
}
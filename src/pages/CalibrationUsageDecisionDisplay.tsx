import { useAppBack } from '@/hooks/useAppBack';
import { Fragment, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Download, Eye, Search } from 'lucide-react';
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

export default function CalibrationUsageDecisionDisplay() {
  const returnToPrevious = useAppBack('/calibration');
  const [params, setParams] = useSearchParams();
  const filters: UsageDisplayFilters = { plant: params.get('plant') || '', fromDate: params.get('from') || '', toDate: params.get('to') || '' };
  const system = getActiveSapSystem();
  const [request, setRequest] = useState<{ filters: UsageDisplayFilters; system: string; id: number } | null>(null);
  const [lot, setLot] = useState('');
  const list = useQuery({ queryKey: ['usage-display-list', request, system], enabled: !!request && request.system === system,
    queryFn: () => fetchUsageDisplayLots(request!.filters, system), retry: false, refetchOnWindowFocus: false });
  const decision = useQuery({ queryKey: ['usage-display-detail', lot, request, system], enabled: !!lot && !!request && request.system === system,
    queryFn: () => fetchUsageDisplayDetail(lot, system), retry: false, refetchOnWindowFocus: false });
  const detail = useQuery({ queryKey: ['usage-display-characteristics', lot, request, system], enabled: !!decision.data?.detail && request?.system === system,
    queryFn: () => fetchRecordingDisplayCharacteristics(lot, system), retry: false, refetchOnWindowFocus: false });
  const update = (key: string, value: string) => {
    setParams(previous => { const next = new URLSearchParams(previous); next.set(key, value); return next; });
    if (key !== 'query') { setRequest(null); setLot(''); }
  };
  const rows = filterCalibrationLots(list.data?.lots || [], params.get('query') || '');
  const columns = decisionColumns;
  const error = list.error || decision.error || detail.error;
  const saved = decision.data?.detail;
  return <div className="calibration-data-tables min-w-0 space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-3"><h1 className="flex items-center gap-2 text-2xl font-bold"><Eye className="h-6 w-6 text-primary" />Usage Decision Display</h1><Button variant="outline" onClick={returnToPrevious}><ArrowLeft className="mr-2 h-4 w-4" />Back to Calibration</Button></header>
    <section aria-label="Inspection lot filters" className="grid gap-4 border-y border-border py-5 sm:grid-cols-2 xl:grid-cols-5">
      {([['Plant', 'plant', filters.plant], ['From Date', 'from', filters.fromDate], ['To Date', 'to', filters.toDate]] as const).map(([label, key, value]) => <div key={key} className="space-y-1.5"><Label htmlFor={`display-${key}`}>{label}</Label><Input id={`display-${key}`} value={value} placeholder={key === 'from' || key === 'to' ? 'DD-MM-YYYY or YYYY-MM-DD' : undefined} onChange={e => update(key, e.target.value)} /></div>)}
      <div className="flex items-end"><Button variant="outline" disabled={list.isFetching} onClick={() => { setLot(''); setRequest({ filters, system, id: (request?.id || 0) + 1 }); }}><Download className="mr-2 h-4 w-4" />{list.isFetching ? 'Loading…' : 'Get Details'}</Button></div>
    </section>
    {error && <Alert variant="destructive"><AlertDescription>{error.message}</AlertDescription></Alert>}
    <section aria-label="Inspection lots" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-base font-semibold">Inspection Lots</h2><div className="w-full space-y-1.5 sm:w-80"><Label htmlFor="display-query">Filter Order</Label><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input id="display-query" className="pl-9" value={params.get('query') || ''} onChange={e => update('query', e.target.value)} /></div></div></div>
      <div className="overflow-x-auto rounded-md border border-border"><Table className="min-w-[800px]"><TableHeader><TableRow>{columns.map(([key, label]) => <TableHead key={key} className="whitespace-nowrap">{label}</TableHead>)}</TableRow></TableHeader><TableBody>
        {!rows.length ? <TableRow><TableCell colSpan={columns.length} className="h-28 text-muted-foreground">{list.isFetching ? 'Loading inspection lots…' : list.data?.info || (request ? 'No inspection lots found.' : 'No inspection lots loaded.')}</TableCell></TableRow> : rows.map(row => <TableRow key={`${row.plant}-${row.inspectionLot}`} className={lot === row.inspectionLot ? 'bg-muted/50' : ''} onClick={() => setLot(row.inspectionLot)}>{columns.map(([key]) => <TableCell key={key}>{key === 'inspectionLot' ? <Button variant="link" className="h-auto p-0" onClick={() => setLot(row.inspectionLot)}>{row.inspectionLot}</Button> : row[key]}</TableCell>)}</TableRow>)}
      </TableBody></Table></div>
    </section>
    <section aria-label="Usage decision details" className="space-y-4 border-t border-border pt-5">
      <h2 className="text-base font-semibold">Usage Decision Details{decision.isFetching ? ' — Loading…' : ''}</h2>
      {decision.data?.info && <p className="text-sm text-muted-foreground">{decision.data.info}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {([['Inspection Lot', saved?.inspectionLot], ['Order No', saved?.orderNo], ['Equipment No', saved?.equipmentNo], ['Equipment Description', saved?.equipmentDescription], ['Plant', saved?.plant], ['UD Code', saved?.udCode], ['Valuation', saved?.valuation], ['Usage Decision Completed', saved?.completed], ['Completion Date', saved ? calDate(saved.completionDate) : '']] as const).map(([label, value]) => <div key={label} className="min-w-0 space-y-1.5"><Label htmlFor={`saved-${label.replace(/ /g, '-')}`}>{label}</Label><Input id={`saved-${label.replace(/ /g, '-')}`} value={value || ''} readOnly className="bg-muted/50" /></div>)}
      </div>
    </section>
    <section aria-label="Characteristic details" className="space-y-4 border-t border-border pt-5"><h2 className="text-base font-semibold">Characteristics{lot ? ` — ${lot}` : ''}</h2>
      <div className="overflow-x-auto rounded-md border border-border"><Table className="min-w-[800px]"><TableHeader><TableRow>{['Char No', 'Characteristics', 'Specifications', 'Inspect', 'Inspected'].map(label => <TableHead key={label}>{label}</TableHead>)}</TableRow></TableHeader><TableBody>
        {!detail.data?.characteristics.length ? <TableRow><TableCell colSpan={5} className="h-24 text-muted-foreground">{detail.isFetching ? 'Loading characteristics…' : detail.data?.info || 'No characteristics loaded.'}</TableCell></TableRow> : detail.data.characteristics.map((row, index) => <Fragment key={`${row.number}-${index}`}><TableRow><TableCell>{row.number}</TableCell><TableCell>{row.characteristics}</TableCell><TableCell>{row.specifications}</TableCell><TableCell>{row.inspect}</TableCell><TableCell>{row.inspected ?? ''}</TableCell></TableRow><TableRow><TableCell colSpan={5} className="bg-muted/20 p-4"><Table aria-label={`Split values ${row.number}`}><TableHeader><TableRow><TableHead>Inspection Unit (UP / DOWN)</TableHead><TableHead>Measured Value</TableHead><TableHead>Valuation</TableHead></TableRow></TableHeader><TableBody>{row.values.length ? row.values.map((unit, i) => <TableRow key={`${unit.unit}-${i}`}><TableCell>{unit.unit}</TableCell><TableCell>{unit.measuredValue}</TableCell><TableCell>{unit.valuation}</TableCell></TableRow>) : <TableRow><TableCell colSpan={3} className="text-muted-foreground">No recorded split values.</TableCell></TableRow>}</TableBody></Table></TableCell></TableRow></Fragment>)}
      </TableBody></Table></div>
    </section>
  </div>;
}
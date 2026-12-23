import { useAppBack } from '@/hooks/useAppBack';
import { cleanDocumentPrintCss } from '@/components/shared/CleanDocumentPrintStyles';
import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CalibrationPrintForm, type CalibrationValues } from '@/components/calibration/CalibrationPrintForm';
import { CalibrationPlantInput } from '@/components/calibration/CalibrationPlantInput';
import { Printer, Gauge, RotateCcw, Download, Loader2, ArrowLeft, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { fetchCalibrationCertificate } from '@/lib/sapCalibration';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  CALIBRATION_FORMS, CALIBRATION_ORDER_TYPE,
  type CalibrationType,
} from '@/lib/calibrationForms';


const CalibrationCertificate = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/calibration');
  const [params] = useSearchParams();
  const [head, setHead] = useState({ plant: params.get('plant') || '', order: params.get('order') || '', lot: params.get('lot') || '' });
  const [type, setType] = useState<CalibrationType>('pressure-gauge');
  const [values, setValues] = useState<CalibrationValues>({});
  const set = (k: string, x: string) => setValues(p => ({ ...p, [k]: x }));
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadedFor, setLoadedFor] = useState('');
  const [error, setError] = useState('');
  const canPrint = loaded && !loading && loadedFor === JSON.stringify(head);
  const orderInput = useRef<HTMLInputElement>(null);
  const goBack = () => {
    if (loading) return;
    if (loaded) { setLoaded(false); orderInput.current?.focus(); }
    else returnToPrevious();
  };
  const fetchFromSap = async () => {
    if (loading) return;
    const requestedHead = JSON.stringify(head);
    setLoaded(false);
    setLoadedFor('');
    setError('');
    setValues({});
    setLoading(true);
    try {
      const r = await fetchCalibrationCertificate({ orderType: CALIBRATION_ORDER_TYPE, ...head });
      if (r.type) setType(r.type);
      setValues(r.values);
      setLoaded(true);
      setLoadedFor(requestedHead);
      toast.success('Calibration certificate loaded from SAP');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to fetch calibration certificate');
    } finally { setLoading(false); }
  };
  return (
    <div className="space-y-6">
      <style>{`${cleanDocumentPrintCss('.cal-print')} @media print {
        body * { visibility: hidden !important; }
        .cal-print, .cal-print * { visibility: ${canPrint ? 'visible' : 'hidden'} !important; }
        ${canPrint ? '' : '.cal-print { display: none !important; }'}
        .cal-print { position: absolute; left: 0; top: 0; width: 100%; }
        .cal-print tr, .cal-sign { break-inside: avoid; }
        .no-print { display: none !important; }
      }`}</style>
      <div className="no-print flex flex-wrap items-center justify-between gap-4"><div>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><Gauge className="h-6 w-6 text-primary" />Calibration Certificate</h1>
        </div><Button variant="outline" onClick={goBack}><ArrowLeft className="mr-2 h-4 w-4" />Back to Calibration</Button>
      </div>
      <Card className="glass-card no-print"><CardContent className="grid gap-4 pt-6 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1"><Label htmlFor="cal-ot">Order Type</Label><Input id="cal-ot" value={CALIBRATION_ORDER_TYPE} disabled readOnly className="bg-muted" /></div>
        <div className="space-y-1"><Label htmlFor="cal-plant">Plant</Label><CalibrationPlantInput value={head.plant} onChange={plant => setHead(h => ({ ...h, plant }))} onSelect={plant => { setHead(h => ({ ...h, plant: plant.code })); setValues(v => v.plantName ? v : { ...v, plantName: plant.name }); }} /></div>
        <div className="space-y-1"><Label htmlFor="cal-order">Maintenance Order No</Label><Input ref={orderInput} id="cal-order" value={head.order} onChange={e => setHead(h => ({ ...h, order: e.target.value }))} /></div>
        <div className="space-y-1"><Label htmlFor="cal-lot">Inspection Lot No</Label><Input id="cal-lot" value={head.lot} onChange={e => setHead(h => ({ ...h, lot: e.target.value }))} /></div>
        <div className="space-y-1"><Label>Certificate Type</Label>
          <Select value={type} onValueChange={v => setType(v as CalibrationType)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{CALIBRATION_FORMS.map(f => <SelectItem key={f.type} value={f.type}>{f.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="flex items-end gap-2">
          <Button variant="outline" onClick={fetchFromSap} disabled={loading}>{loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}Fetch</Button>
          <Button className="disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100" disabled={!canPrint} onClick={() => { if (canPrint) window.print(); }}><Printer className="mr-2 h-4 w-4" />Print</Button>
          <Button variant="outline" onClick={() => { setLoaded(false); setError(''); setValues({}); setHead({ plant: '', order: '', lot: '' }); }}><RotateCcw className="mr-2 h-4 w-4" />Reset</Button>
        </div>
      </CardContent></Card>
      {error && <Alert variant="destructive" className="no-print bg-destructive/10">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription className="break-words font-medium">{error}</AlertDescription>
      </Alert>}
      {canPrint && <div className="overflow-x-auto print:overflow-visible">
        <CalibrationPrintForm key={type} type={type} head={head} v={values} set={set} />
      </div>}
    </div>
  );
};

export default CalibrationCertificate;

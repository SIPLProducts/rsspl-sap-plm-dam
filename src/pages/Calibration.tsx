import { useState } from 'react';
import { Printer, Gauge, RotateCcw, Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { fetchCalibrationCertificate } from '@/lib/sapCalibration';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  CALIBRATION_FORMS, CALIBRATION_ORDER_TYPE, CAL_ACCURACY, CAL_ADDRESS, CAL_COMPANY, CAL_ENV, CAL_REMARKS,
  calibrationForm, type CalibrationType,
} from '@/lib/calibrationForms';

type Values = Record<string, string>;
const cell = 'border border-foreground/60 px-2 py-1 align-middle';

const Field = ({ id, v, set, className = '' }: { id: string; v: Values; set: (k: string, x: string) => void; className?: string }) => (
  <input aria-label={id} value={v[id] ?? ''} onChange={e => set(id, e.target.value)} className={`w-full bg-transparent outline-none ${className}`} />
);

const Certificate = ({ type, head, v, set }: { type: CalibrationType; head: Values; v: Values; set: (k: string, x: string) => void }) => {
  const f = calibrationForm(type);
  const F = (id: string, c?: string) => <Field id={id} v={v} set={set} className={c} />;
  const pair = (l1: string, k1: React.ReactNode, l2: string, k2: React.ReactNode) => (
    <tr><td className={`${cell} font-semibold w-1/4`}>{l1}</td><td className={cell}>{k1}</td><td className={`${cell} font-semibold w-1/4`}>{l2}</td><td className={cell}>{k2}</td></tr>
  );
  const readCols = f.transmitter ? ['S.No', f.columns[0], f.columns[1], f.columns[2]] : ['S.No', f.columns[0], f.columns[1]];
  const obs = f.transmitter ? f.columns[3] : f.columns[2];
  const err = f.transmitter ? f.columns[4] : f.columns[3];
  return (
    <div className="cal-print mx-auto max-w-4xl rounded-md border bg-background p-6 text-foreground text-[11px] print:max-w-none print:border-0 print:p-0">
      <div className="flex items-center gap-3 border-b border-foreground/60 pb-2">
        <img src="/renvion-logo.png" alt="Renvion" className="h-12 w-auto" />
        <div className="flex-1 text-center"><div className="text-base font-bold">{CAL_COMPANY}</div><div>{CAL_ADDRESS}</div></div>
      </div>
      <h1 className="my-2 text-center text-sm font-bold">CALIBRATION CERTIFICATE — {f.label.toUpperCase()}</h1>
      <table className="w-full border-collapse"><tbody>
        {pair('Certificate No', F('certNo'), 'Date of Calibration', F('calDate'))}
        {pair('Date of Issue', F('issueDate'), 'Calibration Valid Up to', F('validUpto'))}
        {pair('Plant', head.plant, 'Plant Name', F('plantName'))}
        {pair('Maintenance Order No', head.order, 'Inspection Lot No', head.lot)}
      </tbody></table>
      <h2 className="mt-3 mb-1 font-bold">Details of Instrument under Calibration</h2>
      <table className="w-full border-collapse"><tbody>
        {pair('Nomenclature', F('nomenclature'), 'Tag No', F('tagNo'))}
        {pair('Make', F('make'), 'Range', F('range'))}
        {pair('Service', F('service'), 'Accuracy', CAL_ACCURACY)}
        {pair('Serial No', F('serialNo'), 'Type', F('instType'))}
      </tbody></table>
      <h2 className="mt-3 mb-1 font-bold">Master Instrument Digital Details &amp; Calibration Data</h2>
      <table className="w-full border-collapse">
        <thead><tr>{['Nomenclature', 'Make/Model', 'Serial No', 'Certificate No', 'Validity'].map(h => <th key={h} className={cell}>{h}</th>)}</tr></thead>
        <tbody>{Array.from({ length: f.masterRows }, (_, i) => (
          <tr key={i}>{['nom', 'make', 'serial', 'cert', 'validity'].map(k => <td key={k} className={cell}>{F(`m${i}_${k}`)}</td>)}</tr>
        ))}</tbody>
      </table>
      <table className="mt-3 w-full border-collapse text-center">
        <thead>
          <tr>{readCols.map(h => <th key={h} rowSpan={2} className={cell}>{h}</th>)}<th colSpan={2} className={cell}>{obs}</th><th colSpan={2} className={cell}>{err}</th></tr>
          <tr>{['UP ↑', 'DOWN ↓', 'UP ↑', 'DOWN ↓'].map((h, i) => <th key={i} className={cell}>{h}</th>)}</tr>
        </thead>
        <tbody>{Array.from({ length: f.rows }, (_, r) => (
          <tr key={r}><td className={cell}>{r + 1}</td>
            {Array.from({ length: readCols.length - 1 + 4 }, (_, c) => <td key={c} className={cell}>{F(`r${r}_${c}`, 'text-center')}</td>)}
          </tr>
        ))}</tbody>
      </table>
      <table className="mt-3 w-full border-collapse"><tbody>
        <tr><td rowSpan={2} className={`${cell} font-semibold`}>Environmental Condition</td><td className={cell}>Temperature(deg C)</td><td className={cell}>{CAL_ENV.temperature}</td>
          {f.transmitter && <><td className={cell}>Calibration Reference</td><td className={cell}>{F('calRef')}</td></>}</tr>
        <tr><td className={cell}>Humidity(%RH)</td><td className={cell}>{CAL_ENV.humidity}</td>
          {f.transmitter && <><td className={cell}>Calibration Procedure</td><td className={cell}>{F('calProc')}</td></>}</tr>
      </tbody></table>
      {f.transmitter && <div className="mt-2"><div className="font-semibold">Remarks:</div>{CAL_REMARKS.map(r => <div key={r}>{r}</div>)}</div>}
      <table className="cal-sign mt-3 w-full border-collapse"><tbody>
        <tr><td className={cell} /><th className={cell}>Calibrated By</th><th className={cell}>Witnessed BY</th><th className={cell}>Accepted BY</th></tr>
        {['NAME', 'SIGNATURE', 'DATE'].map(l => (
          <tr key={l}><td className={`${cell} font-semibold`}>{l}</td>{['cal', 'wit', 'acc'].map(k => <td key={k} className={`${cell} h-8`}>{l !== 'SIGNATURE' && F(`s_${l}_${k}`)}</td>)}</tr>
        ))}
      </tbody></table>
    </div>
  );
};

const Calibration = () => {
  const [head, setHead] = useState({ plant: '', order: '', lot: '' });
  const [type, setType] = useState<CalibrationType>('pressure-gauge');
  const [values, setValues] = useState<Values>({});
  const set = (k: string, x: string) => setValues(p => ({ ...p, [k]: x }));
  const [loading, setLoading] = useState(false);
  const fetchFromSap = async () => {
    setLoading(true);
    try {
      const r = await fetchCalibrationCertificate({ orderType: CALIBRATION_ORDER_TYPE, ...head });
      if (r.type) setType(r.type);
      setValues(r.values);
      toast.success('Calibration certificate loaded from SAP');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to fetch calibration certificate');
    } finally { setLoading(false); }
  };
  return (
    <div className="space-y-6">
      <style>{`@media print {
        @page { size: A4 portrait; margin: 10mm; }
        body * { visibility: hidden !important; }
        .cal-print, .cal-print * { visibility: visible !important; }
        .cal-print { position: absolute; left: 0; top: 0; width: 100%; }
        .cal-print tr, .cal-sign { break-inside: avoid; }
        .no-print { display: none !important; }
      }`}</style>
      <div className="no-print">
        <h1 className="flex items-center gap-2 text-2xl font-bold"><Gauge className="h-6 w-6 text-primary" />Calibration</h1>
        <p className="text-sm text-muted-foreground">Enter the order details, pick the instrument and print the certificate</p>
      </div>
      <Card className="glass-card no-print"><CardContent className="grid gap-4 pt-6 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1"><Label htmlFor="cal-ot">Order Type</Label><Input id="cal-ot" value={CALIBRATION_ORDER_TYPE} disabled readOnly className="bg-muted" /></div>
        <div className="space-y-1"><Label htmlFor="cal-plant">Plant</Label><Input id="cal-plant" value={head.plant} onChange={e => setHead(h => ({ ...h, plant: e.target.value }))} /></div>
        <div className="space-y-1"><Label htmlFor="cal-order">Maintenance Order No</Label><Input id="cal-order" value={head.order} onChange={e => setHead(h => ({ ...h, order: e.target.value }))} /></div>
        <div className="space-y-1"><Label htmlFor="cal-lot">Inspection Lot No</Label><Input id="cal-lot" value={head.lot} onChange={e => setHead(h => ({ ...h, lot: e.target.value }))} /></div>
        <div className="space-y-1"><Label>Certificate Type</Label>
          <Select value={type} onValueChange={v => setType(v as CalibrationType)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{CALIBRATION_FORMS.map(f => <SelectItem key={f.type} value={f.type}>{f.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="flex items-end gap-2">
          <Button variant="outline" onClick={fetchFromSap} disabled={loading}>{loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}Fetch</Button>
          <Button onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />Print</Button>
          <Button variant="outline" onClick={() => { setValues({}); setHead({ plant: '', order: '', lot: '' }); }}><RotateCcw className="mr-2 h-4 w-4" />Reset</Button>
        </div>
      </CardContent></Card>
      <Certificate key={type} type={type} head={head} v={values} set={set} />
    </div>
  );
};

export default Calibration;

import { useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FilePlus2, FilePen, Eye, FileBarChart, PackageCheck, Building2, Factory, Printer, Search, type LucideIcon } from 'lucide-react';
import Swal from 'sweetalert2';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import GatePassFormView from '@/components/gatepass/GatePassForm';
import GatePassPrint from '@/components/gatepass/GatePassPrint';
import { findRlDisplayConfig, fetchRgpRecord } from '@/lib/sapRgpChange';
import {
  NOT_CONFIGURED, STAGES, emptyHistory, emptyRow, emptyRows, findGatePassConfig, gatePassTCode, gatePassTitle,
  kindFromSlug, MATERIAL_ROWS, submitGatePassAction, validateGatePass, type GatePassAction, type GatePassForm, type GatePassKind, type GatePassStage,
} from '@/lib/gatePass';
import { PlantF4Input } from '@/components/shared/PlantF4Input';
import { emptyReportFilters, fetchGatePassReport, type GatePassReportFilters, type GatePassReportRow } from '@/lib/sapGatePassReport';

const TABS: { key: string; label: string; icon: LucideIcon; description: string }[] = [
  { key: 'create', label: 'Create', icon: FilePlus2, description: 'Create a gate pass from a requisition letter' },
  { key: 'change', label: 'Change', icon: FilePen, description: 'Change an existing gate pass' },
  { key: 'display', label: 'Display', icon: Eye, description: 'Display and print a gate pass' },
  { key: 'report', label: 'Report', icon: FileBarChart, description: 'Gate pass report' },
  { key: 'store-incharge', label: 'Store Incharge', icon: PackageCheck, description: 'Store Incharge approval' },
  { key: 'plant-scm-head', label: 'Plant SCM Head', icon: Building2, description: 'Plant SCM Head approval' },
  { key: 'plant-head', label: 'Plant Head', icon: Factory, description: 'Plant Head approval' },
];

const REPORT_FIELDS: [string, keyof GatePassReportFilters, keyof GatePassReportFilters, string?][] = [
  ['Plant', 'plantFrom', 'plantTo'], ['Date', 'dateFrom', 'dateTo', 'date'], ['Department', 'deptFrom', 'deptTo'],
  ['Maintenance Order', 'orderFrom', 'orderTo'], ['Purchase Order', 'poFrom', 'poTo'], ['Gate Pass No.', 'gpFrom', 'gpTo'], ['Status', 'statusFrom', 'statusTo'],
];
const REPORT_COLS: [keyof GatePassReportRow, string][] = [
  ['gpNo', 'GP No.'], ['gpStatus', 'Status'], ['gpLevel', 'Level'], ['rlNo', 'RL No.'], ['plant', 'Plant'], ['plantName', 'Plant Name'], ['department', 'Department'],
  ['passDate', 'Date'], ['maintenanceOrder', 'Maint. Order'], ['purchaseOrder', 'PO'], ['purpose', 'Purpose'], ['sendAddress', 'Sending To'], ['returnDate', 'Return Date'],
  ['vehicleNo', 'Vehicle'], ['requester', 'Requester'], ['hodName', 'HOD'], ['hodDate', 'HOD Date'], ['hodRemarks', 'HOD Remarks'], ['itemNo', 'Item'],
  ['materialCode', 'Material'], ['materialDesc', 'Description'], ['uom', 'UOM'], ['quantity', 'Qty'], ['itemRemarks', 'Item Remarks'],
];
const today = () => new Date().toISOString().slice(0, 10);
const blankForm = (): GatePassForm => ({ gpNo: '', rlNo: '', plant: '', plantName: '', date: today(), department: '', order: '', po: '', address: '', vehicle: '', purpose: '', returnDate: '', preparedBy: '' });

const ApiNotice = ({ kind, actions }: { kind: GatePassKind; actions: GatePassAction[] }) => {
  const missing = actions.filter(a => !findGatePassConfig(kind, a));
  if (!missing.length) return null;
  return <Alert><AlertDescription>{NOT_CONFIGURED} Waiting for the SAP API for: {missing.join(', ')}. Add it in API Settings under "Gate Pass {kind} …".</AlertDescription></Alert>;
};

const Header = ({ kind, tab, back }: { kind: GatePassKind; tab?: string; back: () => void }) => (
  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between print:hidden">
    <div className="flex items-center gap-2">
      {tab && <Button variant="ghost" size="icon" onClick={back} aria-label="Back"><ArrowLeft className="h-4 w-4" /></Button>}
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{gatePassTitle(kind)}{tab ? ` — ${TABS.find(t => t.key === tab)?.label}` : ''}</h1>
        {!tab && <p className="text-sm text-muted-foreground">Choose an option to continue</p>}
      </div>
    </div>
    <Badge variant="secondary" className="w-fit font-mono">T-Code: {gatePassTCode(kind)}</Badge>
  </div>
);

const GatePassScreen = () => {
  const { type, tab } = useParams();
  const navigate = useNavigate();
  const kind = kindFromSlug(type);
  const [step, setStep] = useState<1 | 2>(1);
  const [lookup, setLookup] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState<GatePassForm>(blankForm);
  const [rows, setRows] = useState(emptyRows);
  const [errors, setErrors] = useState<string[]>([]);
  const busy = useRef(false);
  const history = useMemo(emptyHistory, []);
  const [rf, setRf] = useState<GatePassReportFilters>(emptyReportFilters);
  const [report, setReport] = useState<GatePassReportRow[] | null>(null);
  const [reportError, setReportError] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const reportSeq = useRef(0);

  if (!kind) return <p className="text-sm">Unknown gate pass type.</p>;
  const base = `/gate-pass/${type}`;
  const back = () => navigate(base);

  if (!tab) return (
    <div className="space-y-6">
      <Header kind={kind} back={back} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {TABS.map(({ key, label, description, icon: Icon }) => (
          <button key={key} type="button" onClick={() => navigate(`${base}/${key}`)} className="text-left rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Card className="glass-card h-full transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-md">
              <CardContent className="flex flex-col gap-3 p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-6 w-6" /></div>
                <div><p className="font-semibold">{label}</p><p className="text-sm text-muted-foreground">{description}</p></div>
              </CardContent>
            </Card>
          </button>
        ))}
      </div>
    </div>
  );

  const loadLetter = async () => {
    if (!lookup.trim() || loading) return;
    setLoading(true); setError('');
    try {
      const cfg = findRlDisplayConfig();
      if (!cfg) throw new Error('The "RL Display" API is not active in API Settings.');
      const rec = await fetchRgpRecord(cfg, lookup.trim(), kind);
      if (!rec) throw new Error(`No ${kind} requisition letter ${lookup.trim()} was found in SAP.`);
      setForm({ ...blankForm(), rlNo: rec.rlNo, plant: rec.plant, plantName: rec.plantName, department: rec.department, order: rec.order, po: rec.po, address: rec.address, vehicle: rec.vehicle, purpose: rec.purpose, returnDate: kind === 'RGP' ? rec.returnDate : '', preparedBy: rec.reqName });
      const r = rec.rows.slice(0, MATERIAL_ROWS).map(x => ({ ...emptyRow(), code: x.code, desc: x.desc, uom: x.uom, qty: x.qty }));
      setRows([...r, ...Array.from({ length: MATERIAL_ROWS - r.length }, emptyRow)]);
      setStep(2);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setLoading(false); }
  };

  const runReport = async () => {
    const cfg = findGatePassConfig(kind, 'Report');
    if (!cfg) { setReportError(NOT_CONFIGURED); return; }
    const seq = ++reportSeq.current;
    setReportLoading(true); setReportError(''); setReport(null);
    try {
      const res = await fetchGatePassReport(cfg, kind, rf);
      if (seq !== reportSeq.current) return;
      if (res.ok) setReport(res.rows); else setReportError(res.message);
    } catch (e) { if (seq === reportSeq.current) setReportError(e instanceof Error ? e.message : String(e)); }
    finally { if (seq === reportSeq.current) setReportLoading(false); }
  };

  const run = async (action: GatePassAction, validate = false) => {
    if (busy.current) return;
    if (validate) { const v = validateGatePass(kind, form, rows); setErrors(v); if (v.length) return; }
    busy.current = true;
    try {
      const res = await submitGatePassAction(kind, action);
      await Swal.fire({ icon: 'info', title: 'Not sent to SAP', text: res.message });
    } finally { busy.current = false; }
  };

  const lookupStep = (label: string, onGo: () => void, actions: GatePassAction[]) => (
    <Card className="max-w-lg"><CardContent className="space-y-3 p-6">
      <ApiNotice kind={kind} actions={actions} />
      <Label>{label}</Label>
      <div className="flex gap-2">
        <Input value={lookup} onChange={e => setLookup(e.target.value)} onKeyDown={e => e.key === 'Enter' && onGo()} />
        <Button onClick={onGo} disabled={loading || !lookup.trim()}><Search className="mr-1 h-4 w-4" />{loading ? 'Loading…' : 'Continue'}</Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </CardContent></Card>
  );

  const errorList = errors.length > 0 && <Alert variant="destructive"><AlertDescription><ul className="list-disc pl-4">{errors.map(e => <li key={e}>{e}</li>)}</ul></AlertDescription></Alert>;
  const stage = STAGES.find(s => s.key === tab)?.key as GatePassStage | undefined;
  const gpLabel = `${kind === 'RGP' ? 'Returnable' : 'Non-Returnable'} Gate Pass No.`;
  const gpLookup = () => { setError(''); if (!findGatePassConfig(kind, 'Display')) setError(NOT_CONFIGURED); };

  return (
    <div className="space-y-4">
      <Header kind={kind} tab={tab} back={back} />
      <div className="print:hidden space-y-4">
        {tab === 'create' && (step === 1
          ? lookupStep(`${kind === 'RGP' ? 'Returnable' : 'Non-Returnable'} Gate Pass Requisition Letter No.`, loadLetter, ['Create'])
          : <>
              <ApiNotice kind={kind} actions={['Create']} />
              {errorList}
              <GatePassFormView kind={kind} form={form} rows={rows} history={history} onForm={setForm} onRows={setRows} />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => { setStep(1); setErrors([]); }}>Cancel</Button>
                <Button variant="outline" onClick={() => window.print()}><Printer className="mr-1 h-4 w-4" />Print</Button>
                <Button onClick={() => run('Create', true)}>Send to Store Incharge Approval</Button>
              </div>
            </>)}
        {(tab === 'change' || tab === 'display') && lookupStep(gpLabel, gpLookup, tab === 'change' ? ['Display', 'Change'] : ['Display'])}
        {tab === 'report' && (
          <Card><CardContent className="space-y-3 p-6">
            <ApiNotice kind={kind} actions={['Report']} />
            <div className="grid gap-x-4 gap-y-2 sm:grid-cols-[160px_1fr_1fr]">
              <span /><Label className="text-xs text-muted-foreground">From</Label><Label className="text-xs text-muted-foreground">To</Label>
              {REPORT_FIELDS.map(([l, a, b, ty]) => (
                <div key={a} className="contents">
                  <Label className="self-center text-xs">{l}</Label>
                  {([a, b] as const).map(k => a === 'plantFrom' ? <PlantF4Input key={k} className="h-8" value={rf[k]} onChange={v => setRf({ ...rf, [k]: v })} /> : <Input key={k} type={ty || 'text'} className="h-8" value={rf[k]} onChange={e => setRf({ ...rf, [k]: e.target.value })} />)}
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => { setRf(emptyReportFilters()); setReport(null); }}>Clear</Button>
              <Button onClick={runReport} disabled={reportLoading}>{reportLoading ? 'Loading…' : 'Execute'}</Button>
            </div>
            {reportError && <Alert variant="destructive"><AlertDescription>{reportError}</AlertDescription></Alert>}
            {report && (report.length === 0 ? <p className="text-sm text-muted-foreground">No {kind} gate passes found for these filters.</p> : (
              <div className="overflow-auto rounded-md border">
                <p className="px-3 py-2 text-xs text-muted-foreground">{report.length} line(s)</p>
                <table className="w-full text-xs">
                  <thead className="bg-muted/50"><tr>{REPORT_COLS.filter(([k]) => k !== 'returnDate' || kind === 'RGP').map(([, l]) => <th key={l} className="whitespace-nowrap px-2 py-1.5 text-left font-semibold">{l}</th>)}</tr></thead>
                  <tbody>{report.map((r, i) => <tr key={i} className="border-t">{REPORT_COLS.filter(([k]) => k !== 'returnDate' || kind === 'RGP').map(([k]) => <td key={k} className="whitespace-nowrap px-2 py-1">{r[k]}</td>)}</tr>)}</tbody>
                </table>
              </div>
            ))}
          </CardContent></Card>
        )}
        {stage && (
          <Card><CardContent className="space-y-3 p-6">
            <ApiNotice kind={kind} actions={['Report', 'Approve', 'Reject']} />
            <p className="text-sm text-muted-foreground">Gate passes waiting for {STAGES.find(s => s.key === stage)?.label} approval appear here once the SAP list API is connected. Approval follows Store Incharge → Plant SCM Head → Plant Head.</p>
          </CardContent></Card>
        )}
        {tab === 'display' && step === 2 && <Button variant="outline" onClick={() => window.print()}><Printer className="mr-1 h-4 w-4" />Print</Button>}
      </div>
      {(tab === 'display' || tab === 'create') && step === 2 && <GatePassPrint kind={kind} form={form} rows={rows} history={history} />}
    </div>
  );
};

export default GatePassScreen;

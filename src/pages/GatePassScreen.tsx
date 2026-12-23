import { useAppBack } from '@/hooks/useAppBack';
import { useEffect, useRef, useState } from 'react';
import { fetchSapConfigs, fetchSapSystems, fetchMiddlewareSettings } from '@/lib/sapConfig';
import { fetchGatePassList, findGatePassListConfig, gatePassHistory, type GatePassListRecord } from '@/lib/sapGatePassList';
import { documentNumberInput } from '@/lib/gatePassNumberInput';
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
import { GatePassDateInput } from '@/components/gatepass/GatePassDateInput';
import { formatSapDocumentDate } from '@/lib/gatePassSapDetails';
import { GatePassDashboard } from '@/components/gatepass/GatePassDashboard';
import {
  DEPARTMENTS, GP_STATUSES, canActOnStage, canRevokeStage, pendingStageText, NOT_CONFIGURED, STAGES, emptyHistory, findGatePassConfig, gatePassTCode, gatePassTitle,
  kindFromSlug, type ApprovalHistory, type GatePassAction, type GatePassForm, type GatePassKind, type GatePassStage,
} from '@/lib/gatePass';
import { OptionF4Input, type F4Option } from '@/components/shared/OptionF4Input';
import { callGatePass, type GatePassApproval, type GatePassResult, type GatePassSapAction } from '@/lib/sapGatePass';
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
  ['passDate', 'Date'], ['maintenanceOrder', 'Maint. Order'], ['purchaseOrder', 'PO'], ['purpose', 'Purpose'], ['sendAddress', 'Sending To'], ['returnDate', 'Expected Date of Return'],
  ['vehicleNo', 'Vehicle'], ['requester', 'Requester'], ['hodName', 'HOD'], ['hodDate', 'HOD Date'], ['hodRemarks', 'HOD Remarks'], ['itemNo', 'Item'],
  ['materialCode', 'Material'], ['materialDesc', 'Description'], ['uom', 'UOM'], ['quantity', 'Qty'], ['itemRemarks', 'Item Remarks'],
];
const today = () => new Date().toISOString().slice(0, 10);
const blankForm = (): GatePassForm => ({ gpNo: '', rlNo: '', plant: '', plantName: '', date: today(), department: '', order: '', po: '', address: '', vehicle: '', purpose: '', returnDate: '', preparedBy: '' });

const REPORT_F4: Partial<Record<keyof GatePassReportFilters, F4Option[]>> = {
  deptFrom: DEPARTMENTS.map(d => ({ value: d.replace(/ Department$/, '') })), deptTo: DEPARTMENTS.map(d => ({ value: d.replace(/ Department$/, '') })),
  statusFrom: GP_STATUSES.map(v => ({ value: v })), statusTo: GP_STATUSES.map(v => ({ value: v })),
};
type Ok = Extract<GatePassResult, { ok: true }>;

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
  const returnToPrevious = useAppBack(`/gate-pass/${type}`);
  const kind = kindFromSlug(type);
  const [step, setStep] = useState<1 | 2>(1);
  const [lookup, setLookup] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState<GatePassForm>(blankForm);
  const [rows, setRows] = useState<import('@/lib/gatePass').GatePassRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const busy = useRef(false);
  const [history, setHistory] = useState<ApprovalHistory>(emptyHistory);
  const [details, setDetails] = useState<Ok['header']>();
  const [approvals, setApprovals] = useState<GatePassApproval[]>([]);
  const [itemNos, setItemNos] = useState<string[]>([]);
  const [gpStatus, setGpStatus] = useState('');
  const [gpOptions, setGpOptions] = useState<F4Option[]>([]);
  const [gpOptLoading, setGpOptLoading] = useState(false);
  const loadedFor = useRef('');
  const [rf, setRf] = useState<GatePassReportFilters>(emptyReportFilters);
  const [report, setReport] = useState<GatePassReportRow[] | null>(null);
  const [reportError, setReportError] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const reportSeq = useRef(0);
  const userListScreen = tab === 'display' || STAGES.some(s => s.key === tab);
  const [passes, setPasses] = useState<GatePassListRecord[] | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState('');
  const listSeq = useRef(0);
  const readPasses = async (passKind: GatePassKind) => {
    await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
    const cfg = findGatePassListConfig(passKind);
    if (!cfg) throw new Error(NOT_CONFIGURED);
    return fetchGatePassList(cfg, passKind, tab === 'display');
  };
  useEffect(() => {
    const seq = ++listSeq.current;
    setStep(1); setPasses(null); setError(''); setListError('');
    if (!kind || !userListScreen) return;
    setListLoading(true);
    void readPasses(kind).then(data => { if (seq === listSeq.current) setPasses(data); })
      .catch(e => { if (seq === listSeq.current) setListError(e instanceof Error ? e.message : String(e)); })
      .finally(() => { if (seq === listSeq.current) setListLoading(false); });
    return () => { listSeq.current += 1; };
  }, [kind, tab, userListScreen]);

  if (!kind) return <p className="text-sm">Unknown gate pass type.</p>;
  const base = `/gate-pass/${type}`;
  const back = () => {
    if (step === 2) { setStep(1); setErrors([]); setError(''); }
    else returnToPrevious();
  };

  if (!tab) return <GatePassDashboard kind={kind} />;

  const apply = (r: Ok) => {
    const h = r.header;
    setDetails(h);
    setForm({ ...blankForm(), gpNo: h.gpNo, rlNo: h.rlNo, plant: h.plant, plantName: h.plantName, date: h.passDate, department: h.department, order: h.order, po: h.po, address: h.address, vehicle: h.vehicle, purpose: h.purpose, returnDate: h.returnDate, preparedBy: h.preparedBy || h.reqName });
    const items = r.items;
    setItemNos(items.map((x, i) => x.itemNo || String(i + 1)));
    const rr = items.map(x => ({ code: x.code, desc: x.desc, uom: x.uom, qty: x.qty, remarks: x.remarks, equipmentNo: x.equipmentNo, materialType: x.materialType }));
    setRows(rr);
    setApprovals(r.approvals); setGpStatus(h.gpStatus || (tab === 'display' ? h.status : '')); setHistory(gatePassHistory(r));
  };
  const call = async (a: GatePassAction, sap: GatePassSapAction, no: string, items?: { itemNo: string; remarks: string }[], remarks?: string): Promise<GatePassResult> => {
    const cfg = findGatePassConfig(kind, a);
    if (!cfg) return { ok: false, message: NOT_CONFIGURED };
    try { return await callGatePass(cfg, kind, sap, no, items, remarks); } catch (e) { return { ok: false, message: e instanceof Error ? e.message : String(e) }; }
  };
  const doLookup = async (a: GatePassAction, sap: GatePassSapAction) => {
    if (!lookup.trim() || loading) return;
    setLoading(true); setError('');
    const r = await call(a, sap, lookup.trim());
    setLoading(false);
    if (!r.ok) { setError(r.message); return; }
    apply(r); setStep(2);
  };
  const loadLetter = () => doLookup('Fetch RL', 'FETCH_RL');
  const openListRecord = async (record: Ok) => {
    if (loading || listLoading) return;
    const seq = listSeq.current;
    setError('');
    let selected = record;
    if (record.header.gpNo && (!record.header.preparedBy || (tab === 'display' && (!record.header.address || !record.header.returnDate)))) {
      setLoading(true);
      try {
        const detail = await call('Display', 'FETCH_GP', record.header.gpNo);
        if (seq !== listSeq.current) return;
        if (!detail.ok) setError(detail.message);
        else if (detail.header.gpNo !== record.header.gpNo || detail.header.gpType !== kind) setError('SAP returned details for a different Gate Pass.');
        else selected = { ...record, header: { ...record.header, preparedBy: record.header.preparedBy || detail.header.preparedBy,
          ...(tab === 'display' ? { address: record.header.address || detail.header.address, returnDate: record.header.returnDate || detail.header.returnDate } : {}) } };
      } finally { if (seq === listSeq.current) setLoading(false); }
    }
    if (seq !== listSeq.current) return;
    setLookup(selected.header.gpNo || selected.header.rlNo);
    apply(selected); setStep(2);
  };
  const loadGp = async () => {
    if (!userListScreen) return doLookup('Display', 'FETCH_GP');
    if (!lookup.trim() || loading || listLoading) return;
    setLoading(true); setError('');
    const seq = listSeq.current;
    try {
      const data = passes ?? await readPasses(kind);
      if (seq !== listSeq.current) return;
      setPasses(data);
      const hit = data.find(r => r.header.gpNo === lookup.trim() || (tab === 'display' && r.header.rlNo === lookup.trim()));
      if (hit) { setLoading(false); await openListRecord(hit); } else setError(`Gate Pass not found: ${lookup.trim()}`);
    } catch (e) { if (seq === listSeq.current) setError(e instanceof Error ? e.message : String(e)); }
    finally { if (seq === listSeq.current) setLoading(false); }
  };
  const loadGpOptions = async () => {
    if (loadedFor.current === kind || gpOptLoading) return;
    const cfg = findGatePassConfig(kind, 'Report'); if (!cfg) return;
    setGpOptLoading(true);
    try {
      const res = await fetchGatePassReport(cfg, kind, emptyReportFilters());
      if (res.ok) { loadedFor.current = kind; const seen = new Map<string, string>(); res.rows.forEach(r => r.gpNo && !seen.has(r.gpNo) && seen.set(r.gpNo, [r.gpStatus, r.plant].filter(Boolean).join(' · '))); setGpOptions([...seen].map(([value, label]) => ({ value, label }))); }
    } catch { /* manual entry still works */ } finally { setGpOptLoading(false); }
  };

  const write = async (a: GatePassAction, sap: GatePassSapAction, no: string, confirmText: string, items?: { itemNo: string; remarks: string }[]) => {
    if (busy.current || !no) return;
    const needRemarks = sap === 'REJECT_GP' || sap === 'REVOKE_GP';
    const c = await Swal.fire({ icon: 'question', text: confirmText, showCancelButton: true, confirmButtonText: 'Yes',
      ...(needRemarks ? { input: 'text' as const, inputLabel: sap === 'REJECT_GP' ? 'Remarks' : 'Remarks (optional)', inputAttributes: { maxlength: '40' }, inputValidator: (v: string) => (sap === 'REJECT_GP' && !v.trim() ? 'Remarks are required.' : null) } : {}) });
    if (!c.isConfirmed) return;
    busy.current = true; setLoading(true);
    try {
      const r = await call(a, sap, no, items, needRemarks ? String(c.value || '') : undefined);
      if (r.ok) { apply(r); loadedFor.current = ''; if (userListScreen) setPasses(null); }
      await Swal.fire({ icon: r.ok ? 'success' : 'error', text: r.message || (r.ok ? 'Done.' : 'SAP did not confirm the request.') });
    } finally { busy.current = false; setLoading(false); }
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

  const lookupStep = (label: string, onGo: () => void, actions: GatePassAction[]) => (
    <Card className="max-w-lg"><CardContent className="space-y-3 p-6">
      <ApiNotice kind={kind} actions={userListScreen ? actions.filter(a => a !== 'Display') : actions} />
      <Label htmlFor="gate-pass-lookup">{label}</Label>
      <div className="flex gap-2">
        <Input id="gate-pass-lookup" maxLength={10} inputMode="numeric" value={lookup} onChange={e => setLookup(documentNumberInput(e.target.value))} onKeyDown={e => e.key === 'Enter' && onGo()} />
        <Button onClick={onGo} disabled={loading || !lookup.trim()}><Search className="mr-1 h-4 w-4" />{loading ? 'Loading…' : 'Continue'}</Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </CardContent></Card>
  );

  const errorList = errors.length > 0 && <Alert variant="destructive"><AlertDescription><ul className="list-disc pl-4">{errors.map(e => <li key={e}>{e}</li>)}</ul></AlertDescription></Alert>;
  const stage = STAGES.find(s => s.key === tab)?.key as GatePassStage | undefined;
  const gpLabel = `${kind === 'RGP' ? 'Returnable' : 'Non-Returnable'} Gate Pass No.`;
  const view = (extra: { remarksOnly?: boolean } = {}) => <GatePassFormView kind={kind} form={form} rows={rows} history={history} details={details} approvals={tab === 'change' ? approvals : []} status={gpStatus} showGpNo={!!form.gpNo} showItemDetails readOnly={loading || !extra.remarksOnly} remarksOnly={extra.remarksOnly} onForm={setForm} onRows={setRows} />;
  const canPrint = step === 2 && !loading && !!(tab === 'create' ? form.rlNo : form.gpNo);
  const printButton = <Button variant="teal" className="disabled:bg-none disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none disabled:opacity-100" disabled={!canPrint} onClick={() => { if (canPrint) window.print(); }}><Printer className="mr-2 h-4 w-4" />Print</Button>;
  const reset = () => { setStep(1); setErrors([]); setError(''); };
  const remarkItems = () => itemNos.map((n, i) => ({ itemNo: n, remarks: rows[i]?.remarks ?? '' }));

  return (
    <div className="space-y-4">
      <Header kind={kind} tab={tab} back={back} />
      <div className="print:hidden space-y-4">
        {tab === 'create' && (step === 1
          ? lookupStep(`${kind === 'RGP' ? 'Returnable' : 'Non-Returnable'} Gate Pass Requisition Letter No.`, loadLetter, ['Fetch RL', 'Create'])
          : <>
              {errorList}
              {view()}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={reset}>Cancel</Button>
                <Button disabled={loading || !!form.gpNo} onClick={() => write('Create', 'GENERATE_GP', form.rlNo, `Generate the gate pass for requisition letter ${form.rlNo} and send it for approval?`)}>{form.gpNo ? `Gate Pass ${form.gpNo} generated` : 'Generate Gate Pass'}</Button>
              </div>
            </>)}
        {(tab === 'change' || tab === 'display' || stage) && step === 1 && lookupStep(gpLabel, loadGp, tab === 'change' ? ['Display', 'Change'] : tab === 'display' ? ['Display'] : ['Display', 'Approve', 'Reject', 'Revoke'])}
        {userListScreen && step === 1 && <section className="space-y-3" aria-label="Gate Pass list">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Gate Passes</h2><Button variant="outline" disabled={listLoading || loading} onClick={async () => {
            const seq = ++listSeq.current; setListLoading(true); setListError(''); setPasses(null);
            try { const data = await readPasses(kind); if (seq === listSeq.current) setPasses(data); }
            catch (e) { if (seq === listSeq.current) setListError(e instanceof Error ? e.message : String(e)); }
            finally { if (seq === listSeq.current) setListLoading(false); }
          }}>Refresh</Button></div>
          {listError && <Alert variant="destructive"><AlertDescription>{listError}</AlertDescription></Alert>}
          <div className="overflow-auto rounded-md border"><table className="w-full text-sm"><thead className="bg-muted"><tr>{['Gate Pass No.', 'Requisition Letter No.', 'Date', 'Plant', 'Department', 'Status', ''].map((label, i) => <th key={i} className="whitespace-nowrap p-3 text-left">{label}</th>)}</tr></thead>
            <tbody>{passes?.map(r => <tr key={r.header.gpNo || r.header.rlNo} className="border-t"><td className="p-3">{r.header.gpNo || '—'}</td><td className="p-3">{r.header.rlNo}</td><td className="whitespace-nowrap p-3">{formatSapDocumentDate(r.header.passDate)}</td><td className="p-3">{r.header.plant}</td><td className="p-3">{r.header.department}</td><td className="p-3">{r.header.gpStatus || (tab === 'display' ? r.header.status : '')}</td><td className="p-3"><Button variant="outline" size="sm" disabled={loading || listLoading} onClick={() => void openListRecord(r)}>View</Button></td></tr>)}
              {!passes?.length && <tr><td colSpan={7} className="p-6 text-center text-muted-foreground">{listLoading ? 'Loading…' : listError ? 'Unable to load Gate Passes.' : 'No Gate Passes found.'}</td></tr>}
            </tbody></table></div>
        </section>}
        {(tab === 'change' || tab === 'display' || stage) && step === 2 && <>
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          {view({ remarksOnly: tab === 'change' || !!stage })}
          {tab !== 'display' && <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={reset}>Back</Button>
            {(tab === 'change' || stage) && <Button disabled={loading} onClick={() => write('Change', 'UPDATE_GP_REMARKS', form.gpNo, `Save item remarks for gate pass ${form.gpNo}?`, remarkItems())}>Save</Button>}
            {stage && <>
              <p className="mr-auto self-center text-sm text-muted-foreground">{pendingStageText(history)}</p>
              <Button variant="outline" disabled={loading || !canRevokeStage(history, stage)} onClick={() => write('Revoke', 'REVOKE_GP', form.gpNo, `Revoke gate pass ${form.gpNo}?`)}>Revoke</Button>
              <Button variant="destructive" disabled={loading || !canActOnStage(history, stage)} onClick={() => write('Reject', 'REJECT_GP', form.gpNo, `Reject gate pass ${form.gpNo}?`)}>Reject</Button>
              <Button disabled={loading || !canActOnStage(history, stage)} onClick={() => write('Approve', 'APPROVE_GP', form.gpNo, `Approve gate pass ${form.gpNo}?`)}>Approve</Button>
            </>}
          </div>}
        </>}
        {tab === 'report' && (
          <Card><CardContent className="space-y-3 p-6">
            <ApiNotice kind={kind} actions={['Report']} />
            <div className="grid gap-x-4 gap-y-2 sm:grid-cols-[160px_1fr_1fr]">
              <span /><Label className="text-xs text-muted-foreground">From</Label><Label className="text-xs text-muted-foreground">To</Label>
              {REPORT_FIELDS.map(([l, a, b, ty]) => (
                <div key={a} className="contents">
                  <Label className="self-center text-xs">{l}</Label>
                  {([a, b] as const).map(k => REPORT_F4[k] ? <OptionF4Input key={k} className="h-8" allowCustom value={rf[k]} onChange={v => setRf({ ...rf, [k]: v })} options={REPORT_F4[k]!} /> : k === 'gpFrom' || k === 'gpTo' ? <OptionF4Input key={k} className="h-8" allowCustom maxLength={10} inputMode="numeric" value={rf[k]} onChange={v => setRf({ ...rf, [k]: documentNumberInput(v) })} options={gpOptions} onOpen={loadGpOptions} loading={gpOptLoading} /> : a === 'plantFrom' ? <PlantF4Input key={k} className="h-8" value={rf[k]} onChange={v => setRf({ ...rf, [k]: v })} /> : ty === 'date' ? <GatePassDateInput key={k} label={`Date ${k === a ? "From" : "To"}`} value={rf[k]} onChange={v => setRf({ ...rf, [k]: v })} /> : <Input key={k} type={ty || 'text'} className="h-8" value={rf[k]} onChange={e => setRf({ ...rf, [k]: e.target.value })} />)}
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
                  <thead className="bg-muted/50"><tr>{REPORT_COLS.map(([, l]) => <th key={l} className="whitespace-nowrap px-2 py-1.5 text-left font-semibold">{l}</th>)}</tr></thead>
                  <tbody>{report.map((r, i) => <tr key={i} className="border-t">{REPORT_COLS.map(([k]) => <td key={k} className="whitespace-nowrap px-2 py-1">{['passDate', 'returnDate', 'hodDate'].includes(k) ? formatSapDocumentDate(r[k]) : r[k]}</td>)}</tr>)}</tbody>
                </table>
              </div>
            ))}
          </CardContent></Card>
        )}
      </div>
      {(tab === 'display' || tab === 'create') && step === 2 && <GatePassPrint kind={kind} form={form} rows={rows} history={history} details={details} />}
      {(tab === 'display' || tab === 'create') && <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end print:hidden">
        {step === 2 && <Button variant="outline" onClick={reset}><ArrowLeft className="mr-2 h-4 w-4" />Back</Button>}
        {printButton}
      </div>}
    </div>
  );
};

export default GatePassScreen;

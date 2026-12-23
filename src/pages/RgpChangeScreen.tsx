import { useAppBack } from '@/hooks/useAppBack';
import { formatSapDocumentDate } from '@/lib/gatePassSapDetails';
import { SapDocumentPeople } from '@/components/shared/SapDocumentPeople';
import { AddMaterialRowButton } from '@/components/shared/AddMaterialRowButton';
import { hasMaterialData } from '@/components/shared/materialRowPresentation';
import { RingSpinner } from '@/components/shared/RingSpinner';
import { confirmUnsavedLeave } from '@/components/shared/ConfirmDialog';
import { documentNumberInput } from '@/lib/gatePassNumberInput';
import { getPurchaseOrders } from '@/lib/sapPurchaseOrderMaster';
import { getPlantMaterial, getMaterials } from '@/lib/sapMaterialMaster';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, X, Search, Lock } from 'lucide-react';
import { fetchRgpRecord, findRlChangeConfig, findRlDisplayConfig, rgpApprovalState, submitRgpChange, type RgpRecord } from '@/lib/sapRgpChange';
import { showNotificationActionAlert } from '@/lib/notificationActionAlert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

const toDDMMYYYY = formatSapDocumentDate;
interface Row { code: string; desc: string; uom: string; qty: string; equipmentNo: string; materialType: string }
type Form = { order: string; po: string; purpose: string; address: string; vehicle: string; returnDate: string; remarks: string };

const Field = ({ label, error, children, required }: { label: string; error?: string; children: React.ReactNode; required?: boolean }) => (
  <div className="space-y-1.5">
    <Label>{label}{required && <span className="text-destructive"> *</span>}</Label>
    {children}
    {error && <p className="text-xs text-destructive">{error}</p>}
  </div>
);

const RgpChangeScreen = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/gate-pass/rgp');
  const [rlNo, setRlNo] = useState('');
  const [searching, setSearching] = useState(false);
  const [notFound, setNotFound] = useState('');
  const [rec, setRec] = useState<RgpRecord | null>(null);
  const [f, setF] = useState<Form | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [baseline, setBaseline] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  const snapshot = JSON.stringify({ f, rows });
  const dirty = !!rec && snapshot !== baseline;
  const approval = rgpApprovalState(rec?.status ?? '');
  const locked = rec?.editable === false || approval === 'approved';

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const confirmLeave = async () => !dirty || await confirmUnsavedLeave();
  const goBack = async () => {
    if (busy.current || searching || !(await confirmLeave())) return;
    if (rec) {
      setRec(null); setF(null); setRows([]); setBaseline(''); setErrors({}); setNotFound('');
    } else returnToPrevious();
  };

  const load = (r: RgpRecord) => {
    const form: Form = { order: r.order, po: r.po, purpose: r.purpose, address: r.address, vehicle: r.vehicle, returnDate: r.returnDate, remarks: r.remarks };
    const rs = r.rows.map(x => ({ code: x.code, desc: x.desc, uom: x.uom, qty: x.qty, equipmentNo: x.equipmentNo, materialType: x.materialType }));
    setRec(r); setF(form); setRows(rs); setErrors({});
    setBaseline(JSON.stringify({ f: form, rows: rs }));
  };

  const search = async () => {
    const no = rlNo.trim();
    if (!no) { setNotFound('Enter a Requisition Letter number.'); return; }
    if (!(await confirmLeave())) return;
    const config = findRlDisplayConfig();
    if (!config) { toast.error('No active "RL Display" API found in SAP API Settings.'); return; }
    setSearching(true); setNotFound('');
    try {
      const r = await fetchRgpRecord(config, no);
      if (!r) { setRec(null); setF(null); setNotFound(`Requisition Letter ${no} was not found.`); }
      else load(r);
    } catch (err) {
      setNotFound(err instanceof Error ? err.message : String(err));
    } finally { setSearching(false); }
  };

  const set = (k: keyof Form, v: string) => setF(p => (p ? { ...p, [k]: v } : p));
  const setRow = (i: number, k: keyof Row, v: string) => setRows(r => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const filled = useMemo(() => rows.map((r, i) => ({ ...r, n: i + 1 })).filter(r => r.code || r.desc || r.qty || r.equipmentNo || r.materialType), [rows]);

  const validate = () => {
    if (!f) return false;
    const e: Record<string, string> = {};
    if (!f.purpose.trim()) e.purpose = 'Purpose is required.';
    if (!f.address.trim()) e.address = 'Sending to Address is required.';
    if (!f.returnDate) e.returnDate = 'Expected return date is required.';
    if (!filled.length) e.rows = 'Enter at least one material.';
    rows.forEach((r, i) => {
      if ((r.code || r.desc) && !r.qty) e[`qty${i}`] = 'Quantity required.';
      if (r.qty && !/^\d{1,6}(\.\d{1,3})?$/.test(r.qty)) e[`qty${i}`] = 'Numbers only, max 6 digits.';
    });
    setErrors(e);
    return !Object.keys(e).length;
  };

  const save = async () => {
    if (busy.current || !rec || !f) return;
    if (!validate()) { toast.error('Please correct the highlighted fields.'); return; }
    const config = findRlChangeConfig();
    if (!config) { toast.error('No active "RL Change" API found in SAP API Settings.'); return; }
    busy.current = true; setSaving(true);
    try {
      const r = await submitRgpChange(config, rec, f, rows);
      await showNotificationActionAlert({ success: r.success, message: r.message, data: null });
      if (r.success) setBaseline(snapshot);
    } catch (err) {
      await showNotificationActionAlert({ success: false, message: err instanceof Error ? err.message : String(err), data: null });
    } finally { busy.current = false; setSaving(false); }
  };

  const dis = locked || saving;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={goBack} aria-label="Back"><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">REQUISITION LETTER RETURNABLE GATE PASS — CHANGE</h1>
            <p className="text-sm text-muted-foreground">Find a requisition letter and change its details</p>
          </div>
        </div>
        <Badge variant="secondary" className="w-fit font-mono">T-Code: ZPM_RGPRL</Badge>
      </div>

      <Card className="glass-card">
        <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="rl-no">Requisition Letter No.</Label>
            <Input id="rl-no" maxLength={10} inputMode="numeric" value={rlNo} onChange={e => setRlNo(documentNumberInput(e.target.value))} onKeyDown={e => e.key === 'Enter' && search()} />
          </div>
          <Button onClick={search} disabled={searching}>{searching ? <RingSpinner className="mr-2 h-4 w-4 " /> : <Search className="mr-2 h-4 w-4" />}{searching ? 'Searching…' : 'Search'}</Button>
        </CardContent>
        {notFound && <p className="px-6 pb-4 text-sm text-destructive">{notFound}</p>}
      </Card>

      {rec && f && (<>
        {locked && (
          <div className="flex items-start gap-2 rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            {approval === 'approved' ? 'This requisition letter is approved and can no longer be changed.' : `SAP marks this requisition letter as not editable${rec.status ? ` (status ${rec.status})` : ''}. Fields are locked.`}
          </div>
        )}

        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Basic Details</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Requisition Letter No."><Input value={rec.rlNo} readOnly disabled /></Field>
            <Field label="Plant Code"><Input value={rec.plant} readOnly disabled /></Field>
            <Field label="Plant Name"><Input value={rec.plantName} readOnly disabled /></Field>
            <Field label="Department"><Input value={rec.department} readOnly disabled /></Field>
            <Field label="Date"><Input value={toDDMMYYYY(rec.passDate)} readOnly disabled /></Field>
            <Field label="Status"><Input value={rec.status} readOnly disabled /></Field>
            <Field label="From"><Input value={rec.reqName || '—'} readOnly disabled /></Field>
            <Field label="Maintenance Order"><Input maxLength={12} disabled={dis} value={f.order} onChange={e => set('order', e.target.value)} /></Field>
            <Field label="Purchase Order"><Input list="sap-po-list" maxLength={10} disabled={dis} value={f.po} onChange={e => set('po', e.target.value)} /><datalist id="sap-po-list">{getPurchaseOrders(rec.plant || '').map(po => <option key={po} value={po} />)}</datalist></Field>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Material Details (Name &amp; Quantity)</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            {errors.rows && <p className="mb-2 text-xs text-destructive">{errors.rows}</p>}
            <table className="w-full min-w-[900px] text-sm">
              <thead><tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="p-2 w-14">S.No.</th><th className="p-2">Material Code</th><th className="p-2">Material Description</th><th className="p-2 w-36">Equipment No.</th><th className="p-2 w-36">Material Condition</th><th className="p-2 w-28">UOM</th><th className="p-2 w-32">Quantity</th>
              </tr></thead>
              <tbody>{rows.map((r, i) => (
                <tr key={i} className={`border-b last:border-0 ${hasMaterialData(r) ? '' : 'print:hidden'}`}>
                  <td className="p-2 text-muted-foreground">{i + 1}</td>
                  <td className="p-2"><Input maxLength={40} disabled={dis} value={r.code} list="sap-material-list" onChange={e => { const c = e.target.value; const m = getPlantMaterial(c, rec.plant); setRows(rs => rs.map((x, j) => (j === i ? { ...x, code: c, ...(m ? { desc: m.desc.slice(0, 40), uom: m.uom } : {}) } : x))); }} /></td>
                  <td className="p-2"><Input maxLength={40} disabled={dis} value={r.desc} onChange={e => setRow(i, 'desc', e.target.value)} /></td>
                  <td className="p-2"><Input maxLength={18} disabled={dis} value={r.equipmentNo} onChange={e => setRow(i, 'equipmentNo', e.target.value)} /></td>
                  <td className="p-2"><Input maxLength={20} disabled={dis} placeholder="e.g. DEFECTIVE" value={r.materialType} onChange={e => setRow(i, 'materialType', e.target.value.toUpperCase())} /></td>
                  <td className="p-2"><Input maxLength={3} disabled={dis} value={r.uom} onChange={e => setRow(i, 'uom', e.target.value)} /></td>
                  <td className="p-2">
                    <Input inputMode="decimal" maxLength={10} disabled={dis} value={r.qty} onChange={e => setRow(i, 'qty', e.target.value.replace(/[^\d.]/g, ''))} />
                    {errors[`qty${i}`] && <p className="mt-1 text-xs text-destructive">{errors[`qty${i}`]}</p>}
                  </td>
                </tr>))}</tbody><datalist id="sap-material-list">{getMaterials(rec.plant).map(m => <option key={m.code} value={m.code}>{m.desc} ({m.uom})</option>)}</datalist>
            </table>
            <AddMaterialRowButton disabled={dis} onClick={() => setRows(rs => [...rs, { code: '', desc: '', uom: '', qty: '', equipmentNo: '', materialType: '' }])} />
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Additional Details</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Remarks"><Input maxLength={40} disabled={dis} value={f.remarks} onChange={e => set('remarks', e.target.value)} /></Field>
            <Field label="Purpose of the Gate Pass" required error={errors.purpose}><Input maxLength={40} disabled={dis} value={f.purpose} onChange={e => set('purpose', e.target.value)} /></Field>
            <Field label="Sending to Address" required error={errors.address}><Input maxLength={100} disabled={dis} value={f.address} onChange={e => set('address', e.target.value)} /></Field>
            <Field label="Expected Date to Return" required error={errors.returnDate}>
              <Input type="date" disabled={dis} value={f.returnDate} onChange={e => set('returnDate', e.target.value)} />
            </Field>
            <Field label="Vehicle Number"><Input maxLength={10} disabled={dis} value={f.vehicle} onChange={e => set('vehicle', e.target.value.toUpperCase())} /></Field>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Requester and HOD Details</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Requester Name & Signature"><Input value={rec.reqName || '—'} readOnly disabled /></Field>
            <Field label="Requester Date"><Input value={toDDMMYYYY(rec.reqDate) || '—'} readOnly disabled /></Field>
            <Field label="HOD Name & Signature"><Input value={rec.hodName || rec.hodUser || '—'} readOnly disabled /></Field>
            <Field label="HOD Date"><Input value={toDDMMYYYY(rec.hodDate) || '—'} readOnly disabled /></Field>
            <div className="sm:col-span-2"><SapDocumentPeople details={rec} extrasOnly showStages /></div>
            <div className="sm:col-span-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">Approval Status:</span>
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${approval === 'approved' ? 'border-success/40 bg-success/10 text-success' : approval === 'rejected' ? 'border-destructive/40 bg-destructive/10 text-destructive' : 'border-warning/40 bg-warning/10 text-warning'}`}>
                {approval === 'approved' ? 'Approved' : approval === 'rejected' ? 'Rejected' : approval === 'pending' ? 'Pending HOD' : (rec.status || '—')}
              </span>
            </div>
            {rec.hodRemarks && <p className="sm:col-span-2 text-sm text-destructive">HOD Remarks: {rec.hodRemarks}</p>}
          </CardContent>
        </Card>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={goBack}><X className="mr-2 h-4 w-4" />Cancel</Button>
          <Button onClick={save} disabled={saving || locked || !dirty}>{saving ? <RingSpinner className="mr-2 h-4 w-4 " /> : <Save className="mr-2 h-4 w-4" />}{saving ? 'Saving…' : 'Save Changes'}</Button>
        </div>
      </>)}
    </div>
  );
};

export default RgpChangeScreen;

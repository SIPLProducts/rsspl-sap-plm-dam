import { useAppBack } from '@/hooks/useAppBack';
import { EquipmentF4Cell, MaterialTypeSelect } from '@/components/shared/RlItemFields';
import { AddMaterialRowButton } from '@/components/shared/AddMaterialRowButton';
import { hasMaterialData } from '@/components/shared/materialRowPresentation';
import { RingSpinner } from '@/components/shared/RingSpinner';
import RlLetterHeader from "@/components/shared/RlLetterHeader";
import { getPurchaseOrders } from '@/lib/sapPurchaseOrderMaster';
import { getPlantMaterial, getMaterials } from '@/lib/sapMaterialMaster';
import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, X, Info } from 'lucide-react';
import { findRlCreateConfig, submitRgpCreate } from '@/lib/sapRgpCreate';
import { showNotificationActionAlert } from '@/lib/notificationActionAlert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { SAP_PLANTS, getPlantName } from '@/lib/sapPlantMaster';
import { getMaintenanceOrders, getMaintenanceOrderDesc } from '@/lib/sapMaintenanceOrderMaster';

export const RGP_DEPARTMENTS = [
  'Electrical Department', 'Mechanical Department', 'C&I Department', 'Operations Department',
  'HSE Department', 'IT Department', 'Civil Department',
];

const ROWS = 1;
const toDDMMYYYY = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
};
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

interface Row { code: string; desc: string; uom: string; qty: string; equipmentNo: string; materialType: string }
const emptyRows = (): Row[] => Array.from({ length: ROWS }, () => ({ code: '', desc: '', uom: '', qty: '', equipmentNo: '', materialType: '' }));

const Field = ({ label, error, children, required }: { label: string; error?: string; children: React.ReactNode; required?: boolean }) => (
  <div className="space-y-1.5">
    <Label>{label}{required && <span className="text-destructive"> *</span>}</Label>
    {children}
    {error && <p className="text-xs text-destructive">{error}</p>}
  </div>
);

const RgpCreateScreen = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/gate-pass/rgp');
  const [date] = useState(todayIso);
  const [f, setF] = useState({ plant: '', plantName: '', department: '', order: '', po: '', remarks: '', purpose: '', address: '', returnDate: '', vehicle: '' });
  const [rows, setRows] = useState<Row[]>(emptyRows);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f, v: string) => setF(p => ({ ...p, [k]: v }));
  const setRow = (i: number, k: keyof Row, v: string) => setRows(r => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const filled = useMemo(() => rows.map((r, i) => ({ ...r, n: i + 1 })).filter(r => r.code || r.desc || r.qty || r.equipmentNo || r.materialType), [rows]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!f.plant.trim()) e.plant = 'Plant Code is required.';
    if (!f.department) e.department = 'Select a department.';
    if (!f.purpose.trim()) e.purpose = 'Purpose is required.';
    if (!f.address.trim()) e.address = 'Sending to Address is required.';
    if (!f.returnDate) e.returnDate = 'Expected return date is required.';
    else if (f.returnDate < date) e.returnDate = 'Return date cannot be before today.';
    if (!filled.length) e.rows = 'Enter at least one material.';
    rows.forEach((r, i) => {
      if ((r.code || r.desc) && !r.qty) e[`qty${i}`] = 'Quantity required.';
      if (r.qty && !/^\d{1,6}$/.test(r.qty)) e[`qty${i}`] = 'Numbers only, max 6.';
    });
    setErrors(e);
    return !Object.keys(e).length;
  };

  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);
  const submit = async () => {
    if (busy.current) return;
    if (!validate()) { toast.error('Please correct the highlighted fields.'); return; }
    const config = findRlCreateConfig();
    if (!config) { toast.error('No active "RL Create" API found in SAP API Settings.'); return; }
    busy.current = true; setSubmitting(true);
    try {
      const r = await submitRgpCreate(config, f, rows);
      await showNotificationActionAlert({ success: r.success, message: r.message, data: null });
      if (r.success) navigate(r.rlNo ? `/gate-pass/rgp/display?rl=${r.rlNo}` : '/gate-pass/rgp/display');
    } catch (err) {
      await showNotificationActionAlert({ success: false, message: err instanceof Error ? err.message : String(err), data: null });
    } finally { busy.current = false; setSubmitting(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={returnToPrevious} aria-label="Back"><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">REQUISITION LETTER RETURNABLE GATE PASS</h1>
            <p className="text-sm text-muted-foreground">Create</p>
          </div>
        </div>
        <Badge variant="secondary" className="w-fit font-mono">T-Code: ZPM_RGPRL</Badge>
      </div>

      <div className="flex items-start gap-2 rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        Plant Name fills in automatically from the Plant Code, and Maintenance Orders are suggested for the chosen plant. Purchase Orders are suggested for the chosen plant, and Material Code fills Description and UOM.
      </div>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Basic Details</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Plant Code" required error={errors.plant}><><Input list="sap-plant-list" maxLength={4} placeholder="Type or pick a plant" value={f.plant} onChange={e => { const c = e.target.value; setF(p => ({ ...p, plant: c, plantName: getPlantName(c) })); }} /><datalist id="sap-plant-list">{SAP_PLANTS.map(pl => <option key={pl.code} value={pl.code}>{pl.name}</option>)}</datalist></></Field>
          <Field label="Plant Name"><Input maxLength={30} value={f.plantName} onChange={e => set('plantName', e.target.value)} /></Field>
          <Field label="Department" required error={errors.department}>
            <Select value={f.department} onValueChange={v => set('department', v)}>
              <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
              <SelectContent>{RGP_DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Date"><Input value={toDDMMYYYY(date)} readOnly /></Field>
          <Field label="Maintenance Order"><><Input list="sap-order-list" maxLength={12} placeholder={getMaintenanceOrders(f.plant).length ? 'Type or pick an order' : undefined} value={f.order} onChange={e => set('order', e.target.value)} /><datalist id="sap-order-list">{getMaintenanceOrders(f.plant).map(o => <option key={o.order} value={o.order}>{o.desc}</option>)}</datalist>{getMaintenanceOrderDesc(f.plant, f.order) && <p className="text-xs text-muted-foreground">{getMaintenanceOrderDesc(f.plant, f.order)}</p>}</></Field>
          <Field label="Purchase Order"><Input list="sap-po-list" maxLength={10} value={f.po} onChange={e => set('po', e.target.value)} /><datalist id="sap-po-list">{getPurchaseOrders(f.plant || '').map(po => <option key={po} value={po} />)}</datalist></Field>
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
                <td className="p-2"><Input maxLength={40} value={r.code} list="sap-material-list" onChange={e => { const c = e.target.value; const m = getPlantMaterial(c, f.plant); setRows(rs => rs.map((x, j) => (j === i ? { ...x, code: c, ...(m ? { desc: m.desc.slice(0, 40), uom: m.uom } : {}) } : x))); }} /></td>
                <td className="p-2"><Input maxLength={40} value={r.desc} onChange={e => setRow(i, 'desc', e.target.value)} /></td>
                  <td className="p-2"><EquipmentF4Cell label={`Equipment No. ${i + 1}`} value={r.equipmentNo} onChange={v => setRow(i, 'equipmentNo', v)} /></td>
                  <td className="p-2"><MaterialTypeSelect label={`Material Condition ${i + 1}`} value={r.materialType} onChange={v => setRow(i, 'materialType', v)} /></td>
                <td className="p-2"><Input maxLength={3} value={r.uom} onChange={e => setRow(i, 'uom', e.target.value)} /></td>
                <td className="p-2">
                  <Input inputMode="numeric" maxLength={6} value={r.qty} onChange={e => setRow(i, 'qty', e.target.value.replace(/\D/g, ''))} />
                  {errors[`qty${i}`] && <p className="mt-1 text-xs text-destructive">{errors[`qty${i}`]}</p>}
                </td>
              </tr>))}</tbody><datalist id="sap-material-list">{getMaterials(f.plant).map(m => <option key={m.code} value={m.code}>{m.desc} ({m.uom})</option>)}</datalist>
          </table>
          <AddMaterialRowButton onClick={() => setRows(rs => [...rs, { code: '', desc: '', uom: '', qty: '', equipmentNo: '', materialType: '' }])} />
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Additional Details</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Remarks"><Input maxLength={40} value={f.remarks} onChange={e => set('remarks', e.target.value)} /></Field>
          <Field label="Purpose of the Gate Pass" required error={errors.purpose}><Input maxLength={40} value={f.purpose} onChange={e => set('purpose', e.target.value)} /></Field>
          <Field label="Sending to Address" required error={errors.address}><Input maxLength={100} value={f.address} onChange={e => set('address', e.target.value)} /></Field>
          <Field label="Expected Date to Return" required error={errors.returnDate}>
            <Input type="date" min={date} value={f.returnDate} onChange={e => set('returnDate', e.target.value)} />
            {f.returnDate && <p className="text-xs text-muted-foreground">{toDDMMYYYY(f.returnDate)}</p>}
          </Field>
          <Field label="Vehicle Number"><Input maxLength={10} value={f.vehicle} onChange={e => set('vehicle', e.target.value.toUpperCase())} /></Field>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Requisition Letter Preview</CardTitle></CardHeader>
        <CardContent>
          <div className="mx-auto max-w-3xl space-y-4 rounded-lg border bg-card p-6 text-sm leading-relaxed">
            <RlLetterHeader plant={f.plant} />
            <div className="flex justify-between"><span>Date: {toDDMMYYYY(date)}</span><span>Plant<span className="print:hidden"> *</span>: {f.plant} {f.plantName}</span></div>
            <p>Department<span className="print:hidden"> *</span>: {f.department}</p>
            <p><strong>To</strong><br />The Store In Charge,<br />Hyderabad MSW Energy Solutions (P) Ltd.,<br />Jawahar Nagar Site.</p>
            <p><strong>Subject: Request for issue Gate Pass.</strong></p>
            <p>Dear Sir / Madam,</p>
            <p>Request you to issue the Gate Pass (RGP) as per the following details.</p>
            <table className="w-full border text-xs">
              <thead><tr className="bg-muted"><th className="border p-1.5">S.No.</th><th className="border p-1.5">Material Code</th><th className="border p-1.5">Description</th><th className="border p-1.5">UOM</th><th className="border p-1.5">Qty</th></tr></thead>
              <tbody>{filled.length ? filled.map(r => (
                <tr key={r.n}><td className="border p-1.5 text-center">{r.n}</td><td className="border p-1.5">{r.code}</td><td className="border p-1.5">{r.desc}</td><td className="border p-1.5">{r.uom}</td><td className="border p-1.5 text-right">{r.qty}</td></tr>
              )) : <tr><td colSpan={5} className="border p-3 text-center text-muted-foreground">No materials entered</td></tr>}</tbody>
            </table>
            <div className="space-y-1">
              <p>Purpose: {f.purpose}</p>
              <p>Sending to: {f.address}</p>
              <p>Expected return: {toDDMMYYYY(f.returnDate)}</p>
              <p>Vehicle No.: {f.vehicle}</p>
              <p>Remarks: {f.remarks}</p>
            </div>
            <div className="grid grid-cols-2 gap-8 pt-10">
              <div><div className="border-t pt-1">Requester Name &amp; Signature</div><p>Date: {toDDMMYYYY(date)}</p></div>
              <div><div className="border-t pt-1">HOD Name &amp; Signature</div><p>Date:</p></div>
            </div>
            <p>Approval Status: Not yet submitted</p>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={returnToPrevious}><X className="mr-2 h-4 w-4" />Cancel</Button>
        <Button onClick={submit} disabled={submitting}>{submitting ? <RingSpinner className="mr-2 h-4 w-4 " /> : <Send className="mr-2 h-4 w-4" />}{submitting ? "Submitting…" : "Submit for HOD Approval"}</Button>
      </div>
    </div>
  );
};

export default RgpCreateScreen;

import { useAppBack } from '@/hooks/useAppBack';
import { formatSapDocumentDate } from '@/lib/gatePassSapDetails';
import { SapDocumentPeople } from '@/components/shared/SapDocumentPeople';
import { hasMaterialData } from '@/components/shared/materialRowPresentation';
import { RingSpinner } from '@/components/shared/RingSpinner';
import RlLetterHeader from "@/components/shared/RlLetterHeader";
import { REQUISITION_LETTER_PRINT_CSS } from '@/components/shared/RequisitionLetterPrintStyles';
import { documentNumberInput } from '@/lib/gatePassNumberInput';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search, Printer } from 'lucide-react';
import { fetchSapConfigs, fetchSapSystems, fetchMiddlewareSettings } from '@/lib/sapConfig';
import { RlRecordList } from '@/components/shared/RlRecordList';
import { fetchRgpRecord, fetchRgpRecords, findRlDisplayConfig, rgpApprovalState, type RgpRecord } from '@/lib/sapRgpChange';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

const NA = '—';
const toDDMMYYYY = formatSapDocumentDate;
const v = (s: string) => s || NA;

const Item = ({ label, value }: { label: string; value: string }) => (
  <div className="space-y-1">
    <p className="text-xs font-medium uppercase text-muted-foreground">{label}</p>
    <p className="min-h-9 rounded-md border bg-muted/30 px-3 py-2 text-sm break-words">{v(value)}</p>
  </div>
);

const RgpDisplayScreen = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/gate-pass/rgp');
  const [params] = useSearchParams();
  const initialRl = (params.get('rl') || '').replace(/\D/g, '').slice(0, 10);
  const [rlNo, setRlNo] = useState(initialRl);
  const [searching, setSearching] = useState(false);
  const [msg, setMsg] = useState('');
  const [rec, setRec] = useState<RgpRecord | null>(null);

  const search = async (value = rlNo) => {
    const no = value.trim();
    if (!no) { setRec(null); setMsg('Enter a Requisition Letter number.'); return; }
    const config = findRlDisplayConfig();
    if (!config) { setRec(null); const m = 'No active "RL Display" API found in SAP API Settings.'; setMsg(m); toast.error(m); return; }
    setSearching(true); setMsg(''); setRec(null);
    try {
      const r = await fetchRgpRecord(config, no);
      if (!r) setMsg(`Requisition not found: ${no}`); else setRec(r);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    } finally { setSearching(false); }
  };
  const [list, setList] = useState<RgpRecord[] | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState('');
  const loadList = async () => {
    setListLoading(true);
    await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]).catch(() => undefined);
    const config = findRlDisplayConfig();
    if (!config) { setListLoading(false); setListError('No active "RL Display" API found in SAP API Settings.'); return; }
    setListLoading(true); setListError('');
    try { setList(await fetchRgpRecords(config, 'RGP')); }
    catch (err) { setListError(err instanceof Error ? err.message : String(err)); }
    finally { setListLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void loadList(); }, []);
  const select = (r: RgpRecord) => { setRec(r); setRlNo(r.rlNo); setMsg(''); window.scrollTo({ top: 0 }); };
  const backToList = () => { setRec(null); setMsg(''); };
  const goBack = () => { if (rec) backToList(); else returnToPrevious(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (initialRl) { setRlNo(initialRl); void search(initialRl); } }, [initialRl]);

  const canPrint = !!rec && !searching && rec.rlNo === rlNo.trim();
  const rows = rec?.rows.filter(hasMaterialData) ?? [];
  const filled = rec?.rows.filter(r => r.code || r.desc || r.qty) ?? [];
  const approval = rgpApprovalState(rec?.status ?? '');
  const reqDate = rec ? v(toDDMMYYYY(rec.reqDate)) : NA;
  const hodName = rec ? v(rec.hodName || rec.hodUser) : NA;
  const hodDate = rec ? v(toDDMMYYYY(rec.hodDate)) : NA;
  const statusLabel = approval === 'approved' ? 'Approved' : approval === 'rejected' ? 'Rejected' : approval === 'pending' ? 'Pending HOD' : v(rec?.status ?? '');

  return (
    <div className="space-y-6">
      <style>{REQUISITION_LETTER_PRINT_CSS}</style>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={goBack} aria-label="Back"><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">REQUISITION LETTER RETURNABLE GATE PASS — DISPLAY</h1>
            <p className="text-sm text-muted-foreground">Find and view a requisition letter</p>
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
          <Button onClick={() => search()} disabled={searching}>{searching ? <RingSpinner className="mr-2 h-4 w-4 " /> : <Search className="mr-2 h-4 w-4" />}{searching ? 'Searching…' : 'Search'}</Button>
          {rec && <Button variant="outline" onClick={backToList}><ArrowLeft className="mr-2 h-4 w-4" />Back to List</Button>}
        </CardContent>
        {msg && <p className="px-6 pb-4 text-sm text-destructive">{msg}</p>}
      </Card>

      {!rec && <RlRecordList pendingLabel="Pending HOD" records={list} loading={listLoading} error={listError} onRefresh={loadList} onSelect={select} />}

      {rec && (<>
        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Basic Details</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Item label="Requisition Letter No." value={rec.rlNo} />
            <Item label="Plant Code" value={rec.plant} />
            <Item label="Plant Name" value={rec.plantName} />
            <Item label="Department" value={rec.department} />
            <Item label="Date" value={toDDMMYYYY(rec.passDate)} />
            <Item label="Status" value={rec.status} />
            <Item label="Maintenance Order" value={rec.order} />
            <Item label="Purchase Order" value={rec.po} />
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Material Details (Name &amp; Quantity)</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead><tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="p-2 w-14">S.No.</th><th className="p-2">Material Code</th><th className="p-2">Material Description</th><th className="p-2 w-36">Equipment No.</th><th className="p-2 w-36">Material Condition</th><th className="p-2 w-28">UOM</th><th className="p-2 w-32 text-right">Quantity</th>
              </tr></thead>
              <tbody>{rows.map((r, i) => (
                <tr key={i} className="border-b last:border-0">
                  <td className="p-2 text-muted-foreground">{i + 1}</td>
                  <td className="p-2">{r?.code || ''}</td>
                  <td className="p-2">{r?.desc || ''}</td>
                  <td className="p-2">{r?.equipmentNo || ''}</td>
                  <td className="p-2">{r?.materialType || ''}</td>
                  <td className="p-2">{r?.uom || ''}</td>
                  <td className="p-2 text-right">{r?.qty || ''}</td>
                </tr>))}</tbody>
            </table>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Additional Details</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Item label="Remarks" value={rec.remarks} />
            <Item label="Purpose of the Gate Pass" value={rec.purpose} />
            <Item label="Sending to Address" value={rec.address} />
            <Item label="Expected Date to Return" value={toDDMMYYYY(rec.returnDate)} />
            <Item label="Vehicle Number" value={rec.vehicle} />
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Requester and HOD Details</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Item label="Requester Name & Signature" value={rec.reqName} />
            <Item label="Requester Date" value={reqDate === NA ? '' : reqDate} />
            <Item label="HOD Name & Signature" value={hodName === NA ? '' : hodName} />
            <Item label="HOD Date" value={hodDate === NA ? '' : hodDate} />
            <div className="sm:col-span-2"><SapDocumentPeople details={rec} extrasOnly showStages /></div>
            <div className="sm:col-span-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">Approval Status:</span>
              <Badge variant={approval === 'rejected' ? 'destructive' : approval === 'approved' ? 'default' : 'secondary'}>{statusLabel}</Badge>
            </div>
            {rec.hodRemarks && <p className="sm:col-span-2 text-sm text-destructive">HOD Remarks: {rec.hodRemarks}</p>}
          </CardContent>
        </Card>


        <Card id="rgp-letter" className="glass-card">
          <CardHeader className="print:hidden"><CardTitle className="text-base">Requisition Letter</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed print:pt-6">
            <RlLetterHeader plant={rec.plant} />
            <div className="flex items-center justify-between gap-4"><span>RL No.: {v(rec.rlNo)}</span><span className="text-center font-bold uppercase">REQUISITION LETTER RETURNABLE GATE PASS</span><span>Date: {v(toDDMMYYYY(rec.passDate))}</span></div>
            <div><p>To,</p><p>The Store In Charge,</p><p>Hyderabad MSW Energy Solutions (P) Ltd.,</p><p>Jawahar Nagar Site.</p></div>
            <p><span className="font-semibold">Subject:</span> Request for issue Gate Pass.</p>
            <p>Request you to issue the Gate Pass (RGP) as per the following details.</p>
            <div className="grid gap-1 sm:grid-cols-2">
              <p>Plant<span className="print:hidden"> *</span>: {v([rec.plant, rec.plantName].filter(Boolean).join(' - '))}</p>
              <p>Department<span className="print:hidden"> *</span>: {v(rec.department)}</p>
              <p>Maintenance Order: {v(rec.order)}</p>
              <p>Purchase Order: {v(rec.po)}</p>
              <p>Purpose: {v(rec.purpose)}</p>
              <p>Sending to: {v(rec.address)}</p>
              <p>Vehicle Number: {v(rec.vehicle)}</p>
            </div>
            <p>To carry following materials&nbsp; EXPECTED DATE OF RETURN : {v(toDDMMYYYY(rec.returnDate))}</p>
            <table className="w-full border text-sm">
              <thead><tr className="border-b text-left"><th className="border p-1.5 w-12">S.No.</th><th className="border p-1.5">Material Code</th><th className="border p-1.5">Material Description</th><th className="border p-1.5">Material Condition</th><th className="border p-1.5">UOM</th><th className="border p-1.5 text-right">Quantity</th></tr></thead>
              <tbody>{filled.length ? filled.map((r, i) => (
                <tr key={i}><td className="border p-1.5">{i + 1}</td><td className="border p-1.5">{r.code}</td><td className="border p-1.5">{r.desc}</td><td className="border p-1.5">{r.materialType || ''}</td><td className="border p-1.5">{r.uom}</td><td className="border p-1.5 text-right">{r.qty}</td></tr>
              )) : <tr><td colSpan={6} className="border p-1.5 text-center text-muted-foreground">No materials</td></tr>}</tbody>
            </table>
            {rec.remarks && <p>Remarks: {rec.remarks}</p>}
            <div className="grid grid-cols-2 gap-8 pt-10">
              <div><div className="border-t pt-1">Requester Name &amp; Signature</div><p>{v(rec.reqName)}</p><p>Date: {reqDate}</p></div>
              <div><div className="border-t pt-1">HOD Name &amp; Signature</div><p>{hodName}</p><p>Date: {hodDate}</p></div>
            </div>
            <SapDocumentPeople details={rec} extrasOnly showStages />
            <p>Approval Status: {statusLabel}</p>
            {rec.hodRemarks && <p>HOD Remarks: {rec.hodRemarks}</p>}
          </CardContent>
        </Card>

      </>)}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end print:hidden">
        {rec && <Button variant="outline" onClick={goBack}><ArrowLeft className="mr-2 h-4 w-4" />Back</Button>}
        <Button variant="teal" className="disabled:bg-none disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none disabled:opacity-100" disabled={!canPrint} onClick={() => { if (canPrint) window.print(); }}><Printer className="mr-2 h-4 w-4" />Print</Button>
      </div>
    </div>
  );
};

export default RgpDisplayScreen;

import { useAppBack } from '@/hooks/useAppBack';
import { formatSapDocumentDate } from '@/lib/gatePassSapDetails';
import { SapDocumentPeople } from '@/components/shared/SapDocumentPeople';
import { hasMaterialData } from '@/components/shared/materialRowPresentation';
import { RingSpinner } from '@/components/shared/RingSpinner';
import { useEffect, useRef, useState } from 'react';
import { documentNumberInput } from '@/lib/gatePassNumberInput';
import { ArrowLeft, Search, CheckCircle2, XCircle, Undo2 } from 'lucide-react';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RlRecordList } from '@/components/shared/RlRecordList';
import { fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems } from '@/lib/sapConfig';
import { fetchRgpRecord, fetchRgpRecords, findRlDisplayConfig, rgpApprovalState, type RgpRecord } from '@/lib/sapRgpChange';
import { getPlantName } from '@/lib/sapPlantMaster';
import { findRlHodActionConfig, submitRlHodAction, type HodAction } from '@/lib/sapRlHodAction';

const toDMY = formatSapDocumentDate;
const Item = ({ label, value }: { label: string; value: string }) => (
  <div className="space-y-1">
    <p className="text-xs font-medium uppercase text-muted-foreground">{label}</p>
    <p className="min-h-9 rounded-md border bg-muted/30 px-3 py-2 text-sm break-words">{value || '—'}</p>
  </div>
);
const STATE_LABEL = { approved: 'Approved', rejected: 'Rejected', pending: 'Pending', unknown: '' } as const;

const RlHodActionsScreen = ({ type }: { type: 'rgp' | 'nrgp' }) => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack(`/gate-pass/${type}`);
  const gp = type === 'rgp' ? 'RGP' : 'NRGP';
  const title = type === 'rgp' ? 'REQUISITION LETTER RETURNABLE GATE PASS' : 'REQUISITION LETTER NON-RETURNABLE GATE PASS';
  const [rlNo, setRlNo] = useState('');
  const [rec, setRec] = useState<RgpRecord | null>(null);
  const [msg, setMsg] = useState('');
  const [searching, setSearching] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState<HodAction | null>(null);
  const busyRef = useRef(false);
  const [list, setList] = useState<RgpRecord[] | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState('');

  const load = async (no: string) => {
    await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]).catch(() => undefined);
    const config = findRlDisplayConfig();
    if (!config) throw new Error('No active "RL Display" API found in SAP API Settings.');
    return fetchRgpRecord(config, no, gp);
  };

  const loadList = async () => {
    setListLoading(true); setListError('');
    await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]).catch(() => undefined);
    const config = findRlDisplayConfig();
    if (!config) { setListLoading(false); setListError('No active "RL Display" API found in SAP API Settings.'); return; }
    try { setList(await fetchRgpRecords(config, gp)); }
    catch (e) { setListError(e instanceof Error ? e.message : String(e)); }
    finally { setListLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void loadList(); }, []);

  const view = async (r: RgpRecord) => {
    setRec(r); setRlNo(r.rlNo); setMsg(''); setRemarks(''); window.scrollTo({ top: 0 });
    const fresh = await load(r.rlNo).catch(() => null);
    if (fresh) setRec(cur => (cur && cur.rlNo === r.rlNo ? fresh : cur));
  };
  const backToList = () => { setRec(null); setMsg(''); setRemarks(''); };
  const goBack = () => {
    if (busyRef.current || searching) return;
    if (rec) backToList(); else returnToPrevious();
  };

  const search = async () => {
    const no = rlNo.trim();
    if (!no) { setRec(null); setMsg('Enter a Requisition Letter number.'); return; }
    setSearching(true); setMsg(''); setRec(null); setRemarks('');
    try {
      const r = await load(no);
      if (!r) setMsg(`Requisition not found: ${no}`); else setRec(r);
    } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); }
    finally { setSearching(false); }
  };

  const act = async (action: HodAction) => {
    if (!rec || busyRef.current) return;
    if (action === 'Reject' && !remarks.trim()) { await Swal.fire({ icon: 'warning', text: 'Please enter remarks to reject.' }); return; }
    const config = findRlHodActionConfig(action);
    if (!config) { await Swal.fire({ icon: 'error', text: `No active "RL ${action}" API found in SAP API Settings.` }); return; }
    const ok = await Swal.fire({ icon: 'question', text: `${action} Requisition Letter ${rec.rlNo}?`, showCancelButton: true, confirmButtonText: action });
    if (!ok.isConfirmed) return;
    busyRef.current = true; setBusy(action);
    try {
      const r = await submitRlHodAction(config, action, rec.rlNo, remarks, gp);
      await Swal.fire({ icon: r.success ? 'success' : 'error', text: r.message });
      if (r.success) {
        setRemarks('');
        const fresh = await load(rec.rlNo).catch(() => null);
        if (fresh) setRec(fresh);
        void loadList();
      }
    } catch (e) {
      await Swal.fire({ icon: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally { busyRef.current = false; setBusy(null); }
  };

  const state = rec ? rgpApprovalState(rec.status) : 'unknown';
  const rows = rec?.rows.filter(hasMaterialData) ?? [];
  const icon = (a: HodAction, I: typeof CheckCircle2) => busy === a ? <RingSpinner className="mr-1 h-4 w-4 " /> : <I className="mr-1 h-4 w-4" />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={goBack}><ArrowLeft className="mr-1 h-4 w-4" />Back</Button>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{title} — HOD ACTIONS</h1>
      </div>

      <Card className="glass-card"><CardContent className="p-4">
        <form className="flex flex-wrap items-end gap-3" onSubmit={e => { e.preventDefault(); void search(); }}>
          <div className="space-y-1">
            <Label htmlFor="hod-rl">Requisition Letter No.</Label>
            <Input id="hod-rl" className="w-56" value={rlNo} inputMode="numeric" maxLength={10}
              onChange={e => setRlNo(documentNumberInput(e.target.value))} placeholder="e.g. 1000000005" />
          </div>
          <Button type="submit" disabled={searching}>{searching ? <RingSpinner className="mr-1 h-4 w-4 " /> : <Search className="mr-1 h-4 w-4" />}Search</Button>
          {rec && <Button type="button" variant="outline" onClick={backToList}><ArrowLeft className="mr-1 h-4 w-4" />Back to List</Button>}
        </form>
        {msg && <p className="mt-3 text-sm text-destructive">{msg}</p>}
      </CardContent></Card>

      {!rec && <RlRecordList records={list} loading={listLoading} error={listError} onRefresh={loadList} onSelect={r => void view(r)} />}

      {rec && <>
        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Basic Details</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Item label="Requisition Letter No." value={rec.rlNo} />
            <Item label="Plant Code" value={rec.plant} />
            <Item label="Plant Name" value={rec.plantName || getPlantName(rec.plant)} />
            <Item label="Department" value={rec.department} />
            <Item label="Date" value={toDMY(rec.passDate)} />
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
            {gp === 'RGP' && <Item label="Expected Date to Return" value={toDMY(rec.returnDate)} />}
            <Item label="Vehicle Number" value={rec.vehicle} />
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Requester and HOD Details</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Item label="Requester Name & Signature" value={rec.reqName} />
            <Item label="Requester Date" value={toDMY(rec.reqDate)} />
            <Item label="HOD Name & Signature" value={rec.hodName || rec.hodUser} />
            <Item label="HOD Date" value={toDMY(rec.hodDate)} />
            <div className="sm:col-span-2"><SapDocumentPeople details={rec} extrasOnly showStages /></div>
            <div className="sm:col-span-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">Approval Status:</span>
              <Badge variant={state === 'rejected' ? 'destructive' : state === 'approved' ? 'default' : 'secondary'}>{state === 'pending' ? 'Pending' : STATE_LABEL[state] || rec.status || '—'}</Badge>
            </div>
            {rec.hodRemarks && <p className="sm:col-span-2 text-sm text-destructive">HOD Remarks: {rec.hodRemarks}</p>}
          </CardContent>
        </Card>


        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">HOD Decision</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="hod-remarks">Remarks <span className="text-muted-foreground">(required for Reject)</span></Label>
              <Textarea id="hod-remarks" value={remarks} maxLength={255} onChange={e => setRemarks(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="success" disabled={!!busy || state === 'approved' || state === 'rejected'} onClick={() => act('Approve')}>{icon('Approve', CheckCircle2)}Approve</Button>
              <Button variant="destructive" disabled={!!busy || state === 'approved' || state === 'rejected'} onClick={() => act('Reject')}>{icon('Reject', XCircle)}Reject</Button>
              <Button variant="warning" disabled={!!busy || (state !== 'approved' && state !== 'rejected')} onClick={() => act('Revoke')}>{icon('Revoke', Undo2)}Revoke</Button>
            </div>
          </CardContent>
        </Card>
      </>}
    </div>
  );
};
export default RlHodActionsScreen;

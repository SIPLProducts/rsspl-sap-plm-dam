import { useRef, useState } from 'react';
import { ArrowLeft, Search, Loader2, CheckCircle2, XCircle, Undo2 } from 'lucide-react';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems } from '@/lib/sapConfig';
import { fetchRgpRecord, findRlDisplayConfig, rgpApprovalState, type RgpRecord } from '@/lib/sapRgpChange';
import { getPlantName } from '@/lib/sapPlantMaster';
import { findRlHodActionConfig, submitRlHodAction, type HodAction } from '@/lib/sapRlHodAction';

const toDMY = (iso: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; };
const Item = ({ label, value }: { label: string; value: string }) => (
  <div className="space-y-1">
    <p className="text-xs font-medium uppercase text-muted-foreground">{label}</p>
    <p className="min-h-9 rounded-md border bg-muted/30 px-3 py-2 text-sm break-words">{value || '—'}</p>
  </div>
);
const STATE_LABEL = { approved: 'Approved', rejected: 'Rejected', pending: 'Pending', unknown: '' } as const;

const RlHodActionsScreen = ({ type }: { type: 'rgp' | 'nrgp' }) => {
  const navigate = useNavigate();
  const gp = type === 'rgp' ? 'RGP' : 'NRGP';
  const title = type === 'rgp' ? 'REQUISITION LETTER RETURNABLE GATE PASS' : 'REQUISITION LETTER NON-RETURNABLE GATE PASS';
  const [rlNo, setRlNo] = useState('');
  const [rec, setRec] = useState<RgpRecord | null>(null);
  const [msg, setMsg] = useState('');
  const [searching, setSearching] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState<HodAction | null>(null);
  const busyRef = useRef(false);

  const load = async (no: string) => {
    await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]).catch(() => undefined);
    const config = findRlDisplayConfig();
    if (!config) throw new Error('No active "RL Display" API found in SAP API Settings.');
    return fetchRgpRecord(config, no, gp);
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
      }
    } catch (e) {
      await Swal.fire({ icon: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally { busyRef.current = false; setBusy(null); }
  };

  const state = rec ? rgpApprovalState(rec.status) : 'unknown';
  const icon = (a: HodAction, I: typeof CheckCircle2) => busy === a ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <I className="mr-1 h-4 w-4" />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => navigate(`/gate-pass/${type}`)}><ArrowLeft className="mr-1 h-4 w-4" />Back</Button>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{title} — HOD ACTIONS</h1>
      </div>

      <Card className="glass-card"><CardContent className="p-4">
        <form className="flex flex-wrap items-end gap-3" onSubmit={e => { e.preventDefault(); void search(); }}>
          <div className="space-y-1">
            <Label htmlFor="hod-rl">Requisition Letter No.</Label>
            <Input id="hod-rl" className="w-56" value={rlNo} inputMode="numeric" maxLength={10}
              onChange={e => setRlNo(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="e.g. 1000000005" />
          </div>
          <Button type="submit" disabled={searching}>{searching ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Search className="mr-1 h-4 w-4" />}Search</Button>
        </form>
        {msg && <p className="mt-3 text-sm text-destructive">{msg}</p>}
      </CardContent></Card>

      {rec && <>
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Requisition {rec.rlNo}</CardTitle>
            <Badge variant={state === 'rejected' ? 'destructive' : state === 'approved' ? 'default' : 'secondary'}>{STATE_LABEL[state] || rec.status || 'Unknown'}</Badge>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Item label="Pass Type" value={rec.gpType || gp} />
            <Item label="Plant" value={[rec.plant, rec.plantName || getPlantName(rec.plant)].filter(Boolean).join(' - ')} />
            <Item label="Department" value={rec.department} />
            <Item label="Pass Date" value={toDMY(rec.passDate)} />
            <Item label="Maintenance Order" value={rec.order} />
            <Item label="Purchase Order" value={rec.po} />
            <Item label="Vehicle No." value={rec.vehicle} />
            {gp === 'RGP' && <Item label="Expected Return Date" value={toDMY(rec.returnDate)} />}
            <Item label="Requested By" value={rec.reqName} />
            <Item label="Purpose" value={rec.purpose} />
            <Item label="Send To Address" value={rec.address} />
            <Item label="Remarks" value={rec.remarks} />
            {(rec.hodName || rec.hodUser || rec.hodDate || rec.hodRemarks) && <>
              <Item label="HOD" value={rec.hodName || rec.hodUser} />
              <Item label="HOD Date" value={toDMY(rec.hodDate)} />
              <Item label="HOD Remarks" value={rec.hodRemarks} />
            </>}
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Materials</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-muted-foreground">
                <th className="p-2">Item</th><th className="p-2">Material Code</th><th className="p-2">Description</th><th className="p-2 text-right">Qty</th><th className="p-2">UOM</th>
              </tr></thead>
              <tbody>
                {rec.rows.length === 0 && <tr><td colSpan={5} className="p-3 text-center text-muted-foreground">No materials</td></tr>}
                {rec.rows.map((r, i) => <tr key={i} className="border-b last:border-0">
                  <td className="p-2">{r.itemNo || i + 1}</td><td className="p-2">{r.code || '—'}</td><td className="p-2">{r.desc || '—'}</td><td className="p-2 text-right">{r.qty}</td><td className="p-2">{r.uom}</td>
                </tr>)}
              </tbody>
            </table>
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
              <Button variant="success" disabled={!!busy} onClick={() => act('Approve')}>{icon('Approve', CheckCircle2)}Approve</Button>
              <Button variant="destructive" disabled={!!busy} onClick={() => act('Reject')}>{icon('Reject', XCircle)}Reject</Button>
              <Button variant="warning" disabled={!!busy} onClick={() => act('Revoke')}>{icon('Revoke', Undo2)}Revoke</Button>
            </div>
          </CardContent>
        </Card>
      </>}
    </div>
  );
};
export default RlHodActionsScreen;

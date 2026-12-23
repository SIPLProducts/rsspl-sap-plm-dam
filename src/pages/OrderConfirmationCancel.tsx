import { useAppBack } from '@/hooks/useAppBack';
import { Fragment, useRef, useState } from 'react';
import { Search, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { callSapViaProxy, loadSapConfigs, fetchSapConfigs, type SapApiConfig } from '@/lib/sapConfig';
import { callOrderConfirmationMassFetch, pickMassFetchConfig, callOrderConfirmationCancelDisplay, pickCancelDisplayConfig, pickCancelConfirmationConfig, buildCancelConfirmationPayload, parseCancelConfirmationResult } from '@/lib/sapOrderConfirmation';
import { parseSapBody } from '@/lib/sapNotificationChange';
import { buildConfirmationOverview, buildFetchDisplayOverview, recordTypeText, type ConfirmationOverview } from '@/lib/orderConfirmationDisplay';
import { buildMassCancelPayload, parseMassCancelResponse, pickMassCancelConfig } from '@/lib/orderConfirmationMassCancel';
import { confirmDialog } from '@/components/shared/ConfirmDialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';

const COLS = ['Opr. No.', 'Conf. No.', 'Final Conf.', 'Reversed', 'Pstg Dt.', 'Work Ctr', 'Act. Work', 'Unit', 'Description', 'Record Type', 'Record Type Description'];

const sapMessage = (body: unknown): string => {
  const p = parseSapBody(body); const r = Array.isArray(p) ? p[0] : p;
  if (!r || typeof r !== 'object') return '';
  const e = Object.entries(r as Record<string, unknown>).find(([k]) => /^(message|msgtxt|msg)$/i.test(k));
  return e ? String(e[1] ?? '').trim() : '';
};

const OrderConfirmationCancel = () => {
  const returnToPrevious = useAppBack('/work-orders');
  const [order, setOrder] = useState('');
  const [data, setData] = useState<ConfirmationOverview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [reasonOpen, setReasonOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [result, setResult] = useState<ReturnType<typeof parseCancelConfirmationResult> | null>(null);
  const [resultOpen, setResultOpen] = useState(false);
  const seq = useRef(0);
  const busy = useRef(false);

  const load = async (no = order.trim()) => {
    if (!no || loading) return;
    const configs = await freshConfigs();
    const cancelCfg = pickCancelDisplayConfig(configs);
    const cfg = cancelCfg || pickMassFetchConfig(configs);
    if (!cfg) { setError('The Cancel Display Order Confirmation API is not set up in API Settings.'); return; }
    const id = ++seq.current;
    setLoading(true); setError(''); setData(null); setSelected(new Set());
    try {
      const res = cancelCfg ? await callOrderConfirmationCancelDisplay(cfg, no) : await callOrderConfirmationMassFetch(cfg, no);
      if (id !== seq.current) return;
      if (res.status < 200 || res.status >= 300 || res.isHtml) { setError(`SAP returned HTTP ${res.status}.`); return; }
      const o = cancelCfg ? buildFetchDisplayOverview(res.body) : buildConfirmationOverview(res.body);
      if (!o) setError(sapMessage(res.body) || `No confirmations found for order ${no}.`); else setData(o);
    } catch (e) { if (id === seq.current) setError(e instanceof Error ? e.message : String(e)); }
    finally { if (id === seq.current) setLoading(false); }
  };

  const freshConfigs = async () => { try { const c = await fetchSapConfigs(); return c.length ? c : loadSapConfigs(); } catch { return loadSapConfigs(); } };
  const keyOf = (op: string, rueck?: string, rmzhl?: string) => JSON.stringify([op, rueck || '', rmzhl || '']);
  const toggle = (k: string) => setSelected(p => { const n = new Set(p); n.has(k) ? n.delete(k) : n.add(k); return n; });

  const cancel = async (withReason = false) => {
    if (busy.current || !data || !selected.size) return;
    // Saved settings first: a stale browser copy can miss the CANCEL_CONFIRMATION API and fall back to the old MASS_CANCEL request.
    const configs = await freshConfigs();
    const writeCfg = pickCancelConfirmationConfig(configs);
    const cfg = writeCfg || pickMassCancelConfig(configs);
    if (!cfg) { toast.error('The Cancel Confirmation API is not set up in API Settings.'); return; }
    if (writeCfg && !withReason) { setReason(''); setReasonOpen(true); return; }
    if (withReason && (!writeCfg || !reason.trim())) return;
    const no = data.order || order.trim();
    busy.current = true; setCancelling(true);
    try {
      if (!writeCfg) {
        const ok = await confirmDialog({ title: 'Cancel confirmations', description: `Cancel ${selected.size} confirmation(s) for order ${no}?`, confirmText: 'Cancel confirmations', cancelText: 'Keep', destructive: true });
        if (!ok) return;
      }
      const lines = data.operations.flatMap(g => g.lines.filter(l => selected.has(keyOf(g.op, l.rueck, l.rmzhl)))
        .map(l => ({ operation: g.op.split(' / ')[0], counter: l.rmzhl || '', RUECK: l.rueck || '', RMZHL: l.rmzhl || '' })));
      if (lines.length !== selected.size) throw new Error('The selected confirmations changed. Search again before cancelling.');
      if (writeCfg) {
        setReasonOpen(false);
        const res = await callSapViaProxy({ ...writeCfg, method: 'PUT' } as SapApiConfig, buildCancelConfirmationPayload(writeCfg, no, reason, lines));
        const parsed = parseCancelConfirmationResult(res.body);
        const matching = (!parsed.order || parsed.order === no) && parsed.rows.every(r => lines.some(l => l.RUECK === r.confirmation && l.counter === r.counter));
        const transportOk = res.status >= 200 && res.status < 300 && !/^\s*</.test(String(res.body));
        const complete = matching && parsed.rows.length === lines.length
          && new Set(parsed.rows.map(r => JSON.stringify([r.confirmation, r.counter]))).size === lines.length;
        const checked = { ...parsed, ok: transportOk && complete && parsed.ok, hasSuccess: transportOk && matching && parsed.hasSuccess };
        setResult(checked); setResultOpen(true);
        if (!checked.ok) toast.error(parsed.message || parsed.rows.filter(r => !['SUCCESS', 'TRUE'].includes(r.status.toUpperCase())).map(r => r.message).filter(Boolean).join('\n') || 'SAP did not confirm cancellation of every selected record.');
        if (checked.hasSuccess) await load(no);
        return;
      }
      const res = await callSapViaProxy({ ...cfg, method: 'POST' } as SapApiConfig, buildMassCancelPayload(cfg.bodyTemplate, no, lines));
      const parsed = parseMassCancelResponse(res.body);
      if (res.status >= 200 && res.status < 300 && parsed.ok) { toast.success(parsed.messages.join('\n') || 'Confirmation cancelled'); void load(no); }
      else toast.error(parsed.messages.join('\n') || `SAP Error (${res.status})`);
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Failed to cancel confirmation'); }
    finally { busy.current = false; setCancelling(false); }
  };

  const cell = 'whitespace-nowrap border-r border-border/60 px-2 py-1.5';
  const tick = (on?: boolean) => <input type="checkbox" checked={!!on} readOnly disabled aria-label="flag" className="h-3.5 w-3.5 accent-primary" />;
  const blanks = (n: number) => Array.from({ length: n }, (_, i) => <td key={i} className={cell} />);
  return (
    <div className="space-y-4">
      <div className="glass-card overflow-hidden rounded-lg border">
        <h1 className="border-b bg-muted/40 px-4 py-3 text-lg font-bold italic tracking-tight sm:text-xl">Cancel PM Order Confirmation: Operation Overview</h1>
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <Button variant="outline" onClick={returnToPrevious} disabled={cancelling || loading}>Close</Button>
          <Label htmlFor="oc-cancel-order" className="w-16">Order</Label>
          <div className="flex">
            <Input id="oc-cancel-order" className="w-44 rounded-r-none font-mono" disabled={cancelling} maxLength={12} value={order} onChange={e => setOrder(e.target.value.replace(/\D/g, ''))} onKeyDown={e => e.key === 'Enter' && load()} />
            <Button size="icon" variant="outline" className="rounded-l-none border-l-0" aria-label="Continue" onClick={() => load()} disabled={loading || cancelling || !order.trim()}><Search className="h-4 w-4" /></Button>
          </div>
          {loading && <span className="text-sm text-muted-foreground">Loading…</span>}
          {data?.orderText && <span className="text-sm">{data.orderText}</span>}
          <Button className="ml-auto" variant="destructive" onClick={() => void cancel()} disabled={!selected.size || cancelling || loading}><XCircle className="mr-1 h-4 w-4" />{cancelling ? 'Cancelling…' : `Cancel Selected${selected.size ? ` (${selected.size})` : ''}`}</Button>
        </div>
      </div>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {data && (
        <Card className="glass-card">
          <CardHeader className="border-b bg-muted/40 py-2"><CardTitle className="text-sm font-medium">Confirmations for Operations and Suboperations</CardTitle></CardHeader>
          <CardContent className="p-2">
            <div className="max-h-[65vh] overflow-auto rounded border">
              <table className="w-full text-xs">
                <thead className="sticky top-0 z-10 bg-muted"><tr><th className="w-8 border-r border-border/60" />{COLS.map(c => <th key={c} className={`${cell} text-left font-semibold`}>{c}</th>)}</tr></thead>
                <tbody>
                  {data.operations.map(g => (
                    <Fragment key={g.op}>
                      <tr className="border-t bg-primary/5">
                        <td className="border-r border-border/60 bg-muted" /><td className={`${cell} text-primary`}>{g.op}</td>{blanks(7)}
                        <td className={`${cell} text-primary`}>{g.description}</td><td className={cell} /><td className={cell} />
                      </tr>
                      {g.lines.map((l, i) => {
                        const k = keyOf(g.op, l.rueck, l.rmzhl); const can = !!l.rueck; const on = can && selected.has(k);
                        return (
                          <tr key={i} className={`border-t ${on ? 'bg-accent/40' : 'bg-background'}`}>
                            <td className="border-r border-border/60 bg-muted px-2 text-center"><Checkbox aria-label={`Select confirmation ${g.op} line ${l.counter}`} checked={on} disabled={!can || cancelling} onCheckedChange={() => toggle(k)} /></td>
                            {blanks(1)}<td className={cell}>{l.counter}</td><td className={cell}>{tick(l.finalConf)}</td><td className={cell}>{tick(l.clearRes)}</td>
                            <td className={cell}>{l.postingDate}</td><td className={cell}>{l.workCenter}</td><td className={`${cell} text-right`}>{l.actualWork}</td>
                            <td className={cell}>{l.unit}</td><td className={cell}>{l.description}</td><td className={cell}>{l.type}</td><td className={cell}>{recordTypeText(l.type, l.typeText)}</td>
                          </tr>
                        );
                      })}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
      <Dialog open={reasonOpen} onOpenChange={setReasonOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Cancel confirmations</DialogTitle><DialogDescription>Cancel {selected.size} confirmation(s) for order {data?.order}?</DialogDescription></DialogHeader>
          <Label htmlFor="oc-cancel-reason">Reason</Label>
          <Input id="oc-cancel-reason" value={reason} onChange={e => setReason(e.target.value)} autoFocus />
          <DialogFooter><Button variant="outline" onClick={() => setReasonOpen(false)}>Keep</Button><Button variant="destructive" disabled={!reason.trim() || cancelling} onClick={() => void cancel(true)}>Cancel confirmations</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={resultOpen} onOpenChange={setResultOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Cancellation results</DialogTitle><DialogDescription>{result?.order} {result?.orderDescription}</DialogDescription></DialogHeader>
          {result && <>
            {!result.ok && <Alert variant="destructive"><AlertDescription>{result.message || 'SAP did not confirm cancellation of every selected record.'}</AlertDescription></Alert>}
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr>{['Confirmation', 'Counter', 'Cancellation Number', 'Cancellation Count', 'Status', 'Message'].map(h => <th key={h} className="p-2 text-left whitespace-nowrap">{h}</th>)}</tr></thead>
              <tbody>{result.rows.map((r, i) => <tr key={i} className="border-t">{[r.confirmation, r.counter, r.cancellationNo, r.cancellationCount, r.status, r.message].map((v, j) => <td key={j} className="p-2">{v}</td>)}</tr>)}</tbody></table></div>
          </>}
          <DialogFooter><Button onClick={() => setResultOpen(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OrderConfirmationCancel;

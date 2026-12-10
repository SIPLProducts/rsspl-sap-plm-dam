import { Fragment, useRef, useState } from 'react';
import { Search, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { callSapViaProxy, loadSapConfigs, type SapApiConfig } from '@/lib/sapConfig';
import { callOrderConfirmationMassFetch, pickMassFetchConfig, callOrderConfirmationCancelDisplay, pickCancelDisplayConfig } from '@/lib/sapOrderConfirmation';
import { parseSapBody } from '@/lib/sapNotificationChange';
import { buildConfirmationOverview, buildFetchDisplayOverview, type ConfirmationOverview } from '@/lib/orderConfirmationDisplay';
import { buildMassCancelPayload, parseMassCancelResponse, pickMassCancelConfig } from '@/lib/orderConfirmationMassCancel';
import { confirmDialog } from '@/components/shared/ConfirmDialog';

const COLS = ['Co', 'Op.', 'SubO', 'Ca.', 'Spl', 'Confirmation', 'F', 'C', 'Pstg Dt.', 'Work Ctr', 'Act. Work', 'Unit', 'Activity', 'Description', 'Re.'];

const sapMessage = (body: unknown): string => {
  const p = parseSapBody(body); const r = Array.isArray(p) ? p[0] : p;
  if (!r || typeof r !== 'object') return '';
  const e = Object.entries(r as Record<string, unknown>).find(([k]) => /^(message|msgtxt|msg)$/i.test(k));
  return e ? String(e[1] ?? '').trim() : '';
};

const OrderConfirmationCancel = () => {
  const [order, setOrder] = useState('');
  const [data, setData] = useState<ConfirmationOverview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const seq = useRef(0);
  const busy = useRef(false);

  const load = async (no = order.trim()) => {
    if (!no || loading) return;
    const configs = loadSapConfigs();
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

  const keyOf = (rueck?: string, rmzhl?: string) => `${rueck}|${rmzhl}`;
  const toggle = (k: string) => setSelected(p => { const n = new Set(p); n.has(k) ? n.delete(k) : n.add(k); return n; });

  const cancel = async () => {
    if (busy.current || !data || !selected.size) return;
    const cfg = pickMassCancelConfig(loadSapConfigs());
    if (!cfg) { toast.error('The Cancel Confirmations API (ACTION "MASS_CANCEL") is not set up in API Settings.'); return; }
    const no = data.order || order.trim();
    const ok = await confirmDialog({ title: 'Cancel confirmations', description: `Cancel ${selected.size} confirmation(s) for order ${no}?`, confirmText: 'Cancel confirmations', cancelText: 'Keep', destructive: true });
    if (!ok) return;
    busy.current = true; setCancelling(true);
    try {
      const lines = [...selected].map(k => { const [RUECK, RMZHL] = k.split('|'); return { RUECK, RMZHL }; });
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
          <Label htmlFor="oc-cancel-order" className="w-16">Order</Label>
          <div className="flex">
            <Input id="oc-cancel-order" className="w-44 rounded-r-none font-mono" maxLength={12} value={order} onChange={e => setOrder(e.target.value.replace(/\D/g, ''))} onKeyDown={e => e.key === 'Enter' && load()} />
            <Button size="icon" variant="outline" className="rounded-l-none border-l-0" aria-label="Continue" onClick={() => load()} disabled={loading || !order.trim()}><Search className="h-4 w-4" /></Button>
          </div>
          {loading && <span className="text-sm text-muted-foreground">Loading…</span>}
          {data?.orderText && <span className="text-sm">{data.orderText}</span>}
          <Button className="ml-auto" variant="destructive" onClick={cancel} disabled={!selected.size || cancelling}><XCircle className="mr-1 h-4 w-4" />{cancelling ? 'Cancelling…' : `Cancel Selected${selected.size ? ` (${selected.size})` : ''}`}</Button>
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
                        <td className="border-r border-border/60 bg-muted" /><td className={cell} /><td className={`${cell} text-primary`}>{g.op}</td>{blanks(11)}
                        <td className={`${cell} text-primary`}>{g.description}</td><td className={cell} />
                      </tr>
                      {g.lines.map((l, i) => {
                        const k = keyOf(l.rueck, l.rmzhl); const can = !!l.rueck; const on = can && selected.has(k);
                        return (
                          <tr key={i} className={`border-t ${on ? 'bg-accent/40' : 'bg-background'}`}>
                            <td className="border-r border-border/60 bg-muted px-2 text-center"><Checkbox aria-label={`Select confirmation ${g.op} line ${l.counter}`} checked={on} disabled={!can} onCheckedChange={() => toggle(k)} /></td>
                            {blanks(5)}<td className={cell}>{l.counter}</td><td className={cell}>{tick(l.finalConf)}</td><td className={cell}>{tick(l.clearRes)}</td>
                            <td className={cell}>{l.postingDate}</td><td className={cell}>{l.workCenter}</td><td className={`${cell} text-right`}>{l.actualWork}</td>
                            <td className={cell}>{l.unit}</td><td className={cell}>{l.activityType}</td><td className={cell} /><td className={cell}>{l.type}</td>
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
    </div>
  );
};

export default OrderConfirmationCancel;

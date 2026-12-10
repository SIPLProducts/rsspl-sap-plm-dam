import { Fragment, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { loadSapConfigs } from '@/lib/sapConfig';
import { callOrderConfirmationMassFetch, pickMassFetchConfig } from '@/lib/sapOrderConfirmation';
import { buildConfirmationOverview, type ConfirmationOverview } from '@/lib/orderConfirmationDisplay';


const OrderConfirmationDisplay = () => {
  const [order, setOrder] = useState('');
  const [data, setData] = useState<ConfirmationOverview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);

  const load = async () => {
    const no = order.trim();
    if (!no || loading) return;
    const cfg = pickMassFetchConfig(loadSapConfigs());
    if (!cfg) { setError('The Order Confirmation Mass Fetch API is not set up in API Settings.'); return; }
    const id = ++seq.current;
    setLoading(true); setError(''); setData(null);
    try {
      const res = await callOrderConfirmationMassFetch(cfg, no);
      if (id !== seq.current) return;
      if (res.status < 200 || res.status >= 300 || res.isHtml) { setError(`SAP returned HTTP ${res.status}.`); return; }
      const o = buildConfirmationOverview(res.body);
      if (!o) setError(`No confirmations found for order ${no}.`); else setData(o);
    } catch (e) { if (id === seq.current) setError(e instanceof Error ? e.message : String(e)); }
    finally { if (id === seq.current) setLoading(false); }
  };

  const [view, setView] = useState<'conf' | 'dates'>('conf');
  const cell = 'whitespace-nowrap border-r border-border/60 px-2 py-1.5';
  const sel = <td className="w-6 border-r border-border/60 bg-muted" />;
  const link = 'text-primary';
  const tick = (on?: boolean) => <input type="checkbox" checked={!!on} readOnly disabled aria-label="flag" className="h-3.5 w-3.5 accent-primary" />;
  const CONF = ['Op.', 'SubO', 'Ty.', 'Spl', 'Conf.', 'F', 'C', 'Pstg Dt.', 'Work Ctr', 'Act. Work', 'Un.', 'ATy.', 'Description', 'Ty.'];
  const DATES = ['Op.', 'SubO', 'Ty.', 'Execution Start', 'Execution End D', 'Forecast work', 'Work', 'Earl.start date', 'Latest start', 'EarliestEndDate', 'Lat.finish date'];
  const cols = view === 'conf' ? CONF : DATES;
  return (
    <div className="space-y-4">
      <div className="glass-card overflow-hidden rounded-lg border">
        <h1 className="border-b bg-muted/40 px-4 py-3 text-lg font-bold italic tracking-tight sm:text-xl">Display PM Order Confirmation: Confirmation Overview</h1>
        <div className="flex gap-2 border-b px-4 py-2">
          <Button size="sm" variant={view === 'conf' ? 'default' : 'outline'} onClick={() => setView('conf')}>Confirmations</Button>
          <Button size="sm" variant={view === 'dates' ? 'default' : 'outline'} onClick={() => setView('dates')}>Dates</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <Label htmlFor="oc-display-order" className="w-16">Order</Label>
          <div className="flex">
            <Input id="oc-display-order" className="w-44 rounded-r-none font-mono" maxLength={12} value={order} onChange={e => setOrder(e.target.value.replace(/\D/g, ''))} onKeyDown={e => e.key === 'Enter' && load()} />
            <Button size="icon" variant="outline" className="rounded-l-none border-l-0" aria-label="Continue" onClick={load} disabled={loading || !order.trim()}><Search className="h-4 w-4" /></Button>
          </div>
          {loading && <span className="text-sm text-muted-foreground">Loading…</span>}
          {data?.orderText && <span className="text-sm">{data.orderText}</span>}
        </div>
      </div>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {data && (
        <Card className="glass-card">
          <CardHeader className="border-b bg-muted/40 py-2"><CardTitle className="text-sm font-medium">Confirmations for Operations and Suboperations</CardTitle></CardHeader>
          <CardContent className="p-2">
            <div className="max-h-[65vh] overflow-auto rounded border">
              <table className="w-full text-xs">
                <thead className="sticky top-0 z-10 bg-muted"><tr><th className="w-6 border-r border-border/60" />{cols.map((c, i) => <th key={i} className={`${cell} text-left font-semibold`}>{c}</th>)}</tr></thead>
                <tbody>
                  {data.operations.map(g => (
                    <Fragment key={g.op}>
                      {view === 'conf' ? (
                        <tr className="border-t bg-primary/5">
                          {sel}<td className={`${cell} ${link}`}>{g.op}</td>{Array.from({ length: 11 }, (_, i) => <td key={i} className={cell} />)}
                          <td className={`${cell} ${link}`}>{g.description}</td><td className={cell} />
                        </tr>
                      ) : (
                        <tr className="border-t bg-primary/5">
                          {sel}<td className={`${cell} ${link}`}>{g.op}</td><td className={cell} /><td className={cell} />
                          <td className={`${cell} ${link}`}>{g.execStart}</td><td className={`${cell} ${link}`}>{g.execEnd}</td>
                          <td className={`${cell} ${link} text-right`}>{g.forecastWork}</td><td className={`${cell} ${link} text-right`}>{g.work}</td>
                          <td className={`${cell} ${link}`}>{g.earliestStart}</td><td className={`${cell} ${link}`}>{g.latestStart}</td>
                          <td className={`${cell} ${link}`}>{g.earliestEnd}</td><td className={`${cell} ${link}`}>{g.latestEnd}</td>
                        </tr>
                      )}
                      {g.lines.map((l, i) => view === 'conf' ? (
                        <tr key={i} className="border-t even:bg-muted/30">
                          {sel}<td className={cell} /><td className={cell} /><td className={cell} /><td className={cell} />
                          <td className={cell}>{l.counter}</td><td className={cell}>{tick(l.finalConf)}</td><td className={cell}>{tick(l.clearRes)}</td>
                          <td className={cell}>{l.postingDate}</td><td className={cell}>{l.workCenter}</td>
                          <td className={`${cell} text-right`}>{l.actualWork}</td><td className={cell}>{l.unit}</td><td className={cell} /><td className={cell} />
                          <td className={cell}>{l.type}</td>
                        </tr>
                      ) : (
                        <tr key={i} className="border-t even:bg-muted/30">
                          {sel}{Array.from({ length: 5 }, (_, k) => <td key={k} className={cell} />)}
                          <td className={`${cell} text-right`}>{l.forecastWork}</td><td className={`${cell} text-right`}>{l.work}</td>
                          {Array.from({ length: 4 }, (_, k) => <td key={k} className={cell} />)}
                        </tr>
                      ))}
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

export default OrderConfirmationDisplay;

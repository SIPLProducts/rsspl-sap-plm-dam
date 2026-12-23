import { useAppBack } from '@/hooks/useAppBack';
import { Fragment, useRef, useState } from 'react';
import { Search, FileText } from 'lucide-react';
import ActualDataView from '@/components/order-confirmation/ActualDataView';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { loadSapConfigs } from '@/lib/sapConfig';
import { callOrderConfirmationMassFetch, pickMassFetchConfig, callOrderConfirmationFetchDisplay, pickFetchDisplayConfig } from '@/lib/sapOrderConfirmation';
import { buildConfirmationOverview, buildFetchDisplayOverview, recordTypeText, type ConfirmationOverview } from '@/lib/orderConfirmationDisplay';


const OrderConfirmationDisplay = () => {
  const returnToPrevious = useAppBack('/work-orders');
  const [order, setOrder] = useState('');
  const [data, setData] = useState<ConfirmationOverview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  const [picked, setPicked] = useState<{ g: number; i: number } | null>(null);
  const [showActual, setShowActual] = useState(false);

  const load = async () => {
    const no = order.trim();
    if (!no || loading) return;
    const configs = loadSapConfigs();
    const displayCfg = pickFetchDisplayConfig(configs);
    const cfg = displayCfg || pickMassFetchConfig(configs);
    if (!cfg) { setError('The Display Order Confirmation API is not set up in API Settings.'); return; }
    const id = ++seq.current;
    setLoading(true); setError(''); setData(null); setPicked(null); setShowActual(false);
    try {
      const res = displayCfg ? await callOrderConfirmationFetchDisplay(displayCfg, no) : await callOrderConfirmationMassFetch(cfg, no);
      if (id !== seq.current) return;
      if (res.status < 200 || res.status >= 300 || res.isHtml) { setError(`SAP returned HTTP ${res.status}.`); return; }
      const o = displayCfg ? buildFetchDisplayOverview(res.body) : buildConfirmationOverview(res.body);
      const sapMsg = (() => { const b: any = res.body && typeof res.body === 'object' ? res.body : null; return String(b?.MESSAGE ?? b?.message ?? b?.MSGTXT ?? b?.msgtxt ?? '').trim(); })();
      if (!o) setError(sapMsg || `No confirmations found for order ${no}.`); else setData(o);
    } catch (e) { if (id === seq.current) setError(e instanceof Error ? e.message : String(e)); }
    finally { if (id === seq.current) setLoading(false); }
  };

  const cell = 'whitespace-nowrap border-r border-border/60 px-2 py-1.5';
  const sel = <td className="sticky left-0 z-[1] w-6 border-r border-border/60 bg-muted" />;
  const opCell = 'sticky left-6 z-[1] whitespace-nowrap border-r border-border/60 px-2 py-1.5';
  const link = 'text-primary';
  const tick = (on?: boolean) => <input type="checkbox" checked={!!on} readOnly disabled aria-label="flag" className="h-3.5 w-3.5 accent-primary" />;
  const cols = ['Op.', 'Conf.', 'Final Confirmation', 'Reversed', 'Pstg Dt.', 'Work Ctr', 'Act. Work', 'Un.', 'Description', 'Record Type', 'Record Type Description', 'Execution Start', 'Execution End D', 'Forecast work', 'Work', 'Earl.start date', 'Latest start', 'EarliestEndDate', 'Lat.finish date'];
  const blanks = (n: number) => Array.from({ length: n }, (_, i) => <td key={i} className={cell} />);
  const pg = picked && data ? data.operations[picked.g] : null;
  const pl = pg && picked ? pg.lines[picked.i] : null;
  if (showActual && data && pg && pl) return <ActualDataView order={data.order || order} orderText={data.orderText} op={pg.op} opText={pg.description} line={pl} onBack={() => setShowActual(false)} />;
  return (
    <div className="space-y-4">
      <div className="glass-card overflow-hidden rounded-lg border">
        <h1 className="border-b bg-muted/40 px-4 py-3 text-lg font-bold italic tracking-tight sm:text-xl">Display PM Order Confirmation: Confirmation Overview</h1>
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <Button variant="outline" onClick={returnToPrevious} disabled={loading}>Close</Button>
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
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b bg-muted/40 py-2"><CardTitle className="text-sm font-medium">Confirmations for Operations and Suboperations</CardTitle><Button size="sm" variant="outline" disabled={!pl} onClick={() => setShowActual(true)}><FileText className="mr-1 h-4 w-4" />Actual Data</Button></CardHeader>
          <CardContent className="p-2">
            <div className="max-h-[65vh] overflow-auto rounded border">
              <table className="w-full text-xs">
                <thead className="sticky top-0 z-10 bg-muted"><tr><th className="sticky left-0 z-[2] w-6 border-r border-border/60 bg-muted" />{cols.map((c, i) => <th key={i} className={`${i === 0 ? `${opCell} z-[2] bg-muted` : cell} text-left font-semibold`}>{c}</th>)}</tr></thead>
                <tbody>
                  {data.operations.map((g, gi) => (
                    <Fragment key={g.op}>
                      <tr className="border-t bg-accent">
                        {sel}<td className={`${opCell} bg-accent ${link}`}>{g.op}</td>{blanks(7)}
                        <td className={`${cell} ${link}`}>{g.description}</td><td className={cell} /><td className={cell} />
                        <td className={`${cell} ${link}`}>{g.execStart}</td><td className={`${cell} ${link}`}>{g.execEnd}</td>
                        <td className={`${cell} ${link} text-right`}>{g.forecastWork}</td><td className={`${cell} ${link} text-right`}>{g.work}</td>
                        <td className={`${cell} ${link}`}>{g.earliestStart}</td><td className={`${cell} ${link}`}>{g.latestStart}</td>
                        <td className={`${cell} ${link}`}>{g.earliestEnd}</td><td className={`${cell} ${link}`}>{g.latestEnd}</td>
                      </tr>
                      {g.lines.map((l, i) => (
                        <tr key={i} onClick={() => setPicked({ g: gi, i })} onDoubleClick={() => { setPicked({ g: gi, i }); setShowActual(true); }} aria-selected={picked?.g === gi && picked?.i === i} className={`cursor-pointer border-t ${picked?.g === gi && picked?.i === i ? 'bg-primary/15' : 'bg-background hover:bg-muted/40'}`}>
                          <td className="sticky left-0 z-[1] w-6 border-r border-border/60 bg-muted px-1 text-center"><input type="radio" name="oc-display-pick" aria-label={`Select confirmation ${l.counter}`} checked={picked?.g === gi && picked?.i === i} onChange={() => setPicked({ g: gi, i })} onClick={e => e.stopPropagation()} className="h-3.5 w-3.5 cursor-pointer accent-primary" /></td><td className={`${opCell} bg-background`} />
                          <td className={cell}>{l.counter}</td><td className={cell}>{tick(l.finalConf)}</td><td className={cell}>{tick(l.clearRes)}</td>
                          <td className={cell}>{l.postingDate}</td><td className={cell}>{l.workCenter}</td>
                          <td className={`${cell} text-right`}>{l.actualWork}</td><td className={cell}>{l.unit}</td><td className={cell}>{l.description}</td>
                          <td className={cell}>{l.type}</td><td className={cell}>{recordTypeText(l.type, l.typeText)}</td>{blanks(2)}
                          <td className={`${cell} text-right`}>{l.forecastWork}</td><td className={`${cell} text-right`}>{l.work}</td>{blanks(4)}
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

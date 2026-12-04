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

const COLS = ['Op.', 'Pstg Dt.', 'Work Ctr', 'Act. Work', 'Un.', 'Description', 'Ty.', 'Execution Start', 'Execution End', 'Forecast work', 'Work', 'Earl. start', 'Latest start', 'EarliestEndDate', 'Lat. finish date'];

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

  const cell = 'whitespace-nowrap px-2 py-1.5';
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Display PM Order Confirmation: Confirmation Overview</h1>
      <Card className="glass-card"><CardContent className="flex flex-wrap items-end gap-3 p-4">
        <div className="space-y-1">
          <Label htmlFor="oc-display-order">Order</Label>
          <Input id="oc-display-order" className="w-48 font-mono" maxLength={12} value={order} onChange={e => setOrder(e.target.value.replace(/\D/g, ''))} onKeyDown={e => e.key === 'Enter' && load()} />
        </div>
        <Button onClick={load} disabled={loading || !order.trim()}><Search className="mr-1 h-4 w-4" />{loading ? 'Loading…' : 'Continue'}</Button>
        {data?.orderText && <span className="pb-2 text-sm">{data.orderText}</span>}
      </CardContent></Card>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {data && (
        <Card className="glass-card">
          <CardHeader className="py-3"><CardTitle className="text-base">Confirmations for Operations and Suboperations</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="overflow-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/50"><tr>{COLS.map(c => <th key={c} className={`${cell} text-left font-semibold`}>{c}</th>)}</tr></thead>
                <tbody>
                  {data.operations.map(g => (
                    <Fragment key={g.op}>
                      <tr className="border-t bg-primary/5 font-medium text-primary">
                        <td className={cell}>{g.op}</td><td /><td /><td /><td />
                        <td className={cell}>{g.description}</td><td />
                        <td className={cell}>{g.execStart}</td><td className={cell}>{g.execEnd}</td>
                        <td className={`${cell} text-right`}>{g.forecastWork}</td><td className={`${cell} text-right`}>{g.work}</td>
                        <td className={cell}>{g.earliestStart}</td><td className={cell}>{g.latestStart}</td>
                        <td className={cell}>{g.earliestEnd}</td><td className={cell}>{g.latestEnd}</td>
                      </tr>
                      {g.lines.map((l, i) => (
                        <tr key={i} className="border-t">
                          <td /><td className={cell}>{l.postingDate}</td><td className={cell}>{l.workCenter}</td>
                          <td className={`${cell} text-right`}>{l.actualWork}</td><td className={cell}>{l.unit}</td><td />
                          <td className={cell}>{l.type}</td><td colSpan={8} />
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

import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ConfirmationLine } from '@/lib/orderConfirmationDisplay';
import { loadSapConfigs } from '@/lib/sapConfig';
import { callConfirmationDetail, parseConfirmationDetail, pickConfirmationDetailConfig, type ConfirmationDetail } from '@/lib/sapOrderConfirmation';

export interface ActualDataProps { order: string; orderText: string; op: string; opText: string; line: ConfirmationLine; onBack: () => void; cancel?: '' | 'X' }

const Box = ({ v = '', w = 'w-28', right }: { v?: string; w?: string; right?: boolean }) => (
  <input readOnly disabled value={v} className={`${w} h-7 rounded-sm border border-input bg-muted/40 px-1.5 font-mono text-xs text-foreground ${right ? 'text-right' : ''}`} />
);
const Tick = ({ on, label }: { on?: boolean; label: string }) => (
  <label className="flex items-center gap-1.5 text-xs text-muted-foreground"><input type="checkbox" disabled checked={!!on} readOnly className="h-3.5 w-3.5 accent-primary" />{label}</label>
);
const Row = ({ label, children }: { label: string; children?: ReactNode }) => (
  <div className="flex min-h-8 items-center gap-1 border-b border-border/40 py-0.5"><span className="w-36 shrink-0 text-xs">{label}</span>{children}</div>
);
const Panel = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="overflow-hidden rounded-md border"><h2 className="border-b bg-muted/50 px-3 py-1.5 text-sm font-medium">{title}</h2><div className="p-3">{children}</div></section>
);
const Grid = ({ children }: { children: ReactNode }) => <div className="grid gap-x-6 md:grid-cols-2">{children}</div>;

const ActualDataView = ({ order, orderText, op, opText, line, onBack, cancel = '' }: ActualDataProps) => {
  const [d, setD] = useState<ConfirmationDetail | null>(null);
  const [status, setStatus] = useState<{ loading: boolean; msg: string }>({ loading: false, msg: '' });
  useEffect(() => {
    const cfg = pickConfirmationDetailConfig(loadSapConfigs());
    if (!cfg) return;
    let live = true;
    setD(null); setStatus({ loading: true, msg: '' });
    callConfirmationDetail(cfg, { order, operation: op, counter: line.rmzhl || '', cancel })
      .then(res => {
        if (!live) return;
        if (res.status < 200 || res.status >= 300 || res.isHtml) { setStatus({ loading: false, msg: `SAP returned HTTP ${res.status}.` }); return; }
        const { detail, message } = parseConfirmationDetail(res.body, op);
        setD(detail); setStatus({ loading: false, msg: detail ? '' : (message || 'No details returned for this confirmation.') });
      })
      .catch(e => { if (live) setStatus({ loading: false, msg: e instanceof Error ? e.message : String(e) }); });
    return () => { live = false; };
  }, [order, op, line.rmzhl, cancel]);
  return (
  <div className="space-y-4">
    <div className="glass-card overflow-hidden rounded-lg border">
      <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-3">
        <Button size="icon" variant="ghost" aria-label="Back" onClick={onBack}><ArrowLeft className="h-4 w-4" /></Button>
        <h1 className="text-lg font-bold italic tracking-tight sm:text-xl">Display PM Order Confirmation: Actual Data</h1>
      </div>
      <div className="space-y-4 p-4">
        <div className="space-y-0.5">
          <Row label="Order"><Box v={d?.order || order} /><span className="ml-1 text-xs">{d?.orderDescription || orderText}</span></Row>
          <Row label="Oper./Act."><Box v={d?.operation || op} w="w-16" /><span className="ml-1 text-xs">{d?.operationShortText || opText}</span></Row>
          <Row label="System Status"><span className="text-xs">{d?.systemStatus}</span></Row>
          {(status.loading || status.msg) && <p role="status" className="pt-1 text-xs text-muted-foreground">{status.loading ? 'Loading confirmation details…' : status.msg}</p>}
        </div>
        <Panel title="Confirmation Data">
          <Grid>
            <Row label="Confirmation"><Box v={d?.confirmationNumber || line.rueck || line.counter} /><span>/</span><Box v={d?.confirmationCounter || line.rmzhl} w="w-20" /><Box v={d?.cancellationCounter} w="w-12" /><span className="ml-auto font-mono text-xs">{line.type}</span></Row>
            <Row label="Work Center"><Box v={d?.workCenter || line.workCenter} w="w-24" /><Box v={d?.plant} w="w-16" /></Row>
            <Row label="Personnel no."><Box /></Row>
            <Row label="Wage type"><Box w="w-16" /></Row>
            <Row label="Actual Work"><Box v={d ? d.actualWork : line.actualWork} w="w-24" right /><Box v={d?.unit || line.unit} w="w-12" /></Row>
            <Row label="Activity Type"><Box v={line.activityType} w="w-24" /></Row>
            <Row label="Posting Date"><Box v={d?.postingDate || line.postingDate} /></Row>
            <Row label="Acct Indicator"><Box v={d?.accountingIndicator} w="w-12" /></Row>
            <div className="flex flex-wrap gap-4 border-b border-border/40 py-1.5 md:col-span-2">
              <Tick on={d ? d.finalConfirmation : line.finalConf} label="Final Confirmation" /><Tick on={d?.noRemainingWork} label="No Remaining Work" /><Tick on={d ? d.clearOpenReservations : line.clearRes} label="Clear Open Reservations" />
            </div>
            <Row label="Remaining Work"><Box v={d?.remainingWork} w="w-24" right /><Box v={d?.remainingWorkUnit} w="w-12" /></Row>
            <Row label="Actual Duration"><Box v={d?.actualDuration} w="w-24" right /><Box v={d?.actualDurationUnit} w="w-12" /></Row>
            <Row label="Work Start"><Box v={d?.workStartDate} /><Box v={d?.workStartTime} w="w-20" /></Row>
            <Row label="Work Finish"><Box v={d?.workFinishDate} /><Box v={d?.workFinishTime} w="w-20" /></Row>
            <Row label="Forecast End"><Box v={d?.forecastEndDate} /><Box v={d?.forecastEndTime} w="w-20" /></Row>
            <Row label="Reason"><Box v={d?.reason} w="w-16" /></Row>
          </Grid>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="w-36 text-xs">Confirm. text</span><Box v={d?.confirmationText} w="flex-1 min-w-48" /><Tick label="Long Text Exists" />
          </div>
        </Panel>
        <Panel title="Total Confirmation Data">
          <Grid>
            <Row label="Cum. Actual Work"><Box v={d?.cumulativeActualWork} w="w-24" right /><Box v={d?.cumulativeActualWorkUnit} w="w-12" /></Row>
            <Row label="Act. Duration"><Box v={d?.totalActualDuration} w="w-24" right /><Box v={d?.totalActualDurationUnit} w="w-12" /></Row>
            <Row label="Forecast Work"><Box v={d ? d.forecastWork : line.forecastWork} w="w-24" right /><Box v={d?.forecastWorkUnit} w="w-12" /></Row>
            <Row label="Planned Duration"><Box v={d?.plannedDuration} w="w-24" right /><Box v={d?.plannedDurationUnit} w="w-12" /></Row>
            <Row label="Actual Start"><Box v={d?.actualStartDate} /><Box v={d?.actualStartTime} w="w-20" /></Row>
            <Row label="Actual End"><Box v={d?.actualEndDate} /><Box v={d?.actualEndTime} w="w-20" /></Row>
          </Grid>
        </Panel>
      </div>
    </div>
  </div>
  );
};

export default ActualDataView;

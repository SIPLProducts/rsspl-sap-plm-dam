import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ConfirmationLine } from '@/lib/orderConfirmationDisplay';

export interface ActualDataProps { order: string; orderText: string; op: string; opText: string; line: ConfirmationLine; onBack: () => void }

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

const ActualDataView = ({ order, orderText, op, opText, line, onBack }: ActualDataProps) => (
  <div className="space-y-4">
    <div className="glass-card overflow-hidden rounded-lg border">
      <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-3">
        <Button size="icon" variant="ghost" aria-label="Back" onClick={onBack}><ArrowLeft className="h-4 w-4" /></Button>
        <h1 className="text-lg font-bold italic tracking-tight sm:text-xl">Display PM Order Confirmation: Actual Data</h1>
      </div>
      <div className="space-y-4 p-4">
        <div className="space-y-0.5">
          <Row label="Order"><Box v={order} /><span className="ml-1 text-xs">{orderText}</span></Row>
          <Row label="Oper./Act."><Box v={op} w="w-16" /><span className="ml-1 text-xs">{opText}</span></Row>
          <Row label="System Status"><span className="text-xs" /></Row>
        </div>
        <Panel title="Confirmation Data">
          <Grid>
            <Row label="Confirmation"><Box v={line.rueck || line.counter} /><span>/</span><Box v={line.rmzhl} w="w-20" /><span className="ml-auto font-mono text-xs">{line.type}</span></Row>
            <Row label="Work Center"><Box v={line.workCenter} w="w-24" /><Box w="w-16" /></Row>
            <Row label="Personnel no."><Box /></Row>
            <Row label="Wage type"><Box w="w-16" /></Row>
            <Row label="Actual Work"><Box v={line.actualWork} w="w-24" right /><Box v={line.unit} w="w-12" /></Row>
            <Row label="Activity Type"><Box v={line.activityType} w="w-24" /></Row>
            <Row label="Posting Date"><Box v={line.postingDate} /></Row>
            <Row label="Acct Indicator"><Box w="w-12" /></Row>
            <div className="flex flex-wrap gap-4 border-b border-border/40 py-1.5 md:col-span-2">
              <Tick on={line.finalConf} label="Final Confirmation" /><Tick label="No Remaining Work" /><Tick on={line.clearRes} label="Clear Open Reservations" />
            </div>
            <Row label="Remaining Work"><Box w="w-24" right /><Box w="w-12" /></Row>
            <Row label="Actual Duration"><Box w="w-24" right /><Box w="w-12" /></Row>
            <Row label="Work Start"><Box /><Box w="w-20" /></Row>
            <Row label="Work Finish"><Box /><Box w="w-20" /></Row>
            <Row label="Forecast End"><Box /><Box w="w-20" /></Row>
            <Row label="Reason"><Box w="w-16" /></Row>
          </Grid>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="w-36 text-xs">Confirm. text</span><Box w="flex-1 min-w-48" /><Tick label="Long Text Exists" />
          </div>
        </Panel>
        <Panel title="Total Confirmation Data">
          <Grid>
            <Row label="Cum. Actual Work"><Box w="w-24" right /><Box w="w-12" /></Row>
            <Row label="Act. Duration"><Box w="w-24" right /><Box w="w-12" /></Row>
            <Row label="Forecast Work"><Box v={line.forecastWork} w="w-24" right /><Box w="w-12" /></Row>
            <Row label="Planned Duration"><Box w="w-24" right /><Box w="w-12" /></Row>
            <Row label="Actual Start"><Box /><Box w="w-20" /></Row>
            <Row label="Actual End"><Box /><Box w="w-20" /></Row>
          </Grid>
        </Panel>
      </div>
    </div>
  </div>
);

export default ActualDataView;

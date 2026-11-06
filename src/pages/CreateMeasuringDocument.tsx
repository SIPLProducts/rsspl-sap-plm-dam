import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { Save, X, FileText } from 'lucide-react';
import { toast } from 'sonner';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <Card className="glass-card overflow-hidden">
    <div className="border-b bg-muted/60 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-foreground">{title}</div>
    <div className="divide-y divide-border/60 px-4 py-2">{children}</div>
  </Card>
);

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-1 items-center gap-1 py-1.5 sm:grid-cols-[160px_1fr] sm:gap-3">
    <Label className="text-xs text-muted-foreground">{label}</Label>
    <div className="flex flex-wrap items-center gap-2">{children}</div>
  </div>
);

const ReadText = ({ children }: { children?: ReactNode }) => (
  <span className="text-sm text-foreground">{children || '—'}</span>
);

const Desc = ({ children }: { children?: ReactNode }) => (
  <span className="text-xs text-muted-foreground">{children}</span>
);

const field = 'h-8 text-sm';

const CreateMeasuringDocument = () => {
  const navigate = useNavigate();
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const time = now.toTimeString().slice(0, 8);
  return (
    <div className="space-y-4">
      <PageHeader title="Create Measuring Document" description="General Data">
        <Button variant="success" onClick={() => { toast.success('Document created (mock)'); navigate('/measuring-documents'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/measuring-documents')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      <div className="max-w-4xl space-y-4">
        <Section title="General Data">
          <Row label="MeasDocument"><Input className={`${field} w-56`} readOnly placeholder="Assigned by SAP" /></Row>
          <Row label="Measuring point">
            <Input className={`${field} w-40`} placeholder="Point ID" />
            <div className="flex items-center gap-2 sm:ml-auto">
              <Label className="text-xs text-muted-foreground">Cat.</Label>
              <Input className={`${field} w-12 text-center`} placeholder="M" />
              <Desc />
            </div>
          </Row>
          <Row label="MeasPosition"><Input className={`${field} w-56`} placeholder="Position" /><Desc /></Row>
          <Row label="Equipment"><ReadText /></Row>
          <Row label="Description"><ReadText /></Row>
        </Section>

        <Section title="Document data">
          <Row label="MeasurementTime">
            <Input type="date" className={`${field} w-40`} defaultValue={today} />
            <span className="text-muted-foreground">/</span>
            <Input type="time" step={1} className={`${field} w-32`} defaultValue={time} />
            <label className="flex items-center gap-2 text-xs sm:ml-auto"><Checkbox /> Documtd after task</label>
          </Row>
          <Row label="Characteristic"><Input className={`${field} w-56`} placeholder="Characteristic" /><Desc /></Row>
          <Row label="CharactUnit"><Input className={`${field} w-20`} placeholder="Unit" /><Desc /></Row>
          <Row label="MeasRdg"><Input type="number" className={`${field} w-56 border-accent bg-accent/10 font-medium`} placeholder="Reading" /></Row>
          <Row label="Target value"><Input className={`${field} w-56 text-right`} readOnly /></Row>
          <Row label="Valuation code"><Input className={`${field} w-28`} /><Input className={`${field} w-16`} /></Row>
          <Row label="Text">
            <Input className={`${field} min-w-0 flex-1`} placeholder="Short text" />
            <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label="Long text"><FileText className="h-4 w-4" /></Button>
            <label className="flex items-center gap-2 text-xs text-muted-foreground"><Checkbox disabled /> Long text</label>
          </Row>
        </Section>

        <Section title="Additional information">
          <Row label="Read by"><Input className={`${field} w-40`} placeholder="User" /></Row>
          <Row label="ProcessStatus"><Input className={`${field} w-10`} /></Row>
        </Section>
      </div>
    </div>
  );
};
export default CreateMeasuringDocument;

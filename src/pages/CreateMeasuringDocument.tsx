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

const FIELD = '!h-8 !py-1 text-sm';
const W_STD = 'w-full sm:w-[260px]';
const W_SHORT = 'w-full sm:w-[120px]';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <Card className="glass-card overflow-hidden">
    <div className="border-b bg-muted/60 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-foreground">{title}</div>
    <div className="divide-y divide-border/40 px-4 py-1">{children}</div>
  </Card>
);

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid min-h-9 grid-cols-1 items-center gap-1 py-1.5 sm:grid-cols-[150px_1fr] sm:gap-0">
    <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
    <div className="flex min-h-8 flex-wrap items-center gap-x-4 gap-y-2">{children}</div>
  </div>
);

const ReadText = ({ children }: { children?: ReactNode }) => (
  <span className="text-sm text-foreground">{children || '—'}</span>
);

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

      <div className="max-w-3xl space-y-4">
        <Section title="General Data">
          <Row label="MeasDocument"><Input className={`${FIELD} ${W_STD}`} readOnly placeholder="Assigned by SAP" /></Row>
          <Row label="Measuring point">
            <Input className={`${FIELD} ${W_STD}`} placeholder="Point ID" />
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground">Cat.</Label>
              <Input className={`${FIELD} w-14 text-center`} placeholder="M" />
            </div>
          </Row>
          <Row label="MeasPosition"><Input className={`${FIELD} ${W_STD}`} placeholder="Position" /></Row>
          <Row label="Equipment"><ReadText /></Row>
          <Row label="Description"><ReadText /></Row>
        </Section>

        <Section title="Document data">
          <Row label="MeasurementTime">
            <div className={`flex items-center gap-2 ${W_STD}`}>
              <Input type="date" className={`${FIELD} min-w-0 flex-[3]`} defaultValue={today} />
              <Input type="time" step={1} className={`${FIELD} min-w-0 flex-[2]`} defaultValue={time} />
            </div>
            <label className="flex items-center gap-2 text-xs text-foreground"><Checkbox /> Documtd after task</label>
          </Row>
          <Row label="Characteristic"><Input className={`${FIELD} ${W_STD}`} placeholder="Characteristic" /></Row>
          <Row label="CharactUnit"><Input className={`${FIELD} ${W_SHORT}`} placeholder="Unit" /></Row>
          <Row label="MeasRdg"><Input type="number" className={`${FIELD} ${W_STD} border-accent bg-accent/10 font-medium`} placeholder="Reading" /></Row>
          <Row label="Target value"><Input className={`${FIELD} ${W_STD} text-right`} readOnly /></Row>
          <Row label="Valuation code">
            <div className={`flex items-center gap-2 ${W_STD}`}>
              <Input className={`${FIELD} w-[120px]`} />
              <Input className={`${FIELD} w-16`} />
            </div>
          </Row>
          <Row label="Text">
            <div className="flex w-full items-center gap-2">
              <Input className={`${FIELD} min-w-0 flex-1`} placeholder="Short text" />
              <Button type="button" variant="outline" size="icon" className="h-8 w-8 shrink-0" aria-label="Long text"><FileText className="h-4 w-4" /></Button>
              <label className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground"><Checkbox disabled /> Long text</label>
            </div>
          </Row>
        </Section>

        <Section title="Additional information">
          <Row label="Read by"><Input className={`${FIELD} ${W_STD}`} placeholder="User" /></Row>
          <Row label="ProcessStatus"><Input className={`${FIELD} ${W_SHORT}`} /></Row>
        </Section>
      </div>
    </div>
  );
};
export default CreateMeasuringDocument;

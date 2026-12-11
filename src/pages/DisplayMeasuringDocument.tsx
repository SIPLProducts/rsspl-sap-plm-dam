import { RingSpinner } from '@/components/shared/RingSpinner';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/shared/StatusBadges';
import { ArrowLeft, Search } from 'lucide-react';
import { displayMeasuringDocument, type MeasuringDocumentDetail } from '@/lib/sapMeasuringDocumentDisplay';

const FIELD = '!h-8 !py-1 text-sm';
const W_STD = 'w-full sm:w-[260px]';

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
const RO = ({ value, right, w = W_STD }: { value: string; right?: boolean; w?: string }) => (
  <Input readOnly value={value} className={`${FIELD} ${w} bg-muted/40 ${right ? 'text-right' : ''}`} />
);
const Txt = ({ v }: { v: string }) => <span className="text-sm text-foreground">{v || '—'}</span>;

const DisplayMeasuringDocument = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [docNo, setDocNo] = useState(params.get('doc') ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<MeasuringDocumentDetail | null>(null);
  const seq = useRef(0);

  const load = async (value = docNo) => {
    if (!value.trim()) { setError('Enter a MeasDocument number.'); return; }
    const id = ++seq.current;
    setLoading(true); setError(''); setDetail(null);
    try {
      const r = await displayMeasuringDocument(value);
      if (id !== seq.current) return;
      if (r.found) setDetail(r.detail); else setError(r.message);
    } catch (e) {
      if (id === seq.current) setError(e instanceof Error ? e.message : String(e));
    } finally { if (id === seq.current) setLoading(false); }
  };

  useEffect(() => { if (params.get('doc')) void load(params.get('doc')!); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title="Display Measurement Document" description="Enter a document number to view it from SAP">
        <Button variant="outline" onClick={() => navigate('/measuring-documents')}><ArrowLeft className="h-4 w-4 mr-1" /> Back</Button>
      </PageHeader>
      <Section title="Document">
        <Row label="MeasDocument *">
          <Input className={`${FIELD} ${W_STD}`} value={docNo} placeholder="e.g. 159"
            onChange={(e) => { setDocNo(e.target.value); seq.current++; setLoading(false); }}
            onKeyDown={(e) => { if (e.key === 'Enter') void load(); }} />
          <Button size="sm" onClick={() => void load()} disabled={loading} className="gradient-primary border-0 text-white">
            {loading ? <RingSpinner className="h-4 w-4 mr-1 " /> : <Search className="h-4 w-4 mr-1" />} Display
          </Button>
        </Row>
        {error && <p className="whitespace-pre-wrap py-2 text-sm text-destructive">{error}</p>}
      </Section>
      {detail && (<>
        <Section title="General Data">
          <Row label="Measuring point"><RO value={detail.point} /></Row>
          <Row label="MeasPosition"><RO value={detail.position} /></Row>
          <Row label="Description"><Txt v={detail.description} /></Row>
          <Row label="Equipment"><RO value={detail.equipment} /><Txt v={detail.equipmentText} /></Row>
        </Section>
        <Section title="Document data">
          <Row label="MeasurementTime"><RO value={detail.date} w="w-full sm:w-[120px]" /><RO value={detail.time} w="w-full sm:w-[120px]" /></Row>
          <Row label="Characteristic"><RO value={detail.characteristic} /></Row>
          <Row label="CharactUnit"><RO value={detail.unit} w="w-full sm:w-[120px]" /></Row>
          {detail.desiri === 'X' ? (<>
            <Row label="Target Value"><RO value={detail.targetValue} right /></Row>
            <Row label="Measurement Reading"><RO value={detail.reading} right /></Row>
          </>) : (<>
            <Row label="Counter Reading"><RO value={detail.counter} right /></Row>
            <Row label="Difference"><RO value={detail.difference} right /></Row>
            <Row label="Total Counter Reading"><RO value={detail.totalCounter} right /></Row>
          </>)}
          <Row label="Read by"><RO value={detail.readBy} /></Row>
        </Section>
      </>)}
    </div>
  );
};

export default DisplayMeasuringDocument;

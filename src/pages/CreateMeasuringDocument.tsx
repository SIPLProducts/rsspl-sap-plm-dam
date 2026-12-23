import { useAppBack } from '@/hooks/useAppBack';
import { useState, type ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { Save, X, FileText, ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { getCurrentRole } from '@/lib/roles';
import Swal from 'sweetalert2';
import { MeasuringPointF4Dialog, type MeasuringPointF4Handle } from '@/components/measuring/MeasuringPointF4Dialog';
import { useRef } from 'react';
import { fetchMeasuringEquipmentPoints } from '@/lib/sapMeasuringEquipmentPoints';
import { fetchMeasuringPoint, type MeasuringPointDetail } from '@/lib/sapMeasuringPointFetch';
import { pickMeasuringReading, createMeasuringDocument } from '@/lib/sapMeasuringDocumentCreate';
import { SapF4PickerButton } from '@/components/shared/SapF4PickerButton';
import { SapTimeInput } from '@/components/shared/SapDateTimeInputs';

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
  const returnToPrevious = useAppBack('/measuring-documents');
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const [init, setInit] = useState(() => ({
    point: '',
    date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    time: now.toTimeString().slice(0, 8),
    readBy: (() => { try { return String(getCurrentRole?.() ?? ''); } catch { return ''; } })(),
  }));
  const [step, setStep] = useState<1 | 2>(1);
  const [pointError, setPointError] = useState(false);
  const { date: today, time } = init;
  const [measurementTime, setMeasurementTime] = useState(time);
  const [doc, setDoc] = useState({ point: '', position: '', shortText: '', reading: '', counter: '', afterTask: false });
  const [docNo, setDocNo] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const save = async () => {
    if (savingRef.current) return;
    const point = doc.point || init.point;
    const reading = pickMeasuringReading(doc.counter, doc.reading);
    if (!point.trim() || !reading) {
      await Swal.fire({ icon: 'warning', title: 'Missing values', text: 'Measuring point and Counter reading are required.' });
      return;
    }
    savingRef.current = true; setSaving(true);
    try {
      const r = await createMeasuringDocument({ point, position: doc.position, shortText: doc.shortText, reading, afterTask: doc.afterTask });
      if (r.success) setDocNo(r.documentNumber);
      await Swal.fire({ icon: r.success ? 'success' : 'error', title: r.success ? 'Created' : 'Creation not confirmed', text: r.success ? r.message : `${r.message}\n\nYour values are kept. Check SAP before saving again.` });
    } catch (e) {
      await Swal.fire({ icon: 'error', title: 'Not sent', text: e instanceof Error ? e.message : String(e) });
    } finally { savingRef.current = false; setSaving(false); }
  };
  const [mp, setMp] = useState<MeasuringPointDetail | null>(null);
  const [mpMsg, setMpMsg] = useState('');
  const [mpLoading, setMpLoading] = useState(false);
  const [equipment, setEquipment] = useState({ code: '', description: '' });
  const pointHelp = useRef<MeasuringPointF4Handle>(null);
  const committedEquipment = useRef('');
  const mpSeq = useRef(0);
  const lastFetched = useRef('');
  const changeEquipment = (code: string, description = '') => {
    ++mpSeq.current; lastFetched.current = ''; setMpLoading(false); setMpMsg(''); setMp(null);
    if (code.trim() !== equipment.code.trim()) {
      setInit(prev => ({ ...prev, point: '' }));
      setDoc(prev => ({ ...prev, point: '', position: '' }));
      setPointError(false);
    }
    setEquipment({ code, description });
  };
  const editEquipment = (code: string) => {
    committedEquipment.current = '';
    pointHelp.current?.invalidate();
    changeEquipment(code);
  };
  const selectEquipment = (code: string, description = equipment.description) => {
    const selected = code.trim();
    if (selected && selected === committedEquipment.current && selected === equipment.code.trim()) return;
    changeEquipment(code, description);
    if (!selected || selected === committedEquipment.current) return;
    committedEquipment.current = selected;
    pointHelp.current?.searchEquipment(selected, description);
  };
  const changePoint = (point: string) => {
    ++mpSeq.current; lastFetched.current = ''; setMpLoading(false); setMpMsg(''); setMp(null);
    setInit(prev => ({ ...prev, point })); setPointError(false);
  };
  const loadPoint = async (raw: string) => {
    const point = raw.trim();
    if (!point || point === lastFetched.current) return;
    lastFetched.current = point;
    const seq = ++mpSeq.current;
    setMpLoading(true); setMpMsg('');
    try {
      const r = await fetchMeasuringPoint(point);
      if (seq !== mpSeq.current) return;
      setMp(r.detail); setMpMsg(r.found ? '' : r.message);
      const detail = r.detail;
      if (detail) {
        setEquipment({ code: detail.equipment, description: detail.equipmentText });
        if (detail.position) setDoc(d => ({ ...d, position: detail.position }));
      }
    } catch (e) {
      if (seq !== mpSeq.current) return;
      setMp(null); setMpMsg(e instanceof Error ? e.message : String(e)); lastFetched.current = '';
    } finally { if (seq === mpSeq.current) setMpLoading(false); }
  };
  const goNext = () => {
    if (!init.point.trim()) { setPointError(true); return; }
    setPointError(false); void loadPoint(init.point); setStep(2);
  };
  if (step === 1) return (
    <div className="space-y-4">
      <PageHeader title="Create Measurement Document: Initial screen" description="Enter a measuring point to continue">
        <Button onClick={goNext} className="gradient-primary border-0 text-white"><ArrowRight className="h-4 w-4 mr-1" /> Continue</Button>
        <Button variant="outline" onClick={returnToPrevious}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <form className="max-w-3xl space-y-4" onSubmit={(e) => { e.preventDefault(); goNext(); }}>
        <Card className="glass-card px-4 py-2">
          <Row label="Equipment">
            <div className={`flex items-center gap-1 ${W_STD}`}>
              <Input aria-label="Equipment" value={equipment.code} onChange={e => editEquipment(e.target.value)} onBlur={e => selectEquipment(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); selectEquipment(e.currentTarget.value); } }} className={`${FIELD} min-w-0 flex-1`} />
              <SapF4PickerButton field="equnr" label="Equipment" onSelect={(value, text) => selectEquipment(value, text ?? '')} />
            </div>
            {equipment.description && <ReadText>{equipment.description}</ReadText>}
          </Row>
          <Row label="Measuring point *">
            <div className={`relative ${W_STD}`}>
              <Input aria-label="Measuring point" autoFocus value={init.point} onChange={(e) => changePoint(e.target.value)} onBlur={(e) => void loadPoint(e.target.value)} className={`${FIELD} pr-8 ${pointError ? 'border-destructive' : ''}`} placeholder="Point ID" />
              <MeasuringPointF4Dialog ref={pointHelp} initialEquipment={equipment.code} initialEquipmentDescription={equipment.description} onEquipmentChange={changeEquipment} fetchPositions={fetchMeasuringEquipmentPoints} onSelect={(point) => { changePoint(point); void loadPoint(point); }} />
            </div>
            {pointError && <span className="text-xs text-destructive">Measuring point is required</span>}
            {mpLoading && <span className="text-xs text-muted-foreground">Fetching from SAP…</span>}
            {!mpLoading && mpMsg && <span className="text-xs text-destructive">{mpMsg}</span>}
          </Row>
        </Card>
        <Section title="Default values">
          <Row label="MeasTime">
            <div className={`flex items-center gap-2 ${W_STD}`}>
              <Input type="date" value={init.date} onChange={(e) => setInit({ ...init, date: e.target.value })} className={`${FIELD} min-w-0 flex-[3]`} />
              <span className="text-muted-foreground">/</span>
              <SapTimeInput aria-label="MeasTime" value={init.time} onChange={next => setInit({ ...init, time: next })} className="h-8 w-24 rounded-md border border-input bg-background px-2 text-xs" containerClassName="flex-none" triggerClassName="h-8 w-8" />
            </div>
          </Row>
          <Row label="Read by"><Input value={init.readBy} onChange={(e) => setInit({ ...init, readBy: e.target.value })} className={`${FIELD} ${W_STD}`} placeholder="User" /></Row>
        </Section>
        <button type="submit" hidden />
      </form>
    </div>
  );
  return (
    <div className="space-y-4">
      <PageHeader title="Create Measuring Document" description="General Data">
        <Button variant="success" onClick={save} disabled={saving || Boolean(docNo)} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> {saving ? 'Saving…' : 'Save'}</Button>
        <Button variant="outline" onClick={() => setStep(1)}><ArrowLeft className="h-4 w-4 mr-1" /> Back</Button>
        <Button variant="outline" onClick={returnToPrevious}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      <div className="max-w-3xl space-y-4">
        <Section title="General Data">
          <Row label="MeasDocument"><Input className={`${FIELD} ${W_STD}`} readOnly value={docNo} placeholder="Assigned by SAP" />{docNo && <Button variant="link" size="sm" className="h-auto p-0" onClick={() => navigate(`/measuring-documents/display?doc=${docNo}`)}>Display</Button>}</Row>
          <Row label="Measuring point">
            <Input className={`${FIELD} ${W_STD}`} value={doc.point || init.point} onChange={(e) => setDoc({ ...doc, point: e.target.value })} placeholder="Point ID" />
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground">Cat.</Label>
              <Input className={`${FIELD} w-14 text-center`} placeholder="M" readOnly value={mp?.category ?? ''} title={mp?.categoryText ?? ''} />
              {mp?.categoryText && <span className="text-xs text-muted-foreground">{mp.categoryText}</span>}
            </div>
          </Row>
          <Row label="MeasPosition"><Input className={`${FIELD} ${W_STD}`} value={doc.position || mp?.position || ''} onChange={(e) => setDoc({ ...doc, position: e.target.value })} placeholder="Position" /><ReadText>{mp?.positionText}</ReadText></Row>
          <Row label="Equipment"><ReadText>{mp?.equipment}</ReadText>{mpLoading && <span className="text-xs text-muted-foreground">Fetching from SAP…</span>}{!mpLoading && mpMsg && <span className="text-xs text-destructive">{mpMsg}</span>}</Row>
          <Row label="Description"><ReadText>{mp?.equipmentText}</ReadText></Row>
        </Section>

        <Section title="Document data">
          <Row label="MeasurementTime">
            <div className={`flex items-center gap-2 ${W_STD}`}>
              <Input type="date" className={`${FIELD} min-w-0 flex-[3]`} defaultValue={today} />
              <SapTimeInput aria-label="MeasurementTime" value={measurementTime} onChange={setMeasurementTime} className="h-8 w-24 rounded-md border border-input bg-background px-2 text-xs" containerClassName="flex-none" triggerClassName="h-8 w-8" />
            </div>
            <label className="flex items-center gap-2 text-xs text-foreground"><Checkbox checked={doc.afterTask} onCheckedChange={(c) => setDoc({ ...doc, afterTask: c === true })} /> Documtd after task</label>
          </Row>
          <Row label="Characteristic"><Input className={`${FIELD} ${W_STD}`} placeholder="Characteristic" readOnly value={mp?.characteristic ?? ''} /><ReadText>{mp?.characteristicText}</ReadText></Row>
          <Row label="CharactUnit"><Input className={`${FIELD} ${W_SHORT}`} placeholder="Unit" readOnly value={mp?.unit ?? ''} /><ReadText>{mp?.unitText}</ReadText></Row>
          <Row label="Counter reading"><Input type="number" step="0.01" className={`${FIELD} ${W_STD} text-right`} value={doc.counter} onChange={(e) => setDoc({ ...doc, counter: e.target.value })} placeholder="0.00" /></Row>
          <Row label="Difference"><Input type="number" step="0.01" className={`${FIELD} ${W_STD} text-right`} placeholder="0.00" /></Row>
          <Row label="TotalCtrReading"><Input className={`${FIELD} ${W_STD} text-right bg-muted/40`} readOnly value={mp?.totalReading ? String(Number(mp.totalReading) || mp.totalReading) : ''} /></Row>
          <Row label="MeasRdg"><Input type="number" className={`${FIELD} ${W_STD} border-accent bg-accent/10 font-medium`} value={doc.reading} onChange={(e) => setDoc({ ...doc, reading: e.target.value })} placeholder="Reading" /></Row>
          <Row label="Target value"><Input className={`${FIELD} ${W_STD} text-right`} readOnly value={mp?.targetValue ?? ''} /></Row>
          <Row label="Text">
            <div className="flex w-full items-center gap-2">
              <Input className={`${FIELD} min-w-0 flex-1`} value={doc.shortText} onChange={(e) => setDoc({ ...doc, shortText: e.target.value })} placeholder="Short text" />
              <Button type="button" variant="outline" size="icon" className="h-8 w-8 shrink-0" aria-label="Long text"><FileText className="h-4 w-4" /></Button>
              <label className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground"><Checkbox disabled /> Long text</label>
            </div>
          </Row>
        </Section>

        <Section title="Additional information">
          <Row label="Read by"><Input className={`${FIELD} ${W_STD}`} defaultValue={init.readBy} placeholder="User" /></Row>
        </Section>
      </div>
    </div>
  );
};
export default CreateMeasuringDocument;

import { RingSpinner } from '@/components/shared/RingSpinner';
import { cleanDocumentPrintCss } from '@/components/shared/CleanDocumentPrintStyles';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Printer, Search, AlertTriangle, FlaskConical, ArrowLeft } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  checkSlipEligibility, normalizeReservationNo, paginateItems, validateReservationInput,
  type Reservation, type SlipKind,
} from '@/lib/materialSlip';
import { createSapReservationService } from '@/lib/sapMaterialSlip';

const COMPANY = 'Hyderabad MSW Energy Solutions Private Limited';
const ADDRESS = 'Survey No: 173, Jawahar Nagar, CRPF Road, Near Army College of Dental Sciences, Kapra Mandal, Medchal Dt, Telangana State - 500087';

const CFG = {
  issue: {
    heading: 'Issue Slip', title: 'MATERIAL REQUISITION CUM ISSUE SLIP', stores: ['To Stores DEPT,'],
    extra: ['Issued Qty', 'SAP DOC NO', 'Remarks'],
    signatures: ['Indented By', 'Authorised Signature', 'Issued By', 'Received By', 'Posted By'],
  },
  return: {
    heading: 'Return Slip', title: 'MATERIAL RETURN REQUISITION SLIP', stores: ['To Stores DEPT.,', 'Returning the following items,'],
    extra: ['Received Qty', 'MRIS NO/Date', 'SAP DOC NO', 'Remarks'],
    signatures: ['Prepared By', 'Authorised Signature', 'Returned By', 'Received By', 'Stores Incharge', 'Posted By'],
  },
} as const;

const SlipDocument = ({ kind, r }: { kind: SlipKind; r: Reservation }) => {
  const c = CFG[kind];
  const pages = paginateItems(r.items);
  const cols = ['S.No', 'Material Code', 'Material Description', 'UOM', kind === 'issue' ? 'Required Qty' : 'Returned Qty', ...c.extra];
  const fillerRows = Math.max(0, 15 - r.items.length);
  const mt = r.items[0]?.movementType ?? '';
  return (
    <div className="slip-doc bg-card text-card-foreground">
      {pages.map((rows, p) => {
        const offset = p === 0 ? 0 : 15 + (p - 1) * 20;
        const last = p === pages.length - 1;
        return (
          <section key={p} className="slip-page border border-foreground/60 p-6 mb-6 text-[12px] leading-snug">
            <header className="text-center border-b border-foreground/60 pb-2 mb-3">
              <div className="flex justify-start mb-2">
                <img src="/renvion-logo.png" alt="Renvion" className="h-8 w-auto object-contain" />
              </div>
              <div className="font-bold text-base">{COMPANY}</div>
              <div className="text-[11px]">{ADDRESS}</div>
              <div className="font-bold mt-2 underline">{c.title}</div>
              {pages.length > 1 && <div className="text-[10px] text-right">Page {p + 1} of {pages.length}</div>}
            </header>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1 mb-3">
              {[['Plant', r.plant], ['Plant Name', r.plantName], ['Date', r.date.replace(/^(\d{4})-?(\d{2})-?(\d{2})$/, '$3-$2-$1')], ['Reservation No', r.reservationNo], ['Maintenance Order No', r.maintenanceOrder], ['Movement Type', mt]].map(([l, v]) => (
                <div key={l} className="flex gap-2"><span className="font-semibold w-40 shrink-0">{l}:</span><span>{v}</span></div>
              ))}
            </div>
            {p === 0 && <div className="mb-2">{c.stores.map(s => <div key={s}>{s}</div>)}</div>}
            <table className="w-full border-collapse">
              <thead>
                <tr>{cols.map(h => <th key={h} className="border border-foreground/60 px-1 py-1 text-left font-semibold bg-muted/40">{h}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((it, i) => (
                  <tr key={i}>
                    <td className="border border-foreground/60 px-1 py-1">{offset + i + 1}</td>
                    <td className="border border-foreground/60 px-1 py-1 font-mono">{it.materialCode}</td>
                    <td className="border border-foreground/60 px-1 py-1 break-words">{it.materialDescription}</td>
                    <td className="border border-foreground/60 px-1 py-1">{it.uom}</td>
                    <td className="border border-foreground/60 px-1 py-1 text-right">{it.requiredQty}</td>
                    {c.extra.map(e => <td key={e} className="border border-foreground/60 px-1 py-1" />)}
                  </tr>
                ))}
                {last && pages.length === 1 && Array.from({ length: fillerRows }, (_, i) => (
                  <tr key={`f${i}`}>
                    <td className="border border-foreground/60 px-1 py-1 h-6">{r.items.length + i + 1}</td>
                    {cols.slice(1).map(h => <td key={h} className="border border-foreground/60" />)}
                  </tr>
                ))}
              </tbody>
            </table>
            {last && (
              <div className="slip-signatures grid gap-4 mt-12" style={{ gridTemplateColumns: `repeat(${c.signatures.length}, minmax(0,1fr))` }}>
                {c.signatures.map(s => <div key={s} className="border-t border-foreground/60 pt-1 text-center font-semibold">{s}</div>)}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
};

const MaterialSlipScreen = ({ kind }: { kind: SlipKind }) => {
  const c = CFG[kind];
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const busy = useRef(false);
  const seq = useRef(0);
  const reservationService = useMemo(() => createSapReservationService(kind), [kind]);
  const isMock = false;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy.current) return;
    setReservation(null); setWarnings([]);
    const invalid = validateReservationInput(value);
    if (invalid) { setError(invalid); return; }
    setError(null);
    busy.current = true; setLoading(true);
    const id = ++seq.current;
    try {
      const res = await reservationService.lookup(normalizeReservationNo(value));
      if (id !== seq.current) return;
      if (res.ok === false) { setError(res.message); return; }
      const check = checkSlipEligibility(kind, res.reservation);
      if (check.ok === false) { setError(check.message); return; }
      setWarnings(check.warnings);
      setReservation(res.reservation);
    } catch {
      if (id === seq.current) setError('The reservation could not be retrieved. Try again later.');
    } finally {
      busy.current = false; setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <style>{`${cleanDocumentPrintCss('.slip-print')} @media print {
        body * { visibility: hidden !important; }
        .slip-print, .slip-print * { visibility: visible !important; }
        .slip-print { position: absolute; left: 0; top: 0; width: 100%; }
        .slip-page { break-after: page; border-color: #000 !important; margin: 0 !important; }
        .slip-page:last-child { break-after: auto; }
        .slip-page tr, .slip-signatures { break-inside: avoid; }
        .slip-page thead { display: table-header-group; }
        .no-print { display: none !important; }
      }`}</style>

      <div className="no-print flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{c.heading}</h1>
          <p className="text-sm text-muted-foreground">Enter a reservation to preview and print</p>
        </div>
        <div className="flex gap-2">
          {isMock && <Badge variant="destructive" className="gap-1"><FlaskConical className="h-3 w-3" />Demo data — not live SAP</Badge>}
          <Badge variant="secondary" className="font-mono">T-Code: ZPMMRN</Badge>
        </div>
      </div>

      <Card className="glass-card no-print">
        <CardContent className="p-6">
          <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="rsnum">Reservation No.</Label>
              <Input id="rsnum" inputMode="numeric" value={value} onChange={e => setValue(e.target.value)} placeholder="Enter reservation number" disabled={loading} />
            </div>
            <Button type="submit" disabled={loading}>
              {loading ? <RingSpinner className="h-4 w-4 " /> : <Search className="h-4 w-4" />} Print Form
            </Button>
          </form>
        </CardContent>
      </Card>

      {error && <Alert variant="destructive" className="no-print"><AlertTriangle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription></Alert>}
      {warnings.length > 0 && <Alert className="no-print"><AlertTriangle className="h-4 w-4" /><AlertDescription>{warnings.join(' ')}</AlertDescription></Alert>}

      {reservation && (
        <>
          <div className="no-print flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {kind === 'issue'
                ? 'Issued Qty, SAP DOC NO and Remarks are left blank — data source awaiting business/API confirmation.'
                : 'Received Qty, MRIS NO/Date, SAP DOC NO and Remarks are left blank — data source awaiting business/API confirmation.'}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setReservation(null)}><ArrowLeft className="h-4 w-4" />Back</Button>
              <Button variant="teal" onClick={() => window.print()}><Printer className="h-4 w-4" />Print</Button>
            </div>
          </div>
          <div className="slip-print overflow-x-auto">
            {isMock && <div className="no-print mb-2 text-center text-xs font-semibold text-destructive">DEMO PREVIEW — MOCK DATA</div>}
            <SlipDocument kind={kind} r={reservation} />
          </div>
        </>
      )}
    </div>
  );
};

export default MaterialSlipScreen;

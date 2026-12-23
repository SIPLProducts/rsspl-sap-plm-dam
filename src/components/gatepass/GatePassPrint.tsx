import { hasMaterialData } from '@/components/shared/materialRowPresentation';
import { cleanDocumentPrintCss } from '@/components/shared/CleanDocumentPrintStyles';
import { getRlLetterAddress } from '@/components/shared/RlLetterHeader';
import { SapDocumentPeople } from '@/components/shared/SapDocumentPeople';
import type { GatePassHeader } from '@/lib/sapGatePass';
import { formatSapDocumentDate } from '@/lib/gatePassSapDetails';
import { STAGES, gatePassTitle, hasReturnDate, type ApprovalHistory, type GatePassForm, type GatePassKind, type GatePassRow } from '@/lib/gatePass';

const fmt = formatSapDocumentDate;

/** Shared display/print document; only Returnable passes show an expected return date. */
const GatePassPrint = ({ kind, form, rows, history, details }: { kind: GatePassKind; form: GatePassForm; rows: GatePassRow[]; history: ApprovalHistory; details?: GatePassHeader }) => {
  const a = getRlLetterAddress(form.plant);
  const lines = rows.filter(hasMaterialData);
  const cell = 'border border-foreground/60 px-2 py-1';
  return (
    <div className="gate-pass-print mx-auto max-w-3xl rounded-md border bg-background p-6 text-foreground text-[11px] print:max-w-none print:border-0 print:p-0">
      <style>{cleanDocumentPrintCss('.gate-pass-print')}</style>
      <style>{`
        @media screen and (min-width: 640px), print {
          .gate-pass-print .gate-pass-people > div { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); }
        }
        @media print {
        .gate-pass-print { display: flex; flex-direction: column; min-height: 296mm; font-size: 14px; line-height: 1.625; }
        .gate-pass-print > * { flex-shrink: 0; }
        .gate-pass-print .gate-pass-signatures { margin-top: auto; break-inside: avoid; }
        .gate-pass-print .gate-pass-company { font-size: 16px; }
        .gate-pass-print .gate-pass-address { font-size: 12px; }
        .gate-pass-print h1 { font-size: 14px; }
        .gate-pass-print table { font-size: 14px; }
      }`}</style>
      <div className="flex items-center gap-3 border-b pb-2">
        <img src="/renvion-logo.png" alt="Renvion" className="h-10 w-auto" />
        {a && <div className="flex-1 text-center"><div className="gate-pass-company text-sm font-bold">{a.company}</div><div className="gate-pass-address">{a.address}</div></div>}
      </div>
      <h1 className="my-2 text-center text-base font-bold">{gatePassTitle(kind)}</h1>
      <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-x-6 gap-y-3 px-2 py-2">
        <div>Plant: {form.plant}</div><div>Date: {fmt(form.date)}</div>
        <div>Plant Name: {form.plantName}</div><div>Gate Pass No: {form.gpNo}</div>
        <div>Department: {form.department}</div><div>Reference Doc No.: {form.rlNo}</div>
        <div>Maintenance Order No: {form.order}</div><div>Purchase Order No: {form.po}</div>
        <div className="col-span-2">Vehicle No: {form.vehicle}</div>
        <div className="col-span-2">Purpose: {form.purpose}</div>
        <div className="col-span-2">Sending To: {form.address || details?.address}</div>
      </div>
      <p className="my-2">To carry following materials{hasReturnDate(kind) && <>&nbsp; EXPECTED DATE OF RETURN : {fmt(form.returnDate) || fmt(details?.returnDate)}</>}</p>
      <table className="w-full border-collapse">
        <thead><tr>{['S.No', 'Material Code', 'Material Description', 'Material Condition', 'UOM', 'Qty.', 'Remarks'].map(h => <th key={h} className={cell}>{h}</th>)}</tr></thead>
        <tbody>{lines.map((r, i) => (
          <tr key={i}><td className={cell}>{i + 1}</td><td className={cell}>{r?.code}</td><td className={cell}>{r?.desc}</td><td className={cell}>{r?.materialType || ''}</td><td className={cell}>{r?.uom}</td><td className={cell}>{r?.qty}</td><td className={cell}>{r?.remarks}</td></tr>
        ))}</tbody>
      </table>
      {details && <div className="gate-pass-people mt-4"><SapDocumentPeople details={details} requesterNameSource="preparedBy" hideHodUserAndRemarks /></div>}
      <table className="gate-pass-signatures w-full border-collapse"><tbody><tr>
        {[...STAGES.map((s, i) => ({ label: s.label, name: history[s.key].name || [details?.gpLevel1Name, details?.gpLevel2Name, details?.gpLevel3Name][i] || '', date: fmt(history[s.key].date) || fmt([details?.gpLevel1Date, details?.gpLevel2Date, details?.gpLevel3Date][i]) })), { label: 'Receiver', name: '', date: '' }].map(s => (
          <td key={s.label} className={`${cell} h-20 align-top`}><div className="font-semibold">{s.label}</div><div className="mt-6">Name: {s.name}</div><div>Date: {s.date}</div></td>
        ))}
      </tr></tbody></table>
    </div>
  );
};

export default GatePassPrint;

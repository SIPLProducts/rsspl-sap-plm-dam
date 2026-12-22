import { AddMaterialRowButton } from '@/components/shared/AddMaterialRowButton';
import { hasMaterialData } from '@/components/shared/materialRowPresentation';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { OptionF4Input } from '@/components/shared/OptionF4Input';
import type { GatePassApproval, GatePassHeader } from '@/lib/sapGatePass';
import { SapDocumentPeople } from '@/components/shared/SapDocumentPeople';
import { formatSapDocumentDate } from '@/lib/gatePassSapDetails';
import { GatePassDateInput } from './GatePassDateInput';
import { DEPARTMENTS, UOMS, FIELD_LIMITS, emptyRow, STAGES, gatePassTitle, hasReturnDate, type ApprovalHistory, type GatePassForm as Form, type GatePassKind, type GatePassRow } from '@/lib/gatePass';

interface Props {
  kind: GatePassKind; form: Form; rows: GatePassRow[]; history: ApprovalHistory;
  details?: GatePassHeader;
  readOnly?: boolean; showGpNo?: boolean; showItemDetails?: boolean; remarksOnly?: boolean; approvals?: GatePassApproval[]; status?: string;
  onForm?: (f: Form) => void; onRows?: (r: GatePassRow[]) => void;
}

const decisionBadge = (d: string) => d === 'approved' ? <Badge>Approved</Badge> : d === 'rejected' ? <Badge variant="destructive">Rejected</Badge> : <Badge variant="secondary">Pending</Badge>;

const GatePassFormView = ({ kind, form, rows, history, details, readOnly, showGpNo, showItemDetails, remarksOnly, approvals, status, onForm, onRows }: Props) => {
  const ro = readOnly || remarksOnly;
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onForm?.({ ...form, [k]: e.target.value });
  const setRow = (i: number, k: keyof GatePassRow, v: string) => onRows?.(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const field = (label: string, k: keyof Form, opts: { locked?: boolean; max?: number; type?: string } = {}) => (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      {opts.type === 'date' ? <GatePassDateInput label={label} value={form[k]} onChange={value => onForm?.({ ...form, [k]: value })} disabled={ro || opts.locked} /> : <Input type={opts.type || 'text'} value={form[k]} onChange={set(k)} maxLength={opts.max} disabled={ro || opts.locked} className="h-8" />}
    </div>
  );
  return (
    <div className="space-y-4 rounded-xl border bg-card p-4">
      <h2 className="text-center text-lg font-bold">{gatePassTitle(kind)}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {showGpNo && field('Gate Pass No.', 'gpNo', { locked: true, max: 10 })}
        {field('Plant Name', 'plantName', { locked: true })}
        {field('Date', 'date', { locked: true, type: 'date' })}
        {field('Plant Code', 'plant', { locked: true })}
        {field(`${kind}-RL No.`, 'rlNo', { locked: true, max: 10 })}
        <div className="space-y-1">
          <Label className="text-xs">Department</Label>
          <OptionF4Input className="h-8" allowCustom disabled={ro} value={form.department} onChange={v => onForm?.({ ...form, department: v })}
            options={[...new Set([form.department, ...DEPARTMENTS].filter(Boolean))].map(d => ({ value: d }))} />
        </div>
        {field('Maintenance Order', 'order')}
        {field('Sending To', 'address', { max: FIELD_LIMITS.address })}
        {field('Purchase Order', 'po')}
        {field('Vehicle No.', 'vehicle', { max: FIELD_LIMITS.vehicle })}
        {field('Purpose', 'purpose', { max: FIELD_LIMITS.purpose })}
        {hasReturnDate(kind) && field('Expected Date of Return', 'returnDate', { type: 'date' })}
      </div>
      <p className="text-sm font-medium">To carry following materials</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b text-left text-xs text-muted-foreground">
            <th className="p-1 w-10">S.No.</th><th className="p-1">Material Code</th><th className="p-1">Material Description</th>
            {showItemDetails && <th className="p-1 min-w-36 print:hidden">Equipment No.</th>}<th className="p-1 min-w-36">Material Condition</th>
            <th className="p-1 w-20">UOM</th><th className="p-1 w-20">Qty.</th><th className="p-1">Remarks</th>
          </tr></thead>
          <tbody>{rows.map((r, i) => ro && !hasMaterialData(r) ? null : (
            <tr key={i} className={`border-b ${hasMaterialData(r) ? '' : 'print:hidden'}`}>
              <td className="p-1 text-center">{i + 1}</td>
              {(['code', 'desc', ...(showItemDetails ? ['equipmentNo'] as const : []), 'materialType', 'uom', 'qty', 'remarks'] as const).map(k => (
                <td key={k} className={`p-1${k === 'equipmentNo' ? ' print:hidden' : ''}`}>{k === 'uom' && !ro ? <OptionF4Input className="h-8" allowCustom value={r.uom} onChange={v => setRow(i, 'uom', v)} options={UOMS.map(u => ({ value: u }))} /> : <Input value={r[k] ?? ''} aria-label={k === 'equipmentNo' ? `Equipment No. row ${i + 1}` : k === 'materialType' ? `Material Condition row ${i + 1}` : undefined} onChange={e => setRow(i, k, e.target.value)} disabled={k === 'equipmentNo' || k === 'materialType' || (k === 'remarks' ? readOnly : ro)}
                  maxLength={k === 'qty' ? FIELD_LIMITS.qty : k === 'remarks' ? FIELD_LIMITS.remarks : k === 'uom' ? FIELD_LIMITS.uom : undefined} className="h-8" />}</td>
              ))}
            </tr>
          ))}</tbody>
        </table>
        {!ro && onRows && <AddMaterialRowButton onClick={() => onRows([...rows, emptyRow()])} />}
      </div>
      <div className="max-w-xs">{field('Prepared By', 'preparedBy', { max: FIELD_LIMITS.preparedBy })}</div>
      {details && <SapDocumentPeople details={details} showPreparedBy={false} />}
      {status && <p className="text-sm">Gate Pass Status: <Badge variant="secondary">{status}</Badge></p>}
      {!!approvals?.length && (
        <table className="w-full text-sm"><thead><tr className="border-b text-left text-xs text-muted-foreground"><th className="p-1">Level</th><th className="p-1">Code</th><th className="p-1">Description</th><th className="p-1">Approver</th></tr></thead>
          <tbody>{approvals.map(a => <tr key={a.level + a.code} className="border-b"><td className="p-1">{a.level}</td><td className="p-1">{a.code}</td><td className="p-1">{a.desc}</td><td className="p-1">{a.approver}</td></tr>)}</tbody></table>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        {STAGES.map(s => (
          <div key={s.key} className="rounded-lg border p-3 text-sm">
            <div className="mb-2 flex items-center justify-between font-semibold">{s.label}{decisionBadge(history[s.key].decision)}</div>
            <div>Name: {history[s.key].name || '—'}</div>
            <div>Date: {formatSapDocumentDate(history[s.key].date) || '—'}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default GatePassFormView;

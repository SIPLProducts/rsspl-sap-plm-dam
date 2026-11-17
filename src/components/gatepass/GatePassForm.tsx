import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { DEPARTMENTS, FIELD_LIMITS, STAGES, gatePassTitle, hasReturnDate, type ApprovalHistory, type GatePassForm as Form, type GatePassKind, type GatePassRow } from '@/lib/gatePass';

interface Props {
  kind: GatePassKind; form: Form; rows: GatePassRow[]; history: ApprovalHistory;
  readOnly?: boolean; showGpNo?: boolean;
  onForm?: (f: Form) => void; onRows?: (r: GatePassRow[]) => void;
}

const decisionBadge = (d: string) => d === 'approved' ? <Badge>Approved</Badge> : d === 'rejected' ? <Badge variant="destructive">Rejected</Badge> : <Badge variant="secondary">Pending</Badge>;

const GatePassFormView = ({ kind, form, rows, history, readOnly, showGpNo, onForm, onRows }: Props) => {
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onForm?.({ ...form, [k]: e.target.value });
  const setRow = (i: number, k: keyof GatePassRow, v: string) => onRows?.(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const field = (label: string, k: keyof Form, opts: { locked?: boolean; max?: number; type?: string } = {}) => (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input type={opts.type || 'text'} value={form[k]} onChange={set(k)} maxLength={opts.max} disabled={readOnly || opts.locked} className="h-8" />
    </div>
  );
  return (
    <div className="space-y-4 rounded-xl border bg-card p-4">
      <h2 className="text-center text-lg font-bold">{gatePassTitle(kind)}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {showGpNo && field('Gate Pass No.', 'gpNo', { locked: true })}
        {field('Plant Name', 'plantName', { locked: true })}
        {field('Date', 'date', { locked: true, type: 'date' })}
        {field('Plant Code', 'plant', { locked: true })}
        {field(`${kind}-RL No.`, 'rlNo', { locked: true })}
        <div className="space-y-1">
          <Label className="text-xs">Department</Label>
          <select value={form.department} onChange={set('department')} disabled={readOnly} className="h-8 w-full rounded-md border bg-background px-2 text-sm">
            <option value="">Select</option>
            {[...new Set([form.department, ...DEPARTMENTS].filter(Boolean))].map(d => <option key={d}>{d}</option>)}
          </select>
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
            <th className="p-1 w-10">S.No.</th><th className="p-1">Material Code</th><th className="p-1">Material Description</th><th className="p-1 w-20">UOM</th><th className="p-1 w-20">Qty.</th><th className="p-1">Remarks</th>
          </tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={i} className="border-b">
              <td className="p-1 text-center">{i + 1}</td>
              {(['code', 'desc', 'uom', 'qty', 'remarks'] as const).map(k => (
                <td key={k} className="p-1"><Input value={r[k]} onChange={e => setRow(i, k, e.target.value)} disabled={readOnly}
                  maxLength={k === 'qty' ? FIELD_LIMITS.qty : k === 'remarks' ? FIELD_LIMITS.remarks : k === 'uom' ? FIELD_LIMITS.uom : undefined} className="h-8" /></td>
              ))}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="max-w-xs">{field('Prepared By', 'preparedBy', { max: FIELD_LIMITS.preparedBy })}</div>
      <div className="grid gap-3 sm:grid-cols-3">
        {STAGES.map(s => (
          <div key={s.key} className="rounded-lg border p-3 text-sm">
            <div className="mb-2 flex items-center justify-between font-semibold">{s.label}{decisionBadge(history[s.key].decision)}</div>
            <div>Name: {history[s.key].name || '—'}</div>
            <div>Date: {history[s.key].date || '—'}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default GatePassFormView;

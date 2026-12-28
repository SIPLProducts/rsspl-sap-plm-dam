import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react';
import { lineDateToInput, inputToLineDate } from '@/lib/orderConfirmationLines';
import { CONFIRMATION_SLOTS, TOTAL_SLOTS, presentSlots, resolveKey, slotText, type DetailSlot } from '@/lib/orderConfirmationDetailLayout';
import OrderConfirmationTimeInput, { confirmationStampValues } from './OrderConfirmationTimeInput';
import { useState } from 'react';
import { SapF4PickerButton } from '@/components/shared/SapF4PickerButton';

function ConfirmationUnitInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  return <div className="flex shrink-0 items-center gap-1" onKeyDown={event => {
    if (event.key === 'F4') { event.preventDefault(); event.stopPropagation(); setOpen(true); }
  }}>
    <Input aria-label={label} className="h-8 w-20 text-sm" value={value} onChange={event => onChange(event.target.value)} />
    <SapF4PickerButton field="units" label={label} open={open} onOpenChange={setOpen} onSelect={onChange} />
  </div>;
}

type Row = Record<string, unknown>;
const fieldLabelClass = 'rounded-sm bg-primary/5 px-1 py-0.5 text-foreground';
interface Props {
  open: boolean; onOpenChange: (v: boolean) => void;
  lines: Row[]; index: number; onIndexChange: (i: number) => void;
  order: string; orderText?: string; systemStatus?: string;
  onChange: (index: number, key: string, value: string) => void;
  onStampChange?: (index: number, values: Record<string, string>) => void;
}

export default function OrderConfirmationActualDataDialog({ open, onOpenChange, lines, index, onIndexChange, order, orderText, systemStatus, onChange, onStampChange }: Props) {
  const row = lines[index];
  const set = (key: string, v: string) => onChange(index, key, v);
  const box = (key: string | undefined, ro: boolean, kind: DetailSlot['kind'] = 'text', cls = '', label?: string) => {
    if (!key) return null;
    const v = slotText(row, key);
    if (kind === 'flag') return <Checkbox disabled={ro} checked={v.toUpperCase() === 'X'} onCheckedChange={c => set(key, c === true ? 'X' : '')} />;
    if (kind === 'date') {
      const sapZeroForecastEnd = key === 'FORECAST_END_DATE' && v === '0000-00-00';
      return <Input type={sapZeroForecastEnd ? 'text' : 'date'} aria-label={label} disabled={ro} className={`h-8 w-40 text-sm ${cls}`} value={sapZeroForecastEnd ? v : lineDateToInput(v)} onChange={e => set(key, inputToLineDate(e.target.value, row?.[key]))} />;
    }
    return <Input disabled={ro} className={`h-8 text-sm ${cls}`} value={v} onChange={e => set(key, e.target.value)} />;
  };
  const renderSlot = (s: DetailSlot) => {
    const ro = !!s.readOnly;
    const unit = resolveKey(row, s.unitKeys); const time = resolveKey(row, s.timeKeys);
    const editableUnit = !!unit && !ro && ['work', 'rem', 'dur'].includes(s.id);
    return (
      <div key={s.id} className={`grid items-center gap-2 ${s.kind === 'flag' ? 'grid-cols-[1rem_1fr]' : 'grid-cols-[9rem_1fr]'}`}>
        {s.kind === 'flag' ? <>{box(resolveKey(row, s.keys), ro, 'flag')}<span className={`text-xs ${fieldLabelClass}`}>{s.label}</span></> : <>
          <span className={`text-xs ${fieldLabelClass}`}>{s.label}</span>
          <div className={`flex min-w-0 items-center gap-1.5 ${time && ['start', 'finish', 'fcend'].includes(s.id) ? 'flex-wrap' : ''}`}>{box(resolveKey(row, s.keys), ro, s.kind, editableUnit ? 'min-w-0 flex-1' : '', s.label)}{time && (['start', 'finish', 'fcend'].includes(s.id)
            ? <OrderConfirmationTimeInput label={`${s.label} Time`} disabled={ro} value={slotText(row, time)} onChange={v => set(time, v)} onNow={now => {
              const values = confirmationStampValues(row, time, now);
              if (onStampChange) onStampChange(index, values);
              else Object.entries(values).forEach(([key, value]) => set(key, value));
            }} />
            : <Input disabled={ro} className="h-8 w-28 text-sm" value={slotText(row, time)} onChange={e => set(time, e.target.value)} />)}{unit && (editableUnit
              ? <ConfirmationUnitInput key={`${index}-${unit}`} label={`${s.label} Unit`} value={slotText(row, unit)} onChange={value => set(unit, value)} />
              : <Input disabled={ro} className="h-8 w-20 text-sm" value={slotText(row, unit)} onChange={e => set(unit, e.target.value)} />)}</div>
        </>}
      </div>
    );
  };
  const section = (title: string, body: React.ReactNode) => (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className="border-b border-border bg-muted/50 px-3 py-1.5 text-sm font-semibold">{title}</div>
      <div className="grid grid-cols-1 gap-x-6 gap-y-2 p-3 md:grid-cols-2">{body}</div>
    </div>
  );
  const op = slotText(row, resolveKey(row, ['OPERATION', 'ACTIVITY', 'VORNR']));
  const opText = slotText(row, resolveKey(row, ['OPERATION_SHORT_TEXT', 'LTXA1']));
  const last = lines.length - 1;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader><DialogTitle>Enter PM Order Confirmation: Actual Data</DialogTitle></DialogHeader>
        {row ? <div className="space-y-3">
          <div className="flex items-center gap-1">
            <Button size="icon" variant="outline" aria-label="First line" disabled={index <= 0} onClick={() => onIndexChange(0)}><ChevronFirst className="h-4 w-4" /></Button>
            <Button size="icon" variant="outline" aria-label="Previous line" disabled={index <= 0} onClick={() => onIndexChange(index - 1)}><ChevronLeft className="h-4 w-4" /></Button>
            <Button size="icon" variant="outline" aria-label="Next line" disabled={index >= last} onClick={() => onIndexChange(index + 1)}><ChevronRight className="h-4 w-4" /></Button>
            <Button size="icon" variant="outline" aria-label="Last line" disabled={index >= last} onClick={() => onIndexChange(last)}><ChevronLast className="h-4 w-4" /></Button>
            <span className="ml-2 text-xs text-muted-foreground">Line {index + 1} of {lines.length}</span>
          </div>
          <div className="grid grid-cols-[9rem_1fr] gap-y-1 text-sm">
            <span className={fieldLabelClass}>Order</span><span><span className="font-mono font-semibold">{order}</span>{orderText ? <span className="ml-2">{orderText}</span> : null}</span>
            <span className={fieldLabelClass}>Oper./Act.</span><span><span className="font-mono">{op}</span>{opText ? <span className="ml-2">{opText}</span> : null}</span>
            <span className={fieldLabelClass}>System Status</span><span>{systemStatus || slotText(row, 'SYSTEM_STATUS')}</span>
          </div>
          {section('Confirmation Data', presentSlots(row, CONFIRMATION_SLOTS).filter(s => s.id !== 'acct' && s.id !== 'reason').map(renderSlot))}
          {presentSlots(row, TOTAL_SLOTS).length > 0 && section('Total Confirmation Data', presentSlots(row, TOTAL_SLOTS).map(renderSlot))}
          <div className="flex justify-end"><Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button></div>
        </div> : <p className="text-sm text-muted-foreground">Select a line first.</p>}
      </DialogContent>
    </Dialog>
  );
}

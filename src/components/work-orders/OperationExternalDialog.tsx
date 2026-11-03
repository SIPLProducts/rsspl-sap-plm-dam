import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { pickByAliases } from '@/components/work-orders/workOrderPresentation';

/** SAP aliases for every popup box; values are screen-only drafts and never extend the write template. */
export const EXTERNAL_FIELD_ALIASES: Record<string, string[]> = {
  SORTL: ['SORTL'], PREIS: ['PREIS', 'PRICE'], WAERS: ['WAERS', 'CURRENCY'], PEINH: ['PEINH'],
  MATKL: ['MATKL'], SAKTO: ['SAKTO', 'COST_ELEMENT'], EKGRP: ['EKGRP'], EKORG: ['EKORG'],
  LIFNR: ['LIFNR', 'VENDOR'], KONNR: ['KONNR'], KTPNR: ['KTPNR'], INFNR: ['INFNR'],
  WEMPF: ['WEMPF'], ABLAD: ['ABLAD'], AFNAM: ['AFNAM'], BEDNR: ['BEDNR'], PLIFZ: ['PLIFZ'],
  LOSVG: ['LOSVG', 'SUBCONTRACTING'], FRAMEORDER: ['FRAMEORDER', 'KONNR_FW'], FRAMEITEM: ['FRAMEITEM', 'KTPNR_FW'],
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  readOnly?: boolean;
  shortText: string;
  quantity: string;
  unit: string;
  sapRow?: Record<string, unknown>;
  drafts: Record<string, string>;
  onConfirm: (shortText: string, values: Record<string, string>) => void;
};

export function OperationExternalDialog({ open, onOpenChange, title, readOnly, shortText, quantity, unit, sapRow, drafts, onConfirm }: Props) {
  const initial = () => Object.fromEntries(Object.entries(EXTERNAL_FIELD_ALIASES).map(([key, aliases]) => {
    const live = pickByAliases(sapRow, aliases);
    return [key, drafts[key] ?? (live === undefined || live === null ? '' : String(live))];
  }));
  const [text, setText] = useState(shortText);
  const [values, setValues] = useState<Record<string, string>>(initial);
  useEffect(() => { if (open) { setText(shortText); setValues(initial()); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const box = (key: string, w = 'w-36') => <Input aria-label={key} value={values[key] ?? ''} readOnly={readOnly} onChange={e => setValues(p => ({ ...p, [key]: e.target.value }))} className={`h-6 ${w} px-1.5 text-xs`} />;
  const row = (label: string, content: React.ReactNode) => <><span className="text-xs text-foreground">{label}</span><div className="flex items-center gap-1.5">{content}</div></>;
  const sep = <span className="text-xs text-muted-foreground">/</span>;
  const lossFlag = /^(x|true|1)$/i.test(values.LOSVG || '');

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="op-external-dialog max-w-3xl gap-0 overflow-hidden p-0 [&>button]:hidden">
      <div className="flex items-center justify-between bg-primary px-3 py-1.5 text-primary-foreground">
        <DialogTitle className="text-xs font-semibold">{title}</DialogTitle>
        <button type="button" aria-label="Close" onClick={() => onOpenChange(false)} className="rounded p-0.5 hover:bg-primary-foreground/20"><X className="h-3.5 w-3.5" /></button>
      </div>
      <div className="space-y-2 p-3">
        <div className="grid grid-cols-[130px_1fr] items-center gap-2">
          <label htmlFor="op-ext-text" className="text-xs font-medium text-primary">Opr. short text</label>
          <Input id="op-ext-text" value={text} readOnly={readOnly} onChange={e => setText(e.target.value)} className="h-6 max-w-md px-1.5 text-xs" />
        </div>
        <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
          <div className="grid grid-cols-[130px_1fr] items-center gap-x-2 gap-y-1.5">
            {row('Operation qty', <><Input aria-label="Operation qty" value={quantity} readOnly className="h-6 w-36 bg-muted/40 px-1.5 text-xs" /><Input aria-label="Operation unit" value={unit} readOnly className="h-6 w-14 bg-muted/40 px-1.5 text-xs" /></>)}
            {row('Price', <>{box('PREIS')}{box('WAERS', 'w-14')}</>)}
            {row('Material Group', box('MATKL', 'w-24'))}
            {row('Purch. Group', <>{box('EKGRP', 'w-12')}{sep}{box('EKORG', 'w-16')}</>)}
            {row('Agreement', <>{box('KONNR', 'w-28')}{sep}{box('KTPNR', 'w-16')}</>)}
            {row('Recipient', box('WEMPF'))}
            {row('Requisitioner', box('AFNAM'))}
            {row('Pl. Deliv. Time', <>{box('PLIFZ', 'w-12')}<label className="ml-2 flex items-center gap-1 text-xs text-muted-foreground"><Checkbox checked={lossFlag} disabled={readOnly} onCheckedChange={c => setValues(p => ({ ...p, LOSVG: c ? 'X' : '' }))} className="h-3.5 w-3.5" />Subcontr.</label></>)}
          </div>
          <div className="grid grid-cols-[120px_1fr] items-center gap-x-2 gap-y-1.5">
            {row('Sort Term', box('SORTL'))}
            {row('per', box('PEINH', 'w-20'))}
            {row('Cost Element', box('SAKTO'))}
            {row('Vendor', box('LIFNR'))}
            {row('Info record', box('INFNR'))}
            {row('Unloading Point', box('ABLAD', 'w-56'))}
            {row('Tracking Number', box('BEDNR'))}
            {row('FW Order', <>{box('FRAMEORDER', 'w-28')}{sep}{box('FRAMEITEM', 'w-16')}</>)}
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-1.5 border-t border-border bg-muted/40 px-3 py-2">
        {!readOnly && <button type="button" aria-label="OK" onClick={() => { onConfirm(text, values); onOpenChange(false); }} className="rounded border border-border bg-background p-1 text-success hover:bg-muted"><Check className="h-4 w-4" /></button>}
        <button type="button" aria-label="Cancel" onClick={() => onOpenChange(false)} className="rounded border border-border bg-background p-1 text-destructive hover:bg-muted"><X className="h-4 w-4" /></button>
      </div>
    </DialogContent>
  </Dialog>;
}

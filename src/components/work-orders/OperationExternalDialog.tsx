import { withServiceLineNumbers } from '@/lib/workOrderServiceFields';
import { servicesTotal, withNetValue } from '@/lib/workOrderServiceTotals';
import { useEffect, useRef, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { SapF4PickerButton, workOrderF4Label } from '@/components/shared/SapF4PickerButton';
import { pickByAliases } from '@/components/work-orders/workOrderPresentation';
import { COMPONENT_PURCHASING_FIELDS } from '@/lib/workOrderComponentPurchasing';

/** SAP aliases for every popup box; values are screen-only drafts and never extend the write template. */
export const EXTERNAL_FIELD_ALIASES: Record<string, string[]> = {
  SORTL: ['SORTL'], PREIS: ['PREIS', 'PRICE'], WAERS: ['WAERS', 'CURRENCY'], PEINH: ['PEINH', 'PRICE_UNIT'],
  MATKL: ['MATKL', 'MATL_GROUP'], SAKTO: ['SAKTO', 'COST_ELEMENT', 'GL_ACCOUNT'], EKGRP: ['EKGRP', 'PUR_GROUP'], EKORG: ['EKORG', 'PURCH_ORG'],
  LIFNR: ['LIFNR', 'VENDOR'], KONNR: ['KONNR'], KTPNR: ['KTPNR'], INFNR: ['INFNR'],
  WEMPF: ['WEMPF'], ABLAD: ['ABLAD'], AFNAM: ['AFNAM', 'PREQ_NAME'], BEDNR: ['BEDNR', 'TRACKINGNO'], PLIFZ: ['PLIFZ'],
  LOSVG: ['LOSVG', 'SUBCONTRACTING'], FRAMEORDER: ['FRAMEORDER', 'KONNR_FW'], FRAMEITEM: ['FRAMEITEM', 'KTPNR_FW'],
};

type ServiceRow = Record<string, string>;
export const SERVICE_COLUMNS: { key: string; label: string; aliases: string[] }[] = [
  { key: 'LINE', label: 'Line', aliases: ['SRV_LINE'] },
  { key: 'SRVPOS', label: 'Service No.', aliases: ['SRVPOS', 'SERVICE_NO'] },
  { key: 'KTEXT1', label: 'Short Text', aliases: ['KTEXT1', 'SHORT_TEXT'] },
  { key: 'MENGE', label: 'Quantity', aliases: ['MENGE', 'QUANTITY'] },
  { key: 'MEINS', label: 'Unit', aliases: ['MEINS', 'UNIT', 'UOM'] },
  { key: 'BRTWR', label: 'Gross Price', aliases: ['BRTWR', 'GROSS_PRICE'] },
  { key: 'WAERS', label: 'Currency', aliases: ['WAERS', 'CURRENCY'] },
  { key: 'SAKTO', label: 'Cost Element', aliases: ['SAKTO', 'COST_ELEMENT', 'GL_ACCOUNT'] },
  { key: 'NETWR', label: 'Net Value', aliases: ['NETWR', 'NET_VALUE'] },
  { key: 'TAXTARIFFCODE', label: 'Tax Tariff Code', aliases: ['TAXTARIFFCODE', 'TAX_TARIFF_CODE', 'TAX_TARIF'] },
];

const stripZeros = (v: unknown) => String(v ?? '').trim().replace(/^0+(?=.)/, '');
/** Top-level reply SERVICES rows belonging to one operation (ACTIVITY compared without leading zeros). */
export function servicesForOperation(reply: Record<string, unknown> | undefined, operation: string): Record<string, unknown>[] {
  const list = reply && pickByAliases(reply, ['SERVICES', 'ESLL']);
  if (!Array.isArray(list)) return [];
  return list.filter(r => r && typeof r === 'object' && stripZeros(pickByAliases(r as Record<string, unknown>, ['ACTIVITY', 'VORNR'])) === stripZeros(operation)) as Record<string, unknown>[];
}

export const DEFAULT_CURRENCY = 'INR';
/** Blank currency on editable rows defaults to INR; SAP-returned currencies are kept. */
export const withDefaultCurrency = (rows: ServiceRow[]): ServiceRow[] => rows.map(r => String(r.WAERS ?? '').trim() ? r : { ...r, WAERS: DEFAULT_CURRENCY });

/** Blank Operation Qty on editable popups defaults to 1; existing quantities are kept. */
export const defaultOperationQty = (v: string | undefined) => String(v ?? '').trim() ? String(v) : '1';

export function parseServices(draft: string | undefined, sapRow?: Record<string, unknown>, sapServices?: Record<string, unknown>[]): ServiceRow[] {
  if (draft) { try { const v = JSON.parse(draft); if (Array.isArray(v) && v.length) return withServiceLineNumbers(v); } catch { /* ignore */ } }
  const nested = sapRow && (pickByAliases(sapRow, ['SERVICES', 'ESLL']) as unknown);
  const live = sapServices && sapServices.length ? sapServices : nested;
  if (Array.isArray(live) && live.length) return withServiceLineNumbers(live.map(r => Object.fromEntries(SERVICE_COLUMNS.filter(c => c.aliases.length).map(c => {
    const v = pickByAliases(r as Record<string, unknown>, c.aliases); return [c.key, v == null ? '' : String(v)];
  }))));
  return withServiceLineNumbers([{}]);
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  readOnly?: boolean;
  shortText: string;
  quantity: string;
  unit: string;
  sapRow?: Record<string, unknown>;
  sapServices?: Record<string, unknown>[];
  drafts: Record<string, string>;
  onConfirm: (shortText: string, values: Record<string, string>) => void;
  hideServices?: boolean;
  componentFetchValues?: Record<string, string>;
  onServiceLookup?: (row: { SERVICE_NUMBER: string; QUANTITY: string }) => Promise<Record<string, string> | null>;
};

/** First alias with a non-blank value (empty SAP keys never hide a filled alternative). */
export const pickFilled = (row: Record<string, unknown> | undefined, aliases: string[]): unknown => {
  for (const a of aliases) { const v = pickByAliases(row, [a]); if (v !== undefined && v !== null && String(v).trim() !== '') return v; }
  return pickByAliases(row, aliases);
};

export function OperationExternalDialog({ open, onOpenChange, title, readOnly, shortText, quantity, unit, sapRow, sapServices, drafts, onConfirm, onServiceLookup, hideServices, componentFetchValues }: Props) {
  const initial = () => ({ ...(drafts.SERVICES ? { SERVICES: drafts.SERVICES } : {}), ...Object.fromEntries(Object.entries(EXTERNAL_FIELD_ALIASES).map(([key, aliases]) => {
    const componentAliases = hideServices ? COMPONENT_PURCHASING_FIELDS.find(field => field.popup === key)?.aliases : undefined;
    let live = pickFilled(sapRow, componentAliases ? [...componentAliases] : aliases);
    if ((live == null || live === '') && key === 'MATKL') live = sapServices?.map(r => pickByAliases(r, ['MATL_GROUP'])).find(v => v != null && v !== '');
    return [key, drafts[key] ?? (live === undefined || live === null ? '' : String(live))];
  })), MENGE: drafts.MENGE ?? (quantity || String(pickByAliases(sapRow, ['OPER_QTY', 'MENGE']) ?? '')), MEINS: drafts.MEINS ?? (unit || String(pickFilled(sapRow, ['MEINS', 'EINHEIT']) ?? '')) });
  const initialValues = () => { const v: Record<string, string> = initial(); if (readOnly) return v; if (!hideServices && componentFetchValues === undefined && !String(v.WAERS ?? '').trim()) v.WAERS = DEFAULT_CURRENCY; v.MENGE = defaultOperationQty(v.MENGE); v.SERVICES = JSON.stringify(withDefaultCurrency(parseServices(v.SERVICES, sapRow, sapServices))); return v; };
  const [text, setText] = useState(shortText);
  const [values, setValues] = useState<Record<string, string>>(initialValues);
  const editedFields = useRef(new Set<string>());
  useEffect(() => { if (open) { editedFields.current.clear(); setText(shortText); setValues(initialValues()); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open || !componentFetchValues) return;
    setValues(previous => ({ ...previous, ...Object.fromEntries(Object.entries(componentFetchValues).filter(([key]) => !editedFields.current.has(key) && drafts[key] === componentFetchValues[key])) }));
  }, [open, componentFetchValues]); // eslint-disable-line react-hooks/exhaustive-deps

  const accountLabel = hideServices && !readOnly ? 'GL Account' : 'Cost Element';
  const box = (key: string, w = 'w-36') => <Input aria-label={key === 'SAKTO' && hideServices && !readOnly ? accountLabel : key} value={values[key] ?? ''} readOnly={readOnly} disabled={readOnly} title={readOnly ? (values[key] ?? '') : undefined} onChange={e => { editedFields.current.add(key); setValues(p => ({ ...p, [key]: e.target.value })); }} className={`h-6 ${w} px-1.5 text-xs${readOnly ? ' cursor-default bg-muted/40 disabled:cursor-default disabled:opacity-100' : ''}`} />;
  const row = (label: string, content: React.ReactNode) => <><span className="text-xs text-foreground">{label}</span><div className="flex items-center gap-1.5">{content}</div></>;
  const sep = <span className="text-xs text-muted-foreground">/</span>;
  const services = parseServices(values.SERVICES, sapRow, sapServices);
  const setServices = (next: ServiceRow[]) => setValues(p => ({ ...p, SERVICES: JSON.stringify(withServiceLineNumbers(next)), PREIS: servicesTotal(next) }));
  const updateService = (i: number, key: string, v: string) => setServices(services.map((r, j) => j !== i ? r : (key === 'MENGE' || key === 'BRTWR') ? withNetValue({ ...r, [key]: v }) : { ...r, [key]: v }));
  const lookupSeq = useRef<Record<number, number>>({});
  const lastLookup = useRef<Record<number, string>>({});
  const lookupService = async (i: number, srvOverride?: string) => {
    if (readOnly || !onServiceLookup) return;
    const line = services[i] || {};
    const srv = String(srvOverride ?? line.SRVPOS ?? '').trim();
    const qty = String(line.MENGE ?? '').trim();
    const sig = `${srv}|${qty}`;
    if (!srv || lastLookup.current[i] === sig) return;
    lastLookup.current[i] = sig;
    const seq = (lookupSeq.current[i] ?? 0) + 1;
    lookupSeq.current[i] = seq;
    const result = await onServiceLookup({ SERVICE_NUMBER: srv, QUANTITY: qty });
    if (lookupSeq.current[i] !== seq) return;
    if (!result) { lastLookup.current[i] = ''; return; }
    setValues(p => {
      const current = parseServices(p.SERVICES, sapRow, sapServices);
      if (String(current[i]?.SRVPOS ?? '').trim() !== srv) return p;
      const next = current.map((r, j) => j === i ? withNetValue({ ...r, ...result }) : r);
      lastLookup.current[i] = `${srv}|${String(next[i].MENGE ?? '').trim()}`;
      return { ...p, SERVICES: JSON.stringify(withServiceLineNumbers(next)), PREIS: servicesTotal(next) };
    });
  };

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="op-external-dialog max-w-5xl grid-cols-1 gap-0 overflow-hidden p-0 [&>button]:hidden">
      <div className="flex items-center justify-between bg-primary px-3 py-1.5 text-primary-foreground">
        <DialogTitle className="min-w-0 text-xs font-semibold">{title}</DialogTitle>
        <Button type="button" variant="ghost" size="icon" aria-label="Close services popup" title="Close" onClick={() => onOpenChange(false)} className="h-7 w-7 shrink-0 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground focus-visible:ring-primary-foreground"><X className="h-4 w-4" /></Button>
      </div>
      <div className="space-y-3 p-3">
        <div className="rounded border border-border">
          <div className="flex border-b border-border bg-muted/40 px-2 pt-1"><span className="rounded-t border border-b-0 border-border bg-background px-3 py-0.5 text-xs font-medium text-primary">External</span></div>
          <div className="grid grid-cols-1 gap-x-8 p-3 md:grid-cols-2">
            <div className="grid grid-cols-[130px_1fr] items-center gap-x-2 gap-y-1.5">
              {row(hideServices ? 'Requirement Qty' : 'Operation Qty', <>{box('MENGE')}<Input aria-label="MEINS" value={values.MEINS ?? ''} readOnly disabled title={values.MEINS ?? ''} className="h-6 w-14 px-1.5 text-xs cursor-default bg-muted disabled:cursor-default disabled:opacity-100" /></>)}
              {row('Price', <>{box('PREIS')}{box('WAERS', 'w-14')}</>)}
              {row('Per', box('PEINH', 'w-20'))}
              {row('Material Group', <>{box('MATKL', 'w-24')}{!readOnly && <SapF4PickerButton field="matkl" label={workOrderF4Label('matkl')} onSelect={v => { editedFields.current.add('MATKL'); setValues(p => ({ ...p, MATKL: v })); }} />}</>)}
              {row('Purchasing Group', <>{box('EKGRP', 'w-12')}{!readOnly && <SapF4PickerButton field="ekgrp" label={workOrderF4Label('ekgrp')} onSelect={v => { editedFields.current.add('EKGRP'); setValues(p => ({ ...p, EKGRP: v })); }} />}{sep}{box('EKORG', 'w-16')}{!readOnly && <SapF4PickerButton field="ekorg" label={workOrderF4Label('ekorg')} onSelect={v => { editedFields.current.add('EKORG'); setValues(p => ({ ...p, EKORG: v })); }} />}</>)}
              {row('Purchase Requisition', <><Input aria-label="Purchase Requisition" value={String(pickByAliases(sapRow, ['BANFN', 'PREQ_NO']) ?? '')} readOnly disabled className="h-6 w-36 cursor-default bg-muted/40 px-1.5 text-xs disabled:cursor-default disabled:opacity-100" />{sep}<Input aria-label="Requisition Item" value={String(pickByAliases(sapRow, ['BNFPO', 'PREQ_ITEM']) ?? '')} readOnly disabled className="h-6 w-16 cursor-default bg-muted/40 px-1.5 text-xs disabled:cursor-default disabled:opacity-100" /></>)}
            </div>
            <div className="grid grid-cols-[120px_1fr] items-center gap-x-2 gap-y-1.5">
              {row(accountLabel, box('SAKTO'))}
              {row('Requisitioner', box('AFNAM'))}
              {row('Tracking Number', box('BEDNR'))}
              {!hideServices && row('FW Order', <>{box('FRAMEORDER', 'w-28')}{sep}{box('FRAMEITEM', 'w-16')}</>)}
            </div>
          </div>
        </div>
        {!hideServices && <div className="rounded border border-border">
          <div className="flex border-b border-border bg-muted/40 px-2 pt-1"><span className="rounded-t border border-b-0 border-border bg-background px-3 py-0.5 text-xs font-medium text-primary">Services</span></div>
          <div className="overflow-x-auto p-2">
            <table className="w-full border-collapse text-xs">
              <thead><tr className="bg-muted/40">{SERVICE_COLUMNS.map(c => <th key={c.key} className="border border-border px-1.5 py-1 text-left font-medium">{c.label}</th>)}{!readOnly && <th className="w-6 border border-border" />}</tr></thead>
              <tbody>{services.map((r, i) => <tr key={i}>
                {SERVICE_COLUMNS.map(c => <td key={c.key} className="border border-border p-0.5">
                  {c.key === 'LINE' ? <span className="px-1">{r.LINE}</span>
                    : readOnly ? <Input aria-label={`${c.label} ${(i + 1) * 10}`} value={r[c.key] ?? ''} readOnly disabled title={String(r[c.key] ?? '')} size={Math.max(6, String(r[c.key] ?? '').length + 1)} className="h-6 w-auto min-w-16 cursor-default bg-muted/40 px-1 text-xs disabled:cursor-default disabled:opacity-100" />
                    : <div className="flex items-center gap-0.5"><Input aria-label={`${c.label} ${(i + 1) * 10}`} value={r[c.key] ?? ''} readOnly={c.key === 'NETWR'} tabIndex={c.key === 'NETWR' ? -1 : undefined} onChange={e => c.key === 'NETWR' ? undefined : updateService(i, c.key, e.target.value)} onKeyDown={c.key === 'SRVPOS' || c.key === 'MENGE' ? e => { if (e.key === 'Enter') { e.preventDefault(); void lookupService(i); } } : undefined} onBlur={c.key === 'SRVPOS' || c.key === 'MENGE' ? () => { void lookupService(i); } : undefined} className={`h-6 px-1 text-xs ${c.key === 'SRVPOS' ? 'w-28 shrink-0' : c.key === 'KTEXT1' ? 'w-56 shrink-0' : 'min-w-16'}`} />{c.key === 'SRVPOS' && <SapF4PickerButton field="asnum" label={workOrderF4Label('asnum')} onSelect={v => { updateService(i, 'SRVPOS', v); void lookupService(i, v); }} />}</div>}
                </td>)}
                {!readOnly && <td className="border border-border text-center"><button type="button" aria-label={`Remove line ${(i + 1) * 10}`} onClick={() => setServices(services.length > 1 ? services.filter((_, j) => j !== i) : [{}])} className="text-destructive"><Trash2 className="h-3 w-3" /></button></td>}
              </tr>)}</tbody>
            </table>
            {!readOnly && <div className="mt-1.5 flex justify-end text-xs"><span className="text-muted-foreground">Total Net Value:</span><span aria-label="Total net value" className="ml-2 font-semibold">{servicesTotal(services)}</span></div>}
            {!readOnly && <button type="button" onClick={() => setServices([...services, { WAERS: DEFAULT_CURRENCY }])} className="mt-1.5 flex items-center gap-1 text-xs text-primary hover:underline"><Plus className="h-3 w-3" />Add line</button>}
          </div>
        </div>}
      </div>
      <div className="flex justify-end gap-1.5 border-t border-border bg-muted/40 px-3 py-2">
        {!readOnly && <button type="button" aria-label="OK" onClick={() => { onConfirm(text, values); onOpenChange(false); }} className="rounded border border-border bg-background p-1 text-success hover:bg-muted"><Check className="h-4 w-4" /></button>}
        <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} className="h-8 gap-1.5 text-xs"><X className="h-4 w-4" />Close</Button>
      </div>
    </DialogContent>
  </Dialog>;
}

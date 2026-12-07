import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';

export function workOrderDraftType(label: string): 'text' | 'date' | 'time' | 'number' | 'checkbox' {
  if (/^(breakdown|prio\.manually chgd)$/i.test(label)) return 'checkbox';
  // Unit columns (e.g. "Duration unit") hold free text such as H, HR or MIN, never numbers only.
  if (/\bunit\b/i.test(label)) return 'text';
  if (/date|created on|changed on|bsc start|basic fin|^malf\.? ?(start|end)$|^required (start|end)$/i.test(label)) return 'date';
  if (/time/i.test(label)) return 'time';
  if (/cost|duration|dur\.|durtn|actual value/i.test(label) && !/sheet/i.test(label)) return 'number';
  return 'text';
}

export function WorkOrderDraftInput({ id, label, value, onChange, onKeyDown }: {
  id: string; label: string; value: unknown; onChange: (value: string) => void; onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
}) {
  const type = workOrderDraftType(label);
  const raw = value === undefined || value === null || typeof value === 'object' ? '' : String(value);
  if (type === 'checkbox') return <Checkbox id={id} aria-label={label} checked={/^(x|true|1)$/i.test(raw)} onCheckedChange={checked => onChange(checked === true ? 'X' : '')} />;
  const shown = type === 'date' ? raw.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3')
    : type === 'time' ? raw.replace(/^(\d{2})(\d{2})(\d{2})$/, '$1:$2:$3') : raw;
  return <Input id={id} aria-label={label} type={type} step={type === 'time' ? 1 : type === 'number' ? 'any' : undefined} value={shown} onChange={event => onChange(event.target.value)} onKeyDown={onKeyDown} />;
}
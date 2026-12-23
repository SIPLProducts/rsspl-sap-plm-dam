import { useEffect, useState, type CSSProperties, type KeyboardEventHandler } from 'react';
import { CalendarIcon, Clock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

const pad = (n: number) => String(n).padStart(2, '0');

/** yyyy-mm-dd -> DD.MM.YYYY (display only). */
export const isoToSapDate = (value: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  return m ? `${m[3]}.${m[2]}.${m[1]}` : value || '';
};
/** DD.MM.YYYY (or D.M.YYYY / DDMMYYYY) -> yyyy-mm-dd; null when invalid. */
export const sapDateToIso = (text: string): string | null => {
  const t = text.trim();
  if (!t) return '';
  const m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(t) || /^(\d{2})(\d{2})(\d{4})$/.exec(t);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return `${y}-${pad(mo)}-${pad(d)}`;
};
/** HH:MM[:SS] or HHMMSS -> HH:MM:SS; null when invalid. */
export const normalizeSapTime = (text: string): string | null => {
  const t = text.trim();
  if (!t) return '';
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(t) || /^(\d{2})(\d{2})(\d{2})?$/.exec(t);
  if (!m) return null;
  const [h, mi, s] = [Number(m[1]), Number(m[2]), Number(m[3] || 0)];
  if (h > 23 || mi > 59 || s > 59) return null;
  return `${pad(h)}:${pad(mi)}:${pad(s)}`;
};
const isZeroDate = (v: string) => /^0{4}-?0{2}-?0{2}$|^0{2}\.0{2}\.0{4}$/.test((v || '').trim());
const isZeroTime = (v: string) => /^0{2}:?0{2}:?0{2}$/.test((v || '').trim());
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

type Props = { id?: string; value: string; onChange: (value: string) => void; disabled?: boolean; required?: boolean; 'aria-label'?: string };
type TimeProps = Props & { className?: string; containerClassName?: string; triggerClassName?: string; style?: CSSProperties; onKeyDown?: KeyboardEventHandler<HTMLInputElement> };

export function SapDateInput({ id, value, onChange, disabled, required, ...rest }: Props) {
  const display = (v: string) => isZeroDate(v) ? '' : isoToSapDate(v);
  const [text, setText] = useState(display(value));
  const [open, setOpen] = useState(false);
  useEffect(() => setText(display(value)), [value]);
  const commit = () => { const iso = sapDateToIso(text); if (iso === null) setText(display(value)); else if (iso === '' && isZeroDate(value)) return; else if (iso !== value) onChange(iso); };
  const selected = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : undefined;
  return <div className="flex gap-2">
    <Input id={id} aria-label={rest['aria-label']} value={text} placeholder="DD.MM.YYYY" inputMode="numeric" disabled={disabled} required={required}
      onChange={e => setText(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit(); }} />
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button type="button" variant="outline" size="icon" disabled={disabled} aria-label="Open calendar" className="shrink-0"><CalendarIcon className="h-4 w-4" /></Button></PopoverTrigger>
      <PopoverContent className="w-auto max-h-[var(--radix-popover-content-available-height)] overflow-y-auto p-0" align="end" collisionPadding={8}>
        <Calendar mode="single" selected={selected} defaultMonth={selected} onSelect={d => { if (d) { onChange(toIso(d)); setOpen(false); } }} initialFocus classNames={{ cell: 'h-9 w-9 text-center text-sm p-0 relative focus-within:relative focus-within:z-20' }} className={cn('p-3 pointer-events-auto')} />
        <div className="flex justify-end border-t border-border p-2"><Button type="button" size="sm" variant="secondary" onClick={() => { onChange(toIso(new Date())); setOpen(false); }}>Today</Button></div>
      </PopoverContent>
    </Popover>
  </div>;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => pad(i));

export function SapTimeInput({ id, value, onChange, disabled, required, className, containerClassName, triggerClassName, style, onKeyDown, ...rest }: TimeProps) {
  const shown = isZeroTime(value) ? '' : normalizeSapTime(value || '') ?? value ?? '';
  const [text, setText] = useState(shown);
  const [open, setOpen] = useState(false);
  useEffect(() => setText(shown), [shown]);
  const commit = () => { const t = normalizeSapTime(text); if (t === null) setText(shown); else if (t === '' && isZeroTime(value)) return; else if (t !== value) onChange(t); };
  const [h, m, s] = (shown || '00:00:00').split(':');
  const set = (part: 0 | 1 | 2, v: string) => { const parts = [h, m, s]; parts[part] = v; onChange(parts.join(':')); };
  const column = (label: string, values: string[], current: string, part: 0 | 1 | 2) => <div className="flex flex-col">
    <span className="px-2 pb-1 text-center text-xs text-muted-foreground">{label}</span>
    <div className="h-48 overflow-y-auto pr-1">{values.map(v => <button key={v} type="button" onClick={() => set(part, v)}
      className={cn('block w-10 rounded-sm py-1 text-center text-sm hover:bg-muted', v === current && shown && 'bg-primary text-primary-foreground hover:bg-primary')}>{v}</button>)}</div>
  </div>;
  return <div className={cn("flex gap-2", containerClassName)}>
    <Input id={id} aria-label={rest['aria-label']} value={text} placeholder="HH:MM:SS" inputMode="numeric" disabled={disabled} required={required} className={className} style={style}
      onChange={e => { setText(e.target.value); onChange(e.target.value); }} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit(); onKeyDown?.(e); }} />
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button type="button" variant="outline" size="icon" disabled={disabled} aria-label={rest['aria-label'] ? `Open ${rest['aria-label']} picker` : 'Open time picker'} className={cn("shrink-0", triggerClassName)}><Clock className="h-4 w-4" /></Button></PopoverTrigger>
      <PopoverContent className="pointer-events-auto w-auto max-h-[var(--radix-popover-content-available-height)] overflow-y-auto p-2" align="end" collisionPadding={8}>
        <div className="flex gap-1">{column('HH', range(24), h, 0)}{column('MM', range(60), m, 1)}{column('SS', range(60), s, 2)}</div>
        <div className="mt-2 flex justify-end gap-2 border-t border-border pt-2">
          <Button type="button" size="sm" variant="secondary" onClick={() => { const d = new Date(); onChange(`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`); }}>Now</Button>
          <Button type="button" size="sm" onClick={() => { commit(); setOpen(false); }}>Done</Button>
        </div>
      </PopoverContent>
    </Popover>
  </div>;
}

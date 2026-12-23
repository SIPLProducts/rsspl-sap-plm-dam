import { useState } from 'react';
import { Clock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CONFIRMATION_SLOTS, resolveKey } from '@/lib/orderConfirmationDetailLayout';
import { inputToLineDate } from '@/lib/orderConfirmationLines';

// Presentation adapters only: retain each field's existing compact or colon format.
export const showConfirmationTime = (value: string) => /^\d{6}$/.test(value)
  ? `${value.slice(0, 2)}:${value.slice(2, 4)}:${value.slice(4, 6)}` : value;
export const storeConfirmationTime = (value: string, original: string) =>
  /^\d{6}$/.test(original) && /^\d{2}:\d{2}:\d{2}$/.test(value) ? value.replace(/:/g, '') : value;

export const EDITABLE_CONFIRMATION_TIME_KEYS = new Set(['WORK_START_TIME', 'ISDZ', 'WORK_FINISH_TIME', 'IEDZ', 'FORECAST_END_TIME', 'PEDZ']);

const pad = (n: number) => String(n).padStart(2, '0');
export const confirmationStampValues = (row: Record<string, unknown>, timeKey: string, now: Date): Record<string, string> => {
  if (!EDITABLE_CONFIRMATION_TIME_KEYS.has(timeKey) || !(timeKey in row)) return {};
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const values = { [timeKey]: storeConfirmationTime(time, String(row[timeKey] ?? '')) };
  const slot = CONFIRMATION_SLOTS.find(s => s.timeKeys?.includes(timeKey));
  const dateKey = resolveKey(row, slot?.keys);
  if (dateKey) values[dateKey] = inputToLineDate(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`, row[dateKey]);
  return values;
};

export default function OrderConfirmationTimeInput({ id, value, onChange, onNow, label, disabled, required, className = '', inputClassName = 'h-8 w-28 text-sm' }: {
  id?: string; value: string; onChange: (value: string) => void; onNow?: (now: Date) => void; label: string; disabled?: boolean; required?: boolean; className?: string; inputClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const shown = showConfirmationTime(value);
  const parts = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(shown);
  const selected = parts ? [parts[1], parts[2], parts[3] || '00'] : ['00', '00', '00'];
  const changePart = (index: number, next: string) => {
    const updated = [...selected]; updated[index] = next;
    onChange(storeConfirmationTime(updated.join(':'), value));
  };
  return <div className={`flex items-center gap-1 ${className}`}>
    <Input id={id} aria-label={label} disabled={disabled} required={required} className={inputClassName} value={shown}
      onChange={e => onChange(storeConfirmationTime(e.target.value, value))} />
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button type="button" variant="outline" disabled={disabled} className="h-8 w-8 shrink-0 p-0" aria-label={`Choose ${label}`}><Clock className="h-4 w-4" /></Button></PopoverTrigger>
      <PopoverContent className="pointer-events-auto w-auto p-3" align="end" collisionPadding={8} aria-label={`${label} picker`}>
        <div className="flex gap-2">
          {['Hours', 'Minutes', 'Seconds'].map((part, index) => {
            const options = Array.from({ length: index === 0 ? 24 : 60 }, (_, n) => String(n).padStart(2, '0'));
            if (!options.includes(selected[index])) options.push(selected[index]);
            return <label key={part} className="flex flex-col gap-1 text-xs">{part}
              <select aria-label={`${label} ${part.toLowerCase()}`} className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={selected[index]} onChange={e => changePart(index, e.target.value)}>
                {options.map(option => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>;
          })}
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <Button type="button" size="sm" variant="secondary" disabled={disabled} onClick={() => {
            const now = new Date();
            if (onNow) onNow(now);
            else onChange(storeConfirmationTime(`${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`, value));
          }}>Now</Button>
          <Button type="button" size="sm" onClick={() => setOpen(false)}>Done</Button>
        </div>
      </PopoverContent>
    </Popover>
  </div>;
}
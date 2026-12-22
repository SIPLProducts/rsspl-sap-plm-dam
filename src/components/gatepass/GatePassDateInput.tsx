import { useEffect, useState } from 'react';
import { CalendarIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { sapDateToIso } from '@/components/shared/SapDateTimeInputs';
import { formatSapDocumentDate, sapDocumentDate } from '@/lib/gatePassSapDetails';

/** Gate Pass presentation only: callers continue receiving ISO date values. */
export function GatePassDateInput({ value, onChange, disabled, label }: { value: string; onChange: (value: string) => void; disabled?: boolean; label: string }) {
  const [text, setText] = useState(formatSapDocumentDate(value));
  const [open, setOpen] = useState(false);
  useEffect(() => setText(formatSapDocumentDate(value)), [value]);
  const commit = (next: string) => {
    const iso = sapDateToIso(next);
    if (iso !== null) onChange(iso);
  };
  const iso = sapDocumentDate(value);
  const selected = iso ? new Date(`${iso}T00:00:00`) : undefined;
  return <div className="flex gap-2">
    <Input className="h-8" aria-label={label} placeholder="DD-MM-YYYY" inputMode="numeric" value={text} disabled={disabled}
      onChange={e => { setText(e.target.value); commit(e.target.value); }}
      onBlur={() => { if (sapDateToIso(text) === null) setText(formatSapDocumentDate(value)); else setText(formatSapDocumentDate(sapDateToIso(text))); }} />
    {!disabled && <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button type="button" variant="outline" className="h-8 w-8 shrink-0 p-0" aria-label={`Open ${label} calendar`}><CalendarIcon className="h-4 w-4" /></Button></PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="end">
        <Calendar mode="single" selected={selected} defaultMonth={selected} initialFocus onSelect={date => {
          if (date) {
            onChange(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`);
            setOpen(false);
          }
        }} />
      </PopoverContent>
    </Popover>}
  </div>;
}
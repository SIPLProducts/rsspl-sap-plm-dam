import { useEffect, useState } from 'react';
import { format, isValid, parse } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export function CalibrationRecordingDate({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  useEffect(() => setText(value), [value]);
  const selected = parse(value, 'dd-MM-yyyy', new Date());
  const commit = () => {
    const date = parse(text, 'dd-MM-yyyy', new Date());
    if (!text || (isValid(date) && format(date, 'dd-MM-yyyy') === text)) onChange(text);
    else setText(value);
  };
  return <div className="flex gap-2">
    <Input id={id} value={text} placeholder="DD-MM-YYYY" inputMode="numeric" onChange={e => setText(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit(); }} />
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button variant="outline" size="icon" aria-label={`Choose ${id === 'cal-from' ? 'From Date' : 'To Date'}`} className="shrink-0"><CalendarIcon className="h-4 w-4" /></Button></PopoverTrigger>
      <PopoverContent align="end" className="w-auto p-0"><Calendar mode="single" selected={isValid(selected) ? selected : undefined} onSelect={date => { if (date) { onChange(format(date, 'dd-MM-yyyy')); setOpen(false); } }} /></PopoverContent>
    </Popover>
  </div>;
}

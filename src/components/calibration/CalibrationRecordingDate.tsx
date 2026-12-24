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
  return <div className="relative">
    <Input id={id} className="pr-10" value={text} placeholder="DD-MM-YYYY" inputMode="numeric" onChange={e => setText(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit(); }} />
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button variant="ghost" size="icon" aria-label={`Choose ${id === 'cal-from' ? 'From Date' : 'To Date'}`} className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2"><CalendarIcon className="h-4 w-4" /></Button></PopoverTrigger>
      <PopoverContent align="end" className="w-auto p-0 pointer-events-auto"><Calendar mode="single" selected={isValid(selected) ? selected : undefined} onSelect={date => { if (date) { onChange(format(date, 'dd-MM-yyyy')); setOpen(false); } }} /></PopoverContent>
    </Popover>
  </div>;
}

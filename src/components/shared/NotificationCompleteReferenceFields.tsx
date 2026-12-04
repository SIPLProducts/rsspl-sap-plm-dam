import { useState } from 'react';
import { format } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

/** UI-only reference date/time for the Complete popup; values are not sent to SAP yet. */
export function NotificationCompleteReferenceFields({ disabled }: { disabled?: boolean }) {
  const [date, setDate] = useState<Date | undefined>(() => new Date());
  const [time, setTime] = useState(() => format(new Date(), 'HH:mm:ss'));
  return <div className="grid grid-cols-[8rem_1fr] items-center gap-x-3 gap-y-3 rounded-md border border-border bg-muted/30 p-4">
    <Label htmlFor="complete-ref-date">Reference date</Label>
    <Popover>
      <PopoverTrigger asChild>
        <Button id="complete-ref-date" variant="outline" disabled={disabled} className={cn('w-44 justify-start font-mono font-normal', !date && 'text-muted-foreground')}>
          <CalendarIcon className="mr-2 h-4 w-4" />{date ? format(date, 'dd.MM.yyyy') : 'Pick a date'}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar mode="single" selected={date} onSelect={setDate} initialFocus className="p-3 pointer-events-auto" />
      </PopoverContent>
    </Popover>
    <Label htmlFor="complete-ref-time">Reference time</Label>
    <Input id="complete-ref-time" type="time" step={1} value={time} disabled={disabled} onChange={e => setTime(e.target.value)} className="w-44 font-mono" />
  </div>;
}

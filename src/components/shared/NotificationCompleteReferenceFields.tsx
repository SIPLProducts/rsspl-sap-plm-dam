import { format, parse } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { NotificationCompleteReference } from '@/lib/sapNotificationComplete';
import { SapTimeInput } from '@/components/shared/SapDateTimeInputs';

/** Reference date (YYYYMMDD) and time (HHMMSS) for the Complete popup. */
export function NotificationCompleteReferenceFields({ value, onChange, disabled }: { value: NotificationCompleteReference; onChange: (v: NotificationCompleteReference) => void; disabled?: boolean }) {
  const date = /^\d{8}$/.test(value.refDate) ? parse(value.refDate, 'yyyyMMdd', new Date()) : undefined;
  const time = /^\d{6}$/.test(value.refTime) ? `${value.refTime.slice(0, 2)}:${value.refTime.slice(2, 4)}:${value.refTime.slice(4, 6)}` : '';
  return <div className="grid grid-cols-[8rem_1fr] items-center gap-x-3 gap-y-3 rounded-md border border-border bg-muted/30 p-4">
    <Label htmlFor="complete-ref-date">Reference date</Label>
    <Popover>
      <PopoverTrigger asChild>
        <Button id="complete-ref-date" variant="outline" disabled={disabled} className={cn('w-44 justify-start font-mono font-normal', !date && 'text-muted-foreground')}>
          <CalendarIcon className="mr-2 h-4 w-4" />{date ? format(date, 'dd.MM.yyyy') : 'Pick a date'}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar mode="single" selected={date} onSelect={d => onChange({ ...value, refDate: d ? format(d, 'yyyyMMdd') : '' })} initialFocus className="p-3 pointer-events-auto" />
      </PopoverContent>
    </Popover>
    <Label htmlFor="complete-ref-time">Reference time</Label>
    <SapTimeInput id="complete-ref-time" aria-label="Reference time" value={time} disabled={disabled}
      onChange={next => onChange({ ...value, refTime: next.replace(/:/g, '') })}
      className="w-full min-w-0 font-mono" />
  </div>;
}

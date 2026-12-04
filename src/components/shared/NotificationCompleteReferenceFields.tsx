import { format, parse } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { NotificationCompleteReference } from '@/lib/sapNotificationComplete';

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
    <Input id="complete-ref-time" type="time" step={1} value={time} disabled={disabled}
      onChange={e => { const v = e.target.value; const t = /^\d{2}:\d{2}(:\d{2})?$/.test(v) ? (v.length === 5 ? `${v}:00` : v).replace(/:/g, '') : ''; onChange({ ...value, refTime: t }); }}
      className="w-44 font-mono" />
  </div>;
}

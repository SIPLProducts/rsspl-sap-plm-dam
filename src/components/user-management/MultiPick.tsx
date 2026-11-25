import { useState } from 'react';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';

interface Opt { value: string; label: string }
export const MultiPick = ({ options, value, onChange, placeholder, empty }: { options: Opt[]; value: string[]; onChange: (v: string[]) => void; placeholder: string; empty: string }) => {
  const [open, setOpen] = useState(false);
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter(x => x !== v) : [...value, v]);
  const label = (v: string) => options.find(o => o.value === v)?.label ?? v;
  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" className="w-full justify-between font-normal">
            <span className="text-muted-foreground">{value.length ? `${value.length} selected` : placeholder}</span>
            <ChevronsUpDown className="h-4 w-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="p-0 w-[--radix-popover-trigger-width]" align="start">
          <Command>
            <CommandInput placeholder="Search..." />
            <CommandList>
              <CommandEmpty>{empty}</CommandEmpty>
              {options.map(o => (
                <CommandItem key={o.value} value={`${o.value} ${o.label}`} onSelect={() => toggle(o.value)}>
                  <Check className={cn('mr-2 h-4 w-4', value.includes(o.value) ? 'opacity-100' : 'opacity-0')} />{o.label}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {value.map(v => (
            <Badge key={v} variant="secondary" className="gap-1">{label(v)}
              <button type="button" aria-label={`Remove ${label(v)}`} onClick={() => toggle(v)}><X className="h-3 w-3" /></button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
};

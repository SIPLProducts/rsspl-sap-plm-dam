import { useState } from 'react';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';

export interface F4Option { value: string; label?: string }
interface Props {
  value: string; onChange: (v: string) => void; options: F4Option[]; placeholder?: string; className?: string;
  disabled?: boolean; allowCustom?: boolean; onOpen?: () => void; loading?: boolean; 'aria-label'?: string;
  maxLength?: number; inputMode?: 'numeric';
}

/** Searchable dropdown (F4). With allowCustom the typed search text can be used as the value. */
export const OptionF4Input = ({ value, onChange, options, placeholder, className, disabled, allowCustom, onOpen, loading, ...rest }: Props) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const cur = options.find(o => o.value === value);
  const pickVal = (v: string) => { onChange(v); setOpen(false); setQ(''); };
  return (
    <div className="flex w-full items-center gap-1">
      <Popover open={open} onOpenChange={o => { setOpen(o); if (o) onOpen?.(); }}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" role="combobox" aria-expanded={open} aria-label={rest['aria-label']} disabled={disabled}
            className={cn('w-full justify-between font-normal', className)}>
            <span className={cn('truncate', !value && 'text-muted-foreground')}>{value ? `${value}${cur?.label && cur.label !== value ? ` – ${cur.label}` : ''}` : (placeholder || 'Select')}</span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] min-w-[240px] p-0" align="start">
          <Command>
            <CommandInput placeholder="Search…" value={q} maxLength={rest.maxLength} inputMode={rest.inputMode} onValueChange={v => setQ((rest.inputMode === 'numeric' ? v.replace(/\D/g, '') : v).slice(0, rest.maxLength))} onKeyDown={e => { if (e.key === 'Enter' && allowCustom && q.trim() && !options.some(o => o.value.toLowerCase().includes(q.toLowerCase()))) pickVal(q.trim()); }} />
            <CommandList>
              <CommandEmpty>{loading ? 'Loading…' : allowCustom && q.trim() ? <button type="button" className="text-sm underline" onClick={() => pickVal(q.trim())}>Use “{q.trim()}”</button> : 'No matches.'}</CommandEmpty>
              {options.map(o => (
                <CommandItem key={o.value} value={`${o.value} ${o.label || ''}`} onSelect={() => pickVal(o.value)}>
                  <Check className={cn('mr-2 h-4 w-4', value === o.value ? 'opacity-100' : 'opacity-0')} />
                  <span className="font-mono">{o.value}</span>{o.label && o.label !== o.value && <span className="ml-2 truncate text-muted-foreground">{o.label}</span>}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value && !disabled && <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label="Clear" onClick={() => onChange('')}><X className="h-4 w-4" /></Button>}
    </div>
  );
};

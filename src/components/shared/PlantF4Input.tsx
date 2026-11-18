import { useState } from 'react';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { SAP_PLANTS, getPlantName } from '@/lib/sapPlantMaster';
import { cn } from '@/lib/utils';

interface Props { value: string; onChange: (v: string) => void; placeholder?: string; className?: string; 'aria-label'?: string }

/** Plant field as a searchable dropdown (search by code or name). */
export const PlantF4Input = ({ value, onChange, placeholder, className, ...rest }: Props) => {
  const [open, setOpen] = useState(false);
  const name = value ? getPlantName(value) : '';
  return (
    <div className="flex w-full items-center gap-1">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" role="combobox" aria-expanded={open} aria-label={rest['aria-label']}
            className={cn('w-full justify-between font-normal', className)}>
            <span className={cn('truncate', !value && 'text-muted-foreground')}>{value ? `${value}${name ? ` – ${name}` : ''}` : (placeholder || 'Select plant')}</span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] min-w-[280px] p-0" align="start">
          <Command filter={(v, s) => s.toLowerCase().split(/\s+/).filter(Boolean).every(w => v.toLowerCase().includes(w)) ? 1 : 0}>
            <CommandInput placeholder="Search by plant code or name" />
            <CommandList>
              <CommandEmpty>No plants found</CommandEmpty>
              {SAP_PLANTS.map(p => (
                <CommandItem key={p.code} value={`${p.code} ${p.name}`} onSelect={() => { onChange(p.code); setOpen(false); }}>
                  <Check className={cn('mr-2 h-4 w-4', value === p.code ? 'opacity-100' : 'opacity-0')} />
                  <span className="mr-2 font-mono">{p.code}</span><span className="truncate">{p.name}</span>
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value && (
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label="Clear plant" onClick={() => onChange('')}>
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
};

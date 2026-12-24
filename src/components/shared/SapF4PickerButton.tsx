import { cn } from '@/lib/utils';
import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { fetchWorkOrderF4Options } from '@/lib/sapWorkOrderF4';
import { fetchFunctionalLocationF4Options, type SapF4Option } from '@/lib/sapFunctionalLocationF4';

const cache = new Map<string, SapF4Option[]>();

/** Same SAP F4 list used on Create Notification (Functional Location / Equipment). */
export function SapF4PickerButton({ field, label, onSelect, disabled, className, allowedValues, open: controlledOpen, onOpenChange: controlledOnOpenChange }: { field: 'tplnr' | 'equnr' | 'ingrp' | 'arbpl' | 'iwerk' | 'swerk' | 'ilart' | 'revnr' | 'ekorg' | 'ekgrp' | 'matkl' | 'asnum' | 'matnr' | 'units'; label: string; onSelect: (value: string, text?: string) => void; disabled?: boolean; className?: string; allowedValues?: string[] | null; open?: boolean; onOpenChange?: (open: boolean) => void }) {
  const [localOpen, setLocalOpen] = useState(false);
  const open = controlledOpen ?? localOpen;
  const setOpen = (next: boolean) => { setLocalOpen(next); controlledOnOpenChange?.(next); };
  const [options, setOptions] = useState<SapF4Option[]>(() => cache.get(field) ?? []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const next = (field === 'ilart' || field === 'revnr' || field === 'ekorg' || field === 'ekgrp' || field === 'matkl' || field === 'asnum' || field === 'matnr') ? await fetchWorkOrderF4Options(field) : await fetchFunctionalLocationF4Options(field); cache.set(field, next); setOptions(next); }
    catch (e) { setError(e instanceof Error ? e.message : `Unable to load ${label} values`); }
    finally { setLoading(false); }
  }, [field, label]);
  useEffect(() => {
    if (!open) return;
    const cached = cache.get(field);
    if (cached) setOptions(cached);
    else if (!loading) void load();
  }, [open, field, load]);
  const onOpenChange = (next: boolean) => { setOpen(next); };
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label={`Select ${label.toLowerCase()}`} title={`Select ${label.toLowerCase()}`} className={cn("h-7 w-7 shrink-0 text-muted-foreground hover:text-primary", className)} disabled={disabled}>
          <Search className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] p-0">
        {loading ? <p className="p-3 text-xs text-muted-foreground">Loading {label.toLowerCase()} values...</p>
          : error ? <div className="flex items-center justify-between gap-2 p-3"><p className="text-xs text-destructive">{error}</p><Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => void load()}>Retry</Button></div>
          : <Command>
            <CommandInput placeholder="Search code or description" />
            <CommandList>
              <CommandEmpty>No {label.toLowerCase()} found.</CommandEmpty>
              <CommandGroup>
                {(allowedValues && allowedValues.length ? [...options.filter(o => allowedValues.includes(o.value)), ...allowedValues.filter(v => !options.some(o => o.value === v)).map(v => ({ value: v, text: '' }))] : options).map(option => (
                  <CommandItem key={option.value} value={`${option.value} ${option.text}`} onSelect={() => { onSelect(option.value, option.text); setOpen(false); }}>
                    {option.text ? `${option.value} - ${option.text}` : option.value}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>}
      </PopoverContent>
    </Popover>
  );
}

export const workOrderF4Label = (field: 'tplnr' | 'equnr' | 'ingrp' | 'arbpl' | 'iwerk' | 'swerk' | 'ilart' | 'revnr' | 'ekorg' | 'ekgrp' | 'matkl' | 'asnum' | 'matnr' | 'units') =>
  field === 'tplnr' ? 'Functional location' : field === 'equnr' ? 'Equipment' : field === 'arbpl' ? 'Main work center' : field === 'iwerk' ? 'Planning plant' : field === 'swerk' ? 'Maintenance plant' : field === 'ilart' ? 'Maintenance activity type' : field === 'revnr' ? 'Revision' : field === 'ekorg' ? 'Purchasing organization' : field === 'ekgrp' ? 'Purchasing group' : field === 'matkl' ? 'Material group' : field === 'asnum' ? 'Service number' : field === 'matnr' ? 'Material' : 'Planner group';

export const workOrderF4Field = (key: string): 'tplnr' | 'equnr' | 'ingrp' | 'arbpl' | 'iwerk' | 'swerk' | 'ilart' | 'revnr' | 'ekorg' | 'ekgrp' | 'matkl' | 'asnum' | 'matnr' | 'units' | null => {
  const k = key.toUpperCase();
  if (['INGPR', 'INGRP', 'PLNGRP'].includes(k)) return 'ingrp';
  if (['VAPLZ', 'GEWRK', 'MWRK_CENT'].includes(k)) return 'arbpl';
  if (['IWERK', 'PLANPLANT'].includes(k)) return 'iwerk';
  if (['SWERK', 'MAINTPLANT'].includes(k)) return 'swerk';
  if (k === 'ILART') return 'ilart';
  if (k === 'REVNR') return 'revnr';
  if (k === 'EKORG') return 'ekorg';
  if (['TPLNR', 'FUNCT_LOC'].includes(k)) return 'tplnr';
  if (['EQUNR', 'EQUIPMET', 'EQUIPMENT'].includes(k)) return 'equnr';
  return null;
};

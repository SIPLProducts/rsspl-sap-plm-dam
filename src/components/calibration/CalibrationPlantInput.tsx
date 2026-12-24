import { useEffect, useState } from 'react';
import { fetchPlants, type SapPlant } from '@/lib/userManagementService';
import { SAP_PLANTS } from '@/lib/sapPlantMaster';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';

/** Plant box: type the exact plant number, or open the list to pick one. */
export function CalibrationPlantInput({ value, onChange, onSelect, id = 'cal-plant', showF4 = false }: {
  value: string; onChange?: (value: string) => void; onSelect: (plant: SapPlant) => void; id?: string; showF4?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [plants, setPlants] = useState<SapPlant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    fetchPlants().then(result => {
      if (!live) return;
      if (result.ok && result.plants.length) setPlants(result.plants);
      else if (!result.connected && result.message.startsWith('No active Plant API')) setPlants(SAP_PLANTS);
      else setError(result.message);
    }).catch(e => live && setError(e instanceof Error ? e.message : 'Could not load plants.'))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, []);
  const handle = (raw: string) => {
    // A picked suggestion arrives as "CODE – Name"; keep only the code.
    const code = raw.split(' – ')[0].trim().toUpperCase();
    const match = plants.find(p => p.code.toUpperCase() === code);
    if (match) onSelect(match);
    else if (onChange) onChange(code);
    else onSelect({ code, name: '' });
  };
  return <div className="space-y-1">
    <div className="relative"><input id={id} list={`${id}-options`} value={value} maxLength={40} autoComplete="off"
      placeholder={loading ? 'Loading plants…' : 'Type or select plant'}
      onChange={e => handle(e.target.value)}
      onKeyDown={e => { if (showF4 && e.key === 'F4') { e.preventDefault(); setOpen(true); } }}
      className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${showF4 ? 'pr-10' : ''}`} />
    {showF4 && <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label="Choose Plant" className="absolute right-1 top-1 h-8 w-8"><Search className="h-4 w-4" /></Button></PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-0"><Command>
        <CommandInput placeholder="Search by plant code or name" />
        <CommandList><CommandEmpty>{loading ? 'Loading plants…' : error || 'No plants found.'}</CommandEmpty>
          {plants.map(plant => <CommandItem key={plant.code} value={`${plant.code} ${plant.name}`} onSelect={() => { onSelect(plant); setOpen(false); }}>{plant.code}{plant.name ? ` – ${plant.name}` : ''}</CommandItem>)}
        </CommandList>
      </Command></PopoverContent>
    </Popover>}</div>
    <datalist id={`${id}-options`}>
      {plants.map(p => <option key={p.code} value={p.code}>{p.name ? `${p.code} – ${p.name}` : p.code}</option>)}
    </datalist>
    {error && <p className="text-xs text-destructive">{error}</p>}
  </div>;
}

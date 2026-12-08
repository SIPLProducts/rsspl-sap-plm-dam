import { useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { fetchPlants, type SapPlant } from '@/lib/userManagementService';
import { SAP_PLANTS } from '@/lib/sapPlantMaster';

export function CalibrationPlantInput({ value, onChange, onSelect }: {
  value: string; onChange: (value: string) => void; onSelect: (plant: SapPlant) => void;
}) {
  const [open, setOpen] = useState(false);
  const [plants, setPlants] = useState<SapPlant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const ready = useRef(false);
  const load = async () => {
    if (busy.current) return;
    busy.current = true; setLoading(true); setError('');
    try {
      const result = await fetchPlants();
      if (result.ok && result.plants.length) {
        setPlants(result.plants); ready.current = true;
      } else if (!result.connected && result.message.startsWith('No active Plant API')) {
        setPlants(SAP_PLANTS); ready.current = true;
      } else {
        setPlants([]); setError(result.message);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load plants.'); }
    finally { busy.current = false; setLoading(false); }
  };
  return <div className="flex items-center gap-1">
    <Input id="cal-plant" value={value} onChange={e => onChange(e.target.value)} />
    <Popover open={open} onOpenChange={next => { setOpen(next); if (next && !ready.current) void load(); }}>
      <PopoverTrigger asChild><Button type="button" variant="outline" size="icon" aria-label="Select plant" title="Select plant" className="shrink-0"><Search className="h-4 w-4" /></Button></PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] p-0">
        {loading ? <p className="p-3 text-sm text-muted-foreground">Loading plants…</p> : error ? <div className="p-3"><p className="text-sm text-destructive">{error}</p><Button variant="ghost" onClick={() => void load()}>Retry</Button></div> :
          <Command><CommandInput placeholder="Search plant code or description" /><CommandList><CommandEmpty>No plants found.</CommandEmpty>
            {plants.map(plant => <CommandItem key={plant.code} value={`${plant.code} ${plant.name}`} onSelect={() => { onSelect(plant); setOpen(false); }}>{plant.code} – {plant.name}</CommandItem>)}
          </CommandList></Command>}
      </PopoverContent>
    </Popover>
  </div>;
}
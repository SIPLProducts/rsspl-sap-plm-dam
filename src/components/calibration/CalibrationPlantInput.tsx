import { useEffect, useState } from 'react';
import { fetchPlants, type SapPlant } from '@/lib/userManagementService';
import { SAP_PLANTS } from '@/lib/sapPlantMaster';

/** Plant box: type the exact plant number, or open the list to pick one. */
export function CalibrationPlantInput({ value, onChange, onSelect }: {
  value: string; onChange?: (value: string) => void; onSelect: (plant: SapPlant) => void;
}) {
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
    <input id="cal-plant" list="cal-plant-options" value={value} maxLength={40} autoComplete="off"
      placeholder={loading ? 'Loading plants…' : 'Type or select plant'}
      onChange={e => handle(e.target.value)}
      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
    <datalist id="cal-plant-options">
      {plants.map(p => <option key={p.code} value={p.code}>{p.name ? `${p.code} – ${p.name}` : p.code}</option>)}
    </datalist>
    {error && <p className="text-xs text-destructive">{error}</p>}
  </div>;
}

import { useEffect, useState } from 'react';
import { fetchPlants, type SapPlant } from '@/lib/userManagementService';
import { SAP_PLANTS } from '@/lib/sapPlantMaster';

export function CalibrationPlantInput({ value, onSelect }: {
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
  const options = value && !plants.some(p => p.code === value) ? [{ code: value, name: '' }, ...plants] : plants;
  return <div className="space-y-1">
    <select id="cal-plant" value={value} disabled={loading}
      onChange={e => { const p = options.find(x => x.code === e.target.value); if (p) onSelect(p); }}
      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50">
      <option value="">{loading ? 'Loading plants…' : 'Select plant'}</option>
      {options.map(p => <option key={p.code} value={p.code}>{p.name ? `${p.code} – ${p.name}` : p.code}</option>)}
    </select>
    {error && <p className="text-xs text-destructive">{error}</p>}
  </div>;
}

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { SAP_PLANTS } from '@/lib/sapPlantMaster';
import { fetchPlants, type SapPlant } from '@/lib/userManagementService';

const fallback: SapPlant[] = SAP_PLANTS.map(p => ({ code: p.code, name: p.name }));
let cache: SapPlant[] | null = null;

/** Plant F4 list from SAP; falls back to the built-in list when no Plant API is configured. Keeps `keep` codes visible. */
export function useSapPlants(open = true, keep: string[] = []): SapPlant[] {
  const [plants, setPlants] = useState<SapPlant[]>(cache ?? fallback);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    fetchPlants().then(r => {
      if (!alive) return;
      if (r.ok && r.plants.length) { cache = r.plants; setPlants(r.plants); }
      else if (r.connected) void Swal.fire({ icon: 'error', title: 'Could not load plants', text: r.message });
    });
    return () => { alive = false; };
  }, [open]);
  const extra = keep.filter(c => c && !plants.some(p => p.code === c)).map(c => ({ code: c, name: '' }));
  return [...plants, ...extra];
}

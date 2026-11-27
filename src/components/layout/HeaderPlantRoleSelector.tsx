import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { getSapSession } from '@/lib/sapLogin';
import { useSapPlants } from '@/components/user-management/useSapPlants';
import { useRole } from '@/lib/roles';
import { loadSavedRoles } from '@/lib/savedRoles';
import { screenActivityCode } from '@/lib/userManagementService';
import { activeActivities, saveHeaderActivities, pruneSelection, readHeaderSelection, rolesForPlants, saveHeaderSelection, type PlantRole } from '@/lib/headerContext';

const trigger = 'flex h-8 items-center justify-between gap-2 rounded-md border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted transition-colors';

export function HeaderPlantRoleSelector() {
  const session = getSapSession();
  const { meta } = useRole();
  const sapPairs = session?.plantRoles ?? [];
  const isSap = sapPairs.length > 0;
  const f4 = useSapPlants(!isSap);
  const plantCodes = useMemo(() => isSap ? [...new Set(sapPairs.map(p => p.werks))] : f4.map(p => p.code), [isSap, sapPairs, f4]);
  const pairs: PlantRole[] = useMemo(() => isSap ? sapPairs : plantCodes.map(w => ({ werks: w, role: meta.name })), [isSap, sapPairs, plantCodes, meta.name]);

  const [sel, setSel] = useState(() => readHeaderSelection() ?? { plants: [], role: '' });
  useEffect(() => {
    if (!plantCodes.length) return;
    const base = sel.plants.length ? sel : { plants: [plantCodes[0]], role: sel.role };
    const next = pruneSelection(base, pairs, plantCodes);
    if (JSON.stringify(next) !== JSON.stringify(sel)) setSel(next);
  }, [plantCodes, pairs]); // eslint-disable-line react-hooks/exhaustive-deps
  const [saved, setSaved] = useState<Record<string, string[]>>({});
  useEffect(() => {
    if (!isSap) return;
    loadSavedRoles().then(rs => setSaved(Object.fromEntries(rs.map(r => [(r.code ?? r.name).trim().toUpperCase(), Object.keys(r.permissions ?? {}).filter(k => (r.permissions[k] ?? []).length).map(screenActivityCode)])))).catch(() => {});
  }, [isSap]);
  useEffect(() => {
    saveHeaderSelection(sel);
    saveHeaderActivities(isSap ? activeActivities(session?.roleActivities ?? [], sel, saved) : null);
  }, [sel, saved, isSap]); // eslint-disable-line react-hooks/exhaustive-deps

  const roles = rolesForPlants(pairs, sel.plants);
  const togglePlant = (c: string) => {
    const plants = sel.plants.includes(c) ? sel.plants.filter(p => p !== c) : [...sel.plants, c];
    setSel(pruneSelection({ plants, role: sel.role }, pairs, plantCodes));
  };
  const plantLabel = sel.plants.length === 0 ? 'Select Plant' : sel.plants.length === 1 ? `Plant ${sel.plants[0]}` : `${sel.plants.length} Plants`;

  return (
    <div className="flex items-center gap-2 min-w-0">
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" aria-label="Plant" className={cn(trigger, 'w-28 sm:w-36')}>
            <span className="truncate">{plantLabel}</span><ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-48 p-1 max-h-72 overflow-auto">
          {plantCodes.length === 0 && <p className="px-2 py-1.5 text-xs text-muted-foreground">No plants</p>}
          {plantCodes.map(c => {
            const on = sel.plants.includes(c);
            return (
              <button key={c} type="button" onClick={() => togglePlant(c)} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted">
                <Check className={cn('h-4 w-4', on ? 'opacity-100' : 'opacity-0')} /> Plant {c}
              </button>
            );
          })}
        </PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" aria-label="Role" className={cn(trigger, 'w-28 sm:w-40')}>
            <span className="truncate">{sel.role || 'Select Role'}</span><ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-48 p-1">
          {roles.length === 0 && <p className="px-2 py-1.5 text-xs text-muted-foreground">Select a plant first</p>}
          {roles.map(r => {
            const on = sel.role === r;
            return (
              <button key={r} type="button" onClick={() => setSel({ ...sel, role: r })}
                className={cn('flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm', on ? 'bg-primary text-primary-foreground' : 'hover:bg-muted')}>
                <Check className={cn('h-4 w-4', on ? 'opacity-100' : 'opacity-0')} /> {r}
              </button>
            );
          })}
        </PopoverContent>
      </Popover>
    </div>
  );
}

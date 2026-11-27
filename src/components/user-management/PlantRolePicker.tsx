import { useState } from 'react';
import { ChevronsUpDown, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { MultiPick } from './MultiPick';
import { prunePlantRoles, type PlantRole, type UmRole } from '@/lib/userManagement';

interface Props {
  plantOptions: { value: string; label: string }[]; roles: UmRole[];
  plants: string[]; plantRoles: PlantRole[];
  onChange: (plants: string[], plantRoles: PlantRole[]) => void;
  plantError?: string; roleError?: string;
}

/** Plant multi-select plus a combined "plant - role" multi-select, so each plant can carry its own roles. */
export const PlantRolePicker = ({ plantOptions, roles, plants, plantRoles, onChange, plantError, roleError }: Props) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const roleName = (id: string) => roles.find(r => r.id === id)?.name ?? id;
  const key = (p: PlantRole) => `${p.plant}|${p.roleId}`;
  const all: PlantRole[] = plants.flatMap(plant => roles.map(r => ({ plant, roleId: r.id })));
  const shown = all.filter(p => `${p.plant} - ${roleName(p.roleId)}`.toLowerCase().includes(q.trim().toLowerCase()));
  const picked = new Set(plantRoles.map(key));
  const toggle = (p: PlantRole) => onChange(plants, picked.has(key(p)) ? plantRoles.filter(x => key(x) !== key(p)) : [...plantRoles, p]);
  const allOn = shown.length > 0 && shown.every(p => picked.has(key(p)));
  const toggleAll = () => onChange(plants, allOn
    ? plantRoles.filter(x => !shown.some(p => key(p) === key(x)))
    : [...plantRoles, ...shown.filter(p => !picked.has(key(p)))]);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5"><Label>Plant <span className="text-destructive">*</span></Label>
        <MultiPick options={plantOptions} value={plants} onChange={x => onChange(x, prunePlantRoles(x, plantRoles))} placeholder="— Select Plants —" empty="No plants found" />
        {plantError ? <p className="text-xs text-destructive">{plantError}</p> : !plants.length && <p className="text-xs text-muted-foreground">Please select at least one plant</p>}
      </div>
      <div className="space-y-1.5"><Label>Role <span className="text-destructive">*</span></Label>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" className="w-full justify-between font-normal">
              <span className="text-muted-foreground">{plantRoles.length ? `${plantRoles.length} selected` : plants.length ? '— Select Roles —' : '— Select plants first —'}</span>
              <ChevronsUpDown className="h-4 w-4 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="p-0 w-[--radix-popover-trigger-width]" align="start">
            <div className="border-b p-2"><Input placeholder="Search role..." value={q} onChange={e => setQ(e.target.value)} className="h-8" /></div>
            <div className="max-h-64 overflow-y-auto p-1">
              {!plants.length ? <p className="py-4 text-center text-sm text-muted-foreground">Select plants to load roles.</p>
                : !roles.length ? <p className="py-4 text-center text-sm text-muted-foreground">No roles yet — add them under Roles</p>
                : !shown.length ? <p className="py-4 text-center text-sm text-muted-foreground">No roles found</p>
                : <>
                  <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted border-b">
                    <Checkbox checked={allOn} onCheckedChange={toggleAll} />Select all ({shown.length})
                  </label>
                  {shown.map(p => (
                    <label key={key(p)} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted">
                      <Checkbox checked={picked.has(key(p))} onCheckedChange={() => toggle(p)} />{p.plant} - {roleName(p.roleId)}
                    </label>
                  ))}
                </>}
            </div>
          </PopoverContent>
        </Popover>
        {plantRoles.length > 0 && <div className="flex flex-wrap gap-1">{plantRoles.map(p => (
          <Badge key={key(p)} variant="secondary" className="gap-1">{p.plant} - {roleName(p.roleId)}
            <button type="button" aria-label={`Remove ${p.plant} ${roleName(p.roleId)}`} onClick={() => toggle(p)}><X className="h-3 w-3" /></button>
          </Badge>))}</div>}
        {roleError && <p className="text-xs text-destructive">{roleError}</p>}
      </div>
    </div>
  );
};

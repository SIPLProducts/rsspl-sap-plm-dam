import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Check, ChevronDown, Save, Search } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import type { UmRole } from '@/lib/userManagement';
import { makeRole, roleScreens, validateRole, withRoleScreens, type RoleValues } from '@/lib/userManagementRoles';
import { getRoleScreenGroups, getRoleScreenList } from './roleScreenList';
import Swal from 'sweetalert2';
import { swalTarget } from '@/lib/swalTarget';
import { buildCreateRolePayload, buildEditRolePayload, createRole, editRole } from '@/lib/userManagementService';

export const RoleDialog = ({ role, roles, onClose, onSave }: {
  role?: UmRole; roles: UmRole[]; onClose: () => void; onSave: (role: UmRole) => void | boolean | Promise<void | boolean>;
}) => {
  const screens = useMemo(getRoleScreenList, []);
  const [values, setValues] = useState<RoleValues>({ name: role?.name ?? '', code: role?.code ?? '', description: role?.description ?? '' });
  const [selected, setSelected] = useState<string[]>(() => role ? roleScreens(role).filter(k => screens.some(s => s.key === k)) : []);
  const groups = useMemo(getRoleScreenGroups, []);
  const [query, setQuery] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const setMany = (keys: string[], on: boolean) => setSelected(s => on ? [...new Set([...s, ...keys])] : s.filter(k => !keys.includes(k)));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const toggle = (key: string) => setSelected(s => s.includes(key) ? s.filter(k => k !== key) : [...s, key]);
  const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const problems = validateRole(values, roles, role?.id);
    setErrors(problems);
    if (Object.keys(problems).length) return;
    const saved = makeRole(values, role);
    setBusy(true);
    const res = role
      ? await editRole(buildEditRolePayload(saved.code ?? '', saved.description, selected))
      : await createRole(buildCreateRolePayload(saved.code ?? '', saved.description, selected));
    setBusy(false);
    const verb = role ? 'updated' : 'created';
    if (!res.ok) {
      await Swal.fire({ target: swalTarget(), icon: 'error', title: `Role not ${verb}`, text: res.message, confirmButtonColor: 'hsl(var(--primary))' });
      return;
    }
    const stored = await onSave({ ...saved, permissions: withRoleScreens(saved.permissions, selected) });
    onClose();
    if (stored !== false) void Swal.fire({ icon: 'success', title: `Role ${verb}`, text: res.message, confirmButtonColor: 'hsl(var(--primary))' });
  };
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="max-w-2xl max-h-[90dvh] flex flex-col gap-0 p-0">
      <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
        <DialogHeader className="px-6 pt-6 pb-4"><DialogTitle className="text-2xl">{role ? 'Edit Role' : 'Add New Role'}</DialogTitle>
          <DialogDescription className="sr-only">Set the role name, description and screen access.</DialogDescription></DialogHeader>
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 pb-6">
          <div className="space-y-2"><Label htmlFor="role-name">Role Name <span className="text-destructive">*</span></Label>
            <Input id="role-name" className="h-12" placeholder="Enter role name" value={values.name} onChange={e => { setValues(v => ({ ...v, name: e.target.value })); setErrors({}); }} aria-invalid={!!errors.name} />
            {(errors.name || errors.code) && <p role="alert" className="text-sm text-destructive">{errors.name || errors.code}</p>}</div>
          <div className="space-y-2"><Label htmlFor="role-description">Role Description</Label>
            <Textarea id="role-description" className="min-h-28" placeholder="Enter role description" value={values.description} onChange={e => setValues(v => ({ ...v, description: e.target.value }))} /></div>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3"><h3 className="text-lg font-semibold">Screen Permissions</h3>
              <span className="text-sm text-muted-foreground">{selected.length} of {screens.length} assigned</span></div>
            <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">Select which screens this role can access</p>
              <div className="flex gap-2"><Button type="button" variant="outline" onClick={() => setSelected(screens.map(s => s.key))}>Select All</Button>
                <Button type="button" variant="outline" onClick={() => setSelected([])}>Deselect All</Button></div></div>
            <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search screens or modules" value={query} onChange={e => setQuery(e.target.value)} /></div>
            <div className="space-y-2">{groups.map(group => {
              const q = query.trim().toLowerCase();
              const list = q && !group.label.toLowerCase().includes(q) ? group.screens.filter(s => s.label.toLowerCase().includes(q)) : group.screens;
              if (!list.length) return null;
              const keys = group.screens.map(s => s.key);
              const count = keys.filter(k => selected.includes(k)).length;
              const all = count === keys.length;
              const open = !!q || (openGroups[group.label] ?? false);
              return <div key={group.label} className="rounded-lg border bg-card">
                <div className="flex items-center gap-3 px-4 py-3">
                  <Checkbox checked={all ? true : count ? 'indeterminate' : false} aria-label={`Select all ${group.label}`}
                    onCheckedChange={() => setMany(keys, !all)} />
                  <button type="button" className="flex flex-1 items-center justify-between gap-2 text-left" aria-expanded={open}
                    onClick={() => setOpenGroups(o => ({ ...o, [group.label]: !open }))}>
                    <span className="font-medium">{group.label}</span>
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className={cn('rounded-full px-2 py-0.5', count ? 'bg-primary/10 text-primary' : 'bg-muted')}>{count}/{keys.length}</span>
                      <ChevronDown className={cn('h-4 w-4 transition-transform', !open && '-rotate-90')} /></span>
                  </button>
                </div>
                {open && <div className="grid gap-2 border-t px-4 py-3 sm:grid-cols-2">{list.map(screen => {
                  const on = selected.includes(screen.key);
                  return <label key={screen.key} className={cn('flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm transition-colors', on ? 'border-primary bg-primary/10' : 'hover:bg-muted/60')}>
                    <Checkbox checked={on} onCheckedChange={() => toggle(screen.key)} />
                    <span>{screen.label}</span>{on && <Check className="ml-auto h-4 w-4 text-primary" />}
                  </label>;
                })}</div>}
              </div>;
            })}</div>
          </div>
        </div>
        <div className="flex justify-end gap-3 border-t px-6 py-4"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy || !values.name.trim()}><Save className="mr-2 h-4 w-4" />{busy ? 'Saving…' : 'Save'}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
};

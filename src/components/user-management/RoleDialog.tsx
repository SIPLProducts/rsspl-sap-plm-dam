import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Check, Save, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { UmRole } from '@/lib/userManagement';
import { makeRole, roleScreens, validateRole, withRoleScreens, type RoleValues } from '@/lib/userManagementRoles';
import { getRoleScreenList } from './roleScreenList';
import Swal from 'sweetalert2';
import { swalTarget } from '@/lib/swalTarget';
import { buildCreateRolePayload, buildEditRolePayload, createRole, editRole } from '@/lib/userManagementService';

export const RoleDialog = ({ role, roles, onClose, onSave }: {
  role?: UmRole; roles: UmRole[]; onClose: () => void; onSave: (role: UmRole) => void;
}) => {
  const screens = useMemo(getRoleScreenList, []);
  const [values, setValues] = useState<RoleValues>({ name: role?.name ?? '', code: role?.code ?? '', description: role?.description ?? '' });
  const [selected, setSelected] = useState<string[]>(() => role ? roleScreens(role).filter(k => screens.some(s => s.key === k)) : []);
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
    onSave({ ...saved, permissions: withRoleScreens(saved.permissions, selected) });
    onClose();
    void Swal.fire({ icon: 'success', title: `Role ${verb}`, text: res.message, confirmButtonColor: 'hsl(var(--primary))' });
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
            <div className="grid gap-3 sm:grid-cols-2">{screens.map(screen => {
              const on = selected.includes(screen.key);
              return <button type="button" key={screen.key} aria-pressed={on} onClick={() => toggle(screen.key)}
                className={cn('flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors',
                  on ? 'border-primary bg-primary/10' : 'bg-card hover:bg-muted/60')}>
                <span className="text-sm font-medium">{screen.label}</span>
                <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full', on ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
                  {on ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}</span>
              </button>;
            })}</div>
          </div>
        </div>
        <div className="flex justify-end gap-3 border-t px-6 py-4"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy || !values.name.trim()}><Save className="mr-2 h-4 w-4" />{busy ? 'Saving…' : 'Save'}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
};

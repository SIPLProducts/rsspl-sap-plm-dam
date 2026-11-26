import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { UmRole } from '@/lib/userManagement';
import { makeRole, validateRole, type RoleValues } from '@/lib/userManagementRoles';

export const RoleDialog = ({ role, roles, onClose, onSave }: {
  role?: UmRole; roles: UmRole[]; onClose: () => void; onSave: (role: UmRole) => void;
}) => {
  const [values, setValues] = useState<RoleValues>({ name: role?.name ?? '', code: role?.code ?? '', description: role?.description ?? '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const change = (key: keyof RoleValues, value: string) => {
    setValues(v => ({ ...v, [key]: value }));
    setErrors(e => ({ ...e, [key]: '' }));
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const problems = validateRole(values, roles, role?.id);
    setErrors(problems);
    if (Object.keys(problems).length) return;
    onSave(makeRole(values, role));
    onClose();
  };
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto p-6 sm:p-8">
      <form onSubmit={submit} className="space-y-7">
        <DialogHeader><DialogTitle className="text-2xl">{role ? 'Edit role' : 'Create role'}</DialogTitle>
          <DialogDescription className="text-base">{role ? 'Update the role name and description. The role code cannot be changed.' : 'New roles start with no screen access. Configure them in Role Screen Permissions.'}</DialogDescription></DialogHeader>
        <div className="space-y-2"><Label htmlFor="role-name">Role name</Label>
          <Input id="role-name" className="h-12" placeholder="e.g. Plant Manager" value={values.name} onChange={e => change('name', e.target.value)} aria-invalid={!!errors.name} />
          {errors.name && <p role="alert" className="text-sm text-destructive">{errors.name}</p>}</div>
        <div className="space-y-2"><Label htmlFor="role-code">Role code</Label>
          <Input id="role-code" className="h-12" value={values.code} readOnly={!!role} onChange={e => change('code', e.target.value.toUpperCase())} aria-invalid={!!errors.code} aria-describedby="role-code-hint" />
          <p id="role-code-hint" className="text-sm text-muted-foreground">Permanent identifier. Cannot be changed later.</p>
          {errors.code && <p role="alert" className="text-sm text-destructive">{errors.code}</p>}</div>
        <div className="space-y-2"><Label htmlFor="role-description">Description</Label>
          <Textarea id="role-description" className="min-h-24" value={values.description} onChange={e => change('description', e.target.value)} /></div>
        <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={!values.name.trim() || !values.code.trim()}>{role ? 'Save changes' : 'Create role'}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
};
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { MultiPick } from './MultiPick';
import { SAP_PLANTS } from '@/lib/sapPlantMaster';
import { validateUserForm, passwordProblems, type UserFormValues, type UmUser, type UmRole, type UmMaster } from '@/lib/userManagement';

interface Props {
  mode: 'create' | 'edit'; initial: UserFormValues; users: UmUser[]; editingId?: string;
  roles: UmRole[]; departments: UmMaster[]; designations: UmMaster[];
  onSubmit: (v: UserFormValues) => void; onCancel: () => void;
}
const plantOptions = SAP_PLANTS.map(p => ({ value: p.code, label: `${p.code} – ${p.name}` }));

export const UserForm = ({ mode, initial, users, editingId, roles, departments, designations, onSubmit, onCancel }: Props) => {
  const [v, setV] = useState<UserFormValues>(initial);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const errors = validateUserForm(v, mode, users, editingId);
  const show = (k: string) => (submitted || touched[k]) && errors[k];
  const set = <K extends keyof UserFormValues>(k: K, val: UserFormValues[K]) => { setV(p => ({ ...p, [k]: val })); setTouched(t => ({ ...t, [k]: true })); };
  const locked = mode === 'edit';

  const field = (k: keyof UserFormValues, label: string, opts: { type?: string; required?: boolean; disabled?: boolean; placeholder?: string } = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={`um-${k}`}>{label}{opts.required && <span className="text-destructive"> *</span>}</Label>
      <Input id={`um-${k}`} type={opts.type ?? 'text'} disabled={opts.disabled} placeholder={opts.placeholder}
        value={v[k] as string} onChange={e => set(k, e.target.value as never)} onBlur={() => setTouched(t => ({ ...t, [k]: true }))}
        aria-invalid={!!show(k)} />
      {show(k) && <p className="text-xs text-destructive">{errors[k]}</p>}
    </div>
  );
  const pwProblems = v.password ? passwordProblems(v.password) : [];

  return (
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); setSubmitted(true); if (Object.keys(errors).length === 0) onSubmit(v); }}>
      <Card><CardHeader className="pb-3"><CardTitle className="text-base">Identity</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {field('userId', 'User ID', { required: true, disabled: locked, placeholder: 'e.g. TECH01' })}
          {field('username', 'Username', { required: true })}
          {field('sapUserId', 'SAP User ID', { disabled: locked, placeholder: 'Optional' })}
          {field('name', 'Full Name', { required: true })}
          {field('email', 'Email', { type: 'email', required: true })}
          {field('phone', 'Phone')}
        </CardContent></Card>

      <Card><CardHeader className="pb-3"><CardTitle className="text-base">Access</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Roles <span className="text-destructive">*</span></Label>
            <MultiPick options={roles.map(r => ({ value: r.id, label: r.name }))} value={v.roleIds} onChange={x => set('roleIds', x)} placeholder="Select roles" empty="No roles yet — add them under Roles & Permissions" />
            {show('roleIds') && <p className="text-xs text-destructive">{errors.roleIds}</p>}</div>
          <div className="space-y-1.5"><Label>Plants <span className="text-destructive">*</span></Label>
            <MultiPick options={plantOptions} value={v.plants} onChange={x => set('plants', x)} placeholder="Select plants" empty="No plants found" />
            {show('plants') && <p className="text-xs text-destructive">{errors.plants}</p>}</div>
        </CardContent></Card>

      <Card><CardHeader className="pb-3"><CardTitle className="text-base">Organisation</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {([['department', 'Department', departments], ['designation', 'Designation', designations]] as const).map(([k, label, list]) => (
            <div key={k} className="space-y-1.5"><Label>{label}</Label>
              <Select value={v[k] || undefined} onValueChange={x => set(k, x)} disabled={list.length === 0}>
                <SelectTrigger><SelectValue placeholder={list.length ? `Select ${label.toLowerCase()}` : `No ${label.toLowerCase()}s yet`} /></SelectTrigger>
                <SelectContent>{list.map(d => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}</SelectContent>
              </Select></div>
          ))}
        </CardContent></Card>

      <Card><CardHeader className="pb-3"><CardTitle className="text-base">{mode === 'create' ? 'Password & Status' : 'Status'}</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          {mode === 'create' && <>
            {field('password', 'Password', { type: 'password', required: true })}
            {field('confirmPassword', 'Confirm Password', { type: 'password', required: true })}
          </>}
          <div className="space-y-1.5"><Label htmlFor="um-status">Active</Label>
            <div className="flex items-center gap-2 h-10"><Switch id="um-status" checked={v.status === 'Active'} onCheckedChange={c => set('status', c ? 'Active' : 'Inactive')} />
              <span className="text-sm text-muted-foreground">{v.status}</span></div></div>
          {mode === 'create' && v.password && pwProblems.length > 0 && !show('password') && (
            <p className="text-xs text-muted-foreground sm:col-span-3">Password still needs {pwProblems.join(', ')}.</p>)}
        </CardContent></Card>

      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-xs text-muted-foreground">Saved on this screen only – SAP sync not connected yet.</p>
        <div className="flex gap-2 justify-end">
          <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
          <Button type="submit">{mode === 'create' ? 'Create User' : 'Save Changes'}</Button>
        </div>
      </div>
    </form>
  );
};

import { useEffect, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useSapPlants } from './useSapPlants';
import {
  displayNameOf, emptyWizard, validateStep1, validateStep2, validateStep3,
  type CreateUserWizardValues, type UmRole, type UmUser,
} from '@/lib/userManagement';

interface Props {
  open: boolean; onOpenChange: (o: boolean) => void;
  users: UmUser[]; roles: UmRole[];
  onCreate: (v: CreateUserWizardValues) => Promise<void> | void;
}
const STEPS = ['User Information', 'Application Access', 'Password Setting', 'Review'];

const Field = ({ id, label, help, error, children }: { id: string; label: string; help?: string; error?: string; children: React.ReactNode }) => (
  <div className="space-y-1.5">
    <Label htmlFor={id} className="text-muted-foreground">{label}</Label>
    {children}
    {error ? <p className="text-xs text-destructive">{error}</p> : help && <p className="text-xs text-muted-foreground">{help}</p>}
  </div>
);
const Info = ({ label, value, mono }: { label: string; value: string; mono?: boolean }) => (
  <div><p className="text-sm text-muted-foreground">{label}</p><p className={cn('text-base text-foreground break-words', mono && 'font-mono')}>{value || '—'}</p></div>
);

export const CreateUserWizard = ({ open, onOpenChange, users, roles, onCreate }: Props) => {
  const [step, setStep] = useState(0);
  const [v, setV] = useState<CreateUserWizardValues>(emptyWizard());
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const plants = useSapPlants(open);
  useEffect(() => { if (open) { setStep(0); setV(emptyWizard()); setErr({}); } }, [open]);

  const set = <K extends keyof CreateUserWizardValues>(k: K, val: CreateUserWizardValues[K]) => { setV(p => ({ ...p, [k]: val })); setErr(e => ({ ...e, [k]: '' })); };
  const setRow = (i: number, patch: Partial<{ plant: string; roleId: string }>) => {
    setV(p => ({ ...p, plantRoles: p.plantRoles.map((r, j) => j === i ? { ...r, ...patch } : r) })); setErr({});
  };
  const validate = (s: number) => s === 0 ? validateStep1(v, users) : s === 1 ? validateStep2(v) : s === 2 ? validateStep3(v) : {};
  const next = () => { const e = validate(step); setErr(e); if (Object.keys(e).length === 0) setStep(s => s + 1); };
  const goTo = (s: number) => { for (let i = 0; i < s; i++) { const e = validate(i); if (Object.keys(e).length) { setStep(i); setErr(e); return; } } setErr({}); setStep(s); };
  const submit = async () => {
    for (let i = 0; i < 3; i++) { const e = validate(i); if (Object.keys(e).length) { setStep(i); setErr(e); return; } }
    setBusy(true); try { await onCreate(v); } finally { setBusy(false); }
  };
  const roleName = (id: string) => roles.find(r => r.id === id)?.name ?? '';
  const name = displayNameOf(v);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
        <DialogHeader className="text-left">
          <DialogTitle className="text-2xl">Create User</DialogTitle>
          <DialogDescription className="text-base">
            Creates the application account and the SAP login record through the SAP login API. It does not create a standard SAP user. The account stays inactive unless SAP confirms the login was created.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {STEPS.map((s, i) => (
            <button key={s} type="button" onClick={() => i < step ? goTo(i) : i > step && goTo(i)}
              className={cn('flex items-center gap-2 rounded-md border px-3 py-2.5 text-left text-sm transition-colors',
                i === step ? 'border-primary bg-muted font-semibold text-foreground' : 'border-border bg-background text-muted-foreground hover:bg-muted/50')}>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-xs">
                {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>{s}
            </button>
          ))}
        </div>

        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="cu-id" label="Application User ID" help="Also the SAP login user ID." error={err.userId}>
              <Input id="cu-id" maxLength={12} value={v.userId} onChange={e => set('userId', e.target.value)} />
            </Field>
            <Field id="cu-dn" label="Display Name" help="Derived from first and last name.">
              <Input id="cu-dn" value={name} readOnly disabled className="bg-muted" />
            </Field>
            <Field id="cu-fn" label="First Name" error={err.firstName}>
              <Input id="cu-fn" maxLength={40} value={v.firstName} onChange={e => set('firstName', e.target.value)} />
            </Field>
            <Field id="cu-ln" label="Last Name" error={err.lastName}>
              <Input id="cu-ln" maxLength={40} value={v.lastName} onChange={e => set('lastName', e.target.value)} />
            </Field>
            <Field id="cu-em" label="Contact Email *" help="Used for contact only. Does not change how the user signs in." error={err.email}>
              <Input id="cu-em" type="email" maxLength={255} value={v.email} onChange={e => set('email', e.target.value)} />
            </Field>
            <Field id="cu-ph" label="Contact Number" error={err.phone}>
              <Input id="cu-ph" inputMode="numeric" maxLength={15} value={v.phone} onChange={e => set('phone', e.target.value.replace(/\D/g, ''))} />
            </Field>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4 border-t pt-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">SAP plant roles</h3>
              <Button type="button" variant="outline" onClick={() => setV(p => ({ ...p, plantRoles: [...p.plantRoles, { plant: '', roleId: '' }] }))}>
                <Plus className="h-4 w-4 mr-1" />Add role
              </Button>
            </div>
            {err.plantRoles && <p className="text-xs text-destructive">{err.plantRoles}</p>}
            {v.plantRoles.map((r, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-start gap-3">
                <Field id={`cu-p${i}`} label={`Plants ${i + 1}`} error={err[`plant${i}`]}>
                  <Select value={r.plant} onValueChange={val => setRow(i, { plant: val })}>
                    <SelectTrigger id={`cu-p${i}`}><SelectValue placeholder="Select plant" /></SelectTrigger>
                    <SelectContent>{plants.map(p => <SelectItem key={p.code} value={p.code}>{p.code}{p.name ? ` – ${p.name}` : ''}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field id={`cu-r${i}`} label={`Role ${i + 1}`} error={err[`role${i}`]}>
                  <Select value={r.roleId} onValueChange={val => setRow(i, { roleId: val })}>
                    <SelectTrigger id={`cu-r${i}`}><SelectValue placeholder={roles.length ? 'Select role' : 'Create a role first'} /></SelectTrigger>
                    <SelectContent>
                      {roles.length === 0
                        ? <div className="px-2 py-1.5 text-sm text-muted-foreground">Create a role first in Roles &amp; Permissions</div>
                        : roles.map(x => <SelectItem key={x.id} value={x.id}>{x.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
                <Button type="button" variant="ghost" size="icon" className="mt-7 text-muted-foreground" aria-label={`Remove role ${i + 1}`}
                  onClick={() => setV(p => ({ ...p, plantRoles: p.plantRoles.filter((_, j) => j !== i) }))}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="cu-act" label="Acting SAP User ID">
                <Input id="cu-act" value={v.userId.trim()} readOnly disabled className="bg-muted font-mono" />
              </Field>
              <Field id="cu-pw" label="Password" help="Exactly 10 characters; used for both application and SAP." error={err.password}>
                <Input id="cu-pw" type="password" maxLength={10} autoComplete="new-password" value={v.password} onChange={e => set('password', e.target.value)} />
              </Field>
              <Field id="cu-pw2" label="Confirm Password" error={err.confirmPassword}>
                <Input id="cu-pw2" type="password" maxLength={10} autoComplete="new-password" value={v.confirmPassword} onChange={e => set('confirmPassword', e.target.value)} />
              </Field>
            </div>
            <p className="text-sm text-muted-foreground">Assigning a role does not grant approval authority in SAP. SAP release strategies and codes remain controlled in SAP.</p>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-4 rounded-lg border p-6 sm:grid-cols-2">
            <Info label="Application User ID" value={v.userId.trim()} mono />
            <Info label="Display Name" value={name} />
            <Info label="Contact Email" value={v.email.trim()} />
            <Info label="Contact Number" value={v.phone.trim()} />
            <Info label="Plants" value={[...new Set(v.plantRoles.map(r => r.plant))].join(', ')} mono />
            <Info label="Acting SAP User ID" value={v.userId.trim()} mono />
            <Info label="SAP plant roles" value={v.plantRoles.map(r => `${r.plant}: ${roleName(r.roleId)}`).join(', ')} />
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <div className="flex gap-3">
            {step > 0 && <Button variant="outline" onClick={() => { setErr({}); setStep(s => s - 1); }}>Back</Button>}
            {step < 3 ? <Button onClick={next}>Next</Button> : <Button onClick={submit} disabled={busy}>{busy ? 'Creating…' : 'Create user'}</Button>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

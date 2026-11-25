import { useEffect, useState } from 'react';
import { Check, ChevronsUpDown, Plus, Trash2 } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { SAP_PLANTS } from '@/lib/sapPlantMaster';
import {
  displayNameOf, emptyWizard, validateStep1, validateStep2, validateStep3,
  type CreateUserWizardValues, type UmRole, type UmUser,
} from '@/lib/userManagement';

interface Props {
  open: boolean; onOpenChange: (o: boolean) => void;
  users: UmUser[]; roles: UmRole[];
  onCreate: (v: CreateUserWizardValues) => Promise<void> | void;
}
const BTN = 'h-[54px] px-6 text-lg';
const BTN_PRIMARY = 'h-[54px] px-6 text-lg font-semibold bg-primary-deep text-primary-foreground hover:bg-primary-deep/90';
const STEPS = ['User Information', 'Application Access', 'Password Setting', 'Review'];

const Field = ({ id, label, help, error, children }: { id: string; label: string; help?: string; error?: string; children: React.ReactNode }) => (
  <div className="space-y-1.5">
    <Label htmlFor={id} className="text-sm font-medium text-muted-foreground">{label}</Label>
    <div className={cn(error && '[&_input]:border-destructive [&_button]:border-destructive')}>{children}</div>
    {error ? <p className="text-sm text-destructive">{error}</p> : help && <p className="text-sm text-muted-foreground">{help}</p>}
  </div>
);
const Info = ({ label, value, mono }: { label: string; value: string; mono?: boolean }) => (
  <div><p className="text-sm text-muted-foreground">{label}</p><p className={cn('text-base text-foreground break-words', mono && 'font-mono')}>{value || '—'}</p></div>
);

const PlantPicker = ({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button id={id} type="button" role="combobox" aria-expanded={open}
          className="flex h-[52px] w-full items-center justify-between rounded-md border border-input bg-background px-4 text-base">
          <span className={cn(!value && 'text-muted-foreground')}>{value || 'Select plant'}</span>
          <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search plant code or name..." />
          <CommandList>
            <CommandEmpty>No plant found.</CommandEmpty>
            <CommandGroup>
              {SAP_PLANTS.map(p => (
                <CommandItem key={p.code} value={`${p.code} ${p.name}`} onSelect={() => { onChange(p.code); setOpen(false); }}>
                  <Check className={cn('mr-2 h-4 w-4', value === p.code ? 'opacity-100' : 'opacity-0')} />
                  <span className="font-mono mr-2">{p.code}</span><span className="text-muted-foreground">{p.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

export const CreateUserWizard = ({ open, onOpenChange, users, roles, onCreate }: Props) => {
  const [step, setStep] = useState(0);
  const [v, setV] = useState<CreateUserWizardValues>(emptyWizard());
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [askDiscard, setAskDiscard] = useState(false);
  const dirty = JSON.stringify(v) !== JSON.stringify(emptyWizard());
  const requestClose = () => dirty ? setAskDiscard(true) : onOpenChange(false);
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
    <>
    <Dialog open={open} onOpenChange={o => o ? onOpenChange(true) : requestClose()}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-[1150px] max-h-[94vh] overflow-y-auto rounded-xl p-6 sm:p-9 gap-6"
        onInteractOutside={e => e.preventDefault()}>
        <DialogHeader className="text-left">
          <DialogTitle className="text-2xl font-bold">Create User</DialogTitle>
          <DialogDescription className="text-base sm:text-lg leading-relaxed">
            Creates the application account and the SAP login record through the SAP login API. It does not create a standard SAP user. The account stays inactive unless SAP confirms the login was created.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {STEPS.map((s, i) => (
            <button key={s} type="button" onClick={() => goTo(i)}
              className={cn('flex items-center gap-2 h-[50px] rounded-md border px-3 text-left text-sm sm:text-base transition-colors',
                i === step ? 'border-primary-deep bg-muted font-semibold text-foreground' : 'border-border bg-background text-muted-foreground hover:bg-muted/50')}>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-xs">
                {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>{s}
            </button>
          ))}
        </div>

        {step === 0 && (
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <Field id="cu-id" label="Application User ID" help="Also the SAP login user ID." error={err.userId}>
              <Input className="h-[52px] px-4 text-base md:text-base" id="cu-id" maxLength={12} value={v.userId} onChange={e => set('userId', e.target.value)} />
            </Field>
            <Field id="cu-dn" label="Display Name" help="Derived from first and last name.">
              <Input id="cu-dn" value={name} readOnly disabled className="h-[52px] px-4 text-base md:text-base bg-muted disabled:opacity-100 text-muted-foreground" />
            </Field>
            <Field id="cu-fn" label="First Name" error={err.firstName}>
              <Input className="h-[52px] px-4 text-base md:text-base" id="cu-fn" maxLength={40} value={v.firstName} onChange={e => set('firstName', e.target.value)} />
            </Field>
            <Field id="cu-ln" label="Last Name" error={err.lastName}>
              <Input className="h-[52px] px-4 text-base md:text-base" id="cu-ln" maxLength={40} value={v.lastName} onChange={e => set('lastName', e.target.value)} />
            </Field>
            <Field id="cu-em" label="Contact Email *" help="Used for contact only. Does not change how the user signs in." error={err.email}>
              <Input className="h-[52px] px-4 text-base md:text-base" id="cu-em" type="email" maxLength={255} value={v.email} onChange={e => set('email', e.target.value)} />
            </Field>
            <Field id="cu-ph" label="Contact Number" error={err.phone}>
              <Input className="h-[52px] px-4 text-base md:text-base" id="cu-ph" inputMode="numeric" maxLength={15} value={v.phone} onChange={e => set('phone', e.target.value.replace(/\D/g, ''))} />
            </Field>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4 border-t pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">SAP plant roles</h3>
              <Button type="button" variant="outline" className="h-12 px-5 text-base" onClick={() => setV(p => ({ ...p, plantRoles: [...p.plantRoles, { plant: '', roleId: '' }] }))}>
                <Plus className="h-4 w-4 mr-1" />Add role
              </Button>
            </div>
            {err.plantRoles && <p className="text-xs text-destructive">{err.plantRoles}</p>}
            {v.plantRoles.map((r, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-start gap-3">
                <Field id={`cu-p${i}`} label={`Plants ${i + 1}`} error={err[`plant${i}`]}>
                  <PlantPicker id={`cu-p${i}`} value={r.plant} onChange={val => setRow(i, { plant: val })} />
                </Field>
                <Field id={`cu-r${i}`} label={`Role ${i + 1}`} error={err[`role${i}`]}>
                  <Select value={r.roleId} onValueChange={val => setRow(i, { roleId: val })}>
                    <SelectTrigger id={`cu-r${i}`} className="h-[52px] px-4 text-base md:text-base"><SelectValue placeholder={roles.length ? 'Select role' : 'Create a role first'} /></SelectTrigger>
                    <SelectContent>
                      {roles.length === 0
                        ? <div className="px-2 py-1.5 text-sm text-muted-foreground">Create a role first in Roles &amp; Permissions</div>
                        : roles.map(x => <SelectItem key={x.id} value={x.id}>{x.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
                <Button type="button" variant="ghost" size="icon" className="mt-9 text-muted-foreground" disabled={v.plantRoles.length <= 1} aria-label={`Remove role ${i + 1}`}
                  onClick={() => setV(p => ({ ...p, plantRoles: p.plantRoles.filter((_, j) => j !== i) }))}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              <Field id="cu-act" label="Acting SAP User ID">
                <Input id="cu-act" value={v.userId.trim()} readOnly disabled className="h-[52px] px-4 text-base md:text-base bg-muted font-mono disabled:opacity-100 text-muted-foreground" />
              </Field>
              <Field id="cu-pw" label="Password" help="Exactly 10 characters; used for both application and SAP." error={err.password}>
                <Input className="h-[52px] px-4 text-base md:text-base" id="cu-pw" type="password" maxLength={10} autoComplete="new-password" value={v.password} onChange={e => set('password', e.target.value)} />
              </Field>
              <Field id="cu-pw2" label="Confirm Password" error={err.confirmPassword}>
                <Input className="h-[52px] px-4 text-base md:text-base" id="cu-pw2" type="password" maxLength={10} autoComplete="new-password" value={v.confirmPassword} onChange={e => set('confirmPassword', e.target.value)} />
              </Field>
            </div>
            <p className="text-sm text-muted-foreground">Assigning a role does not grant approval authority in SAP. SAP release strategies and codes remain controlled in SAP.</p>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-4 rounded-lg border p-6 gap-x-8 sm:grid-cols-2">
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
          <Button variant="outline" className={BTN} onClick={requestClose}>Cancel</Button>
          <div className="flex gap-3">
            {step > 0 && <Button variant="outline" className={BTN} onClick={() => { setErr({}); setStep(s => s - 1); }}>Back</Button>}
            {step < 3 ? <Button className={BTN_PRIMARY} onClick={next}>Next</Button> : <Button className={BTN_PRIMARY} onClick={submit} disabled={busy}>{busy ? 'Creating…' : 'Create user'}</Button>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
    <AlertDialog open={askDiscard} onOpenChange={setAskDiscard}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Discard this user?</AlertDialogTitle>
          <AlertDialogDescription>The details you entered will be lost.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>No</AlertDialogCancel>
          <AlertDialogAction onClick={() => { setAskDiscard(false); onOpenChange(false); }}>Yes, discard</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
};

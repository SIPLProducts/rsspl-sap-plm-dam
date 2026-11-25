import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { EmptyState } from './EmptyState';
import { navSections } from '@/components/layout/AppSidebar';
import { PERMISSION_ACTIONS, type UmRole, type PermissionAction } from '@/lib/userManagement';
import { cn } from '@/lib/utils';

/** Screens are taken from the sidebar menu so nothing is hardcoded here. */
const useScreens = () => useMemo(() => navSections.flatMap(s => s.items.flatMap(i => i.children?.length
  ? i.children.map(c => ({ key: c.url, label: c.title, group: s.label }))
  : [{ key: i.url, label: i.title, group: s.label }])), []);

export const RolesPermissions = ({ roles, onChange, onDelete }: { roles: UmRole[]; onChange: (r: UmRole[]) => void; onDelete: (r: UmRole) => void }) => {
  const screens = useScreens();
  const [selId, setSelId] = useState<string | null>(null); const [name, setName] = useState(''); const [desc, setDesc] = useState(''); const [err, setErr] = useState('');
  const sel = roles.find(r => r.id === selId) ?? null;
  const add = () => {
    if (!name.trim()) return setErr('Role name is required');
    if (roles.some(r => r.name.trim().toLowerCase() === name.trim().toLowerCase())) return setErr('Role already exists');
    const r: UmRole = { id: crypto.randomUUID(), name: name.trim(), description: desc.trim(), permissions: {} };
    onChange([...roles, r]); setSelId(r.id); setName(''); setDesc(''); setErr('');
  };
  const toggle = (screen: string, a: PermissionAction) => {
    if (!sel) return;
    const cur = sel.permissions[screen] ?? [];
    const next = cur.includes(a) ? cur.filter(x => x !== a) : [...cur, a];
    onChange(roles.map(r => r.id === sel.id ? { ...r, permissions: { ...r.permissions, [screen]: next } } : r));
  };
  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Card><CardHeader className="pb-3"><CardTitle className="text-base">Roles</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2"><Label htmlFor="um-role-name">New role</Label>
            <Input id="um-role-name" placeholder="Role name" value={name} onChange={e => { setName(e.target.value); setErr(''); }} />
            <Input placeholder="Description (optional)" value={desc} onChange={e => setDesc(e.target.value)} />
            {err && <p className="text-xs text-destructive">{err}</p>}
            <Button className="w-full" onClick={add}><Plus className="h-4 w-4 mr-1" />Add Role</Button></div>
          {roles.length === 0 ? <EmptyState icon={ShieldCheck} title="No roles yet" hint="Add a role, then tick its permissions." /> : (
            <div className="space-y-1">{roles.map(r => (
              <div key={r.id} className={cn('flex items-center justify-between rounded-md border px-3 py-2 cursor-pointer', r.id === selId ? 'border-primary bg-primary/5' : 'hover:bg-muted/50')} onClick={() => setSelId(r.id)}>
                <div className="min-w-0"><p className="font-medium text-sm truncate">{r.name}</p>{r.description && <p className="text-xs text-muted-foreground truncate">{r.description}</p>}</div>
                <Button size="icon" variant="ghost" aria-label={`Delete ${r.name}`} className="text-destructive" onClick={e => { e.stopPropagation(); onDelete(r); }}><Trash2 className="h-4 w-4" /></Button>
              </div>))}</div>)}
        </CardContent></Card>
      <Card><CardHeader className="pb-3"><CardTitle className="text-base">{sel ? `Permissions – ${sel.name}` : 'Permissions'}</CardTitle></CardHeader>
        <CardContent>{!sel ? <EmptyState icon={ShieldCheck} title="Pick a role" hint="Select a role on the left to set what it can do on each screen." /> : (
          <div className="rounded-md border overflow-auto max-h-[60vh]"><Table>
            <TableHeader className="sticky top-0 bg-card z-10"><TableRow><TableHead>Screen</TableHead>{PERMISSION_ACTIONS.map(a => <TableHead key={a} className="text-center capitalize">{a}</TableHead>)}</TableRow></TableHeader>
            <TableBody>{screens.map(s => (
              <TableRow key={s.key}><TableCell><p className="text-sm font-medium">{s.label}</p><p className="text-[10px] text-muted-foreground uppercase">{s.group}</p></TableCell>
                {PERMISSION_ACTIONS.map(a => <TableCell key={a} className="text-center"><Checkbox aria-label={`${s.label} ${a}`} checked={(sel.permissions[s.key] ?? []).includes(a)} onCheckedChange={() => toggle(s.key, a)} /></TableCell>)}
              </TableRow>))}</TableBody></Table></div>)}
        </CardContent></Card>
    </div>
  );
};

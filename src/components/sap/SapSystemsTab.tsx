import { useEffect, useState } from 'react';
import { Server, Plus, Trash2, Save, Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  SapSystem, fetchSapSystems, upsertSapSystem, deleteSapSystem,
  loadSapSystems, saveSapSystemsCache, getActiveSapSystem, setActiveSapSystem,
} from '@/lib/sapConfig';

const ENVIRONMENTS = ['DEV', 'QAS', 'PRD', 'SANDBOX'];

const emptySystem = (): SapSystem => ({
  id: '', name: '', environment: 'DEV', baseUrl: '', sapClient: '100',
  username: '', password: '', description: '', isActive: false,
});

export function SapSystemsTab({ onChanged }: { onChanged?: () => void }) {
  const [systems, setSystems] = useState<SapSystem[]>(() => loadSapSystems());
  const [selectedId, setSelectedId] = useState<string>('');
  const [draft, setDraft] = useState<SapSystem>(emptySystem);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const list = await fetchSapSystems();
      if (cancelled) return;
      setSystems(list);
      const active = list.find(s => s.environment === getActiveSapSystem()) || list[0];
      if (active) { setSelectedId(active.id); setDraft(active); }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const select = (s: SapSystem) => { setSelectedId(s.id); setDraft(s); };

  const startNew = () => { setSelectedId(''); setDraft(emptySystem()); };

  const update = (patch: Partial<SapSystem>) => setDraft(prev => ({ ...prev, ...patch }));

  const save = async () => {
    if (!draft.environment.trim()) { toast.error('Environment is required'); return; }
    setSaving(true);
    try {
      const saved = await upsertSapSystem(draft);
      const list = await fetchSapSystems();
      setSystems(list);
      setSelectedId(saved.id);
      setDraft(saved);
      onChanged?.();
      toast.success('SAP system saved');
    } catch (e) {
      toast.error('Failed to save: ' + (e instanceof Error ? e.message : 'Unknown error'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (s: SapSystem) => {
    try {
      await deleteSapSystem(s.id);
      const list = systems.filter(x => x.id !== s.id);
      setSystems(list);
      saveSapSystemsCache(list);
      if (selectedId === s.id) startNew();
      onChanged?.();
      toast.success('SAP system removed');
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  const makeActive = async (s: SapSystem) => {
    setActiveSapSystem(s.environment);
    try {
      await Promise.all(systems.map(x => upsertSapSystem({ ...x, isActive: x.id === s.id })));
      const list = await fetchSapSystems();
      setSystems(list);
    } catch { /* local switch still applies */ }
    onChanged?.();
    toast.success(`Active SAP system: ${s.environment}`);
  };

  const activeLabel = getActiveSapSystem();

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
      <Card className="h-fit">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm">SAP Systems</CardTitle>
            </div>
            <Button size="sm" variant="ghost" className="h-7 gap-1 text-xs" onClick={startNew}>
              <Plus className="h-3.5 w-3.5" /> New
            </Button>
          </div>
          <CardDescription className="text-xs">Global connections shared by every endpoint.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {loading && <div className="flex items-center gap-2 text-xs text-muted-foreground py-4"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading…</div>}
          {!loading && systems.length === 0 && (
            <p className="text-xs text-muted-foreground py-4">No SAP systems yet. Create one to store the host and credentials once.</p>
          )}
          {systems.map(s => (
            <button
              key={s.id}
              onClick={() => select(s)}
              className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${selectedId === s.id ? 'border-primary bg-primary/5' : 'hover:bg-muted/60'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium truncate">{s.name || s.environment}</span>
                <Badge variant="outline" className="font-mono text-[10px]">{s.environment}</Badge>
              </div>
              <p className="text-[11px] text-muted-foreground truncate">{s.baseUrl || 'No base URL'}</p>
              {activeLabel === s.environment && (
                <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
                  <CheckCircle2 className="h-3 w-3" /> Active
                </span>
              )}
            </button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">SAP Connection</CardTitle>
          <CardDescription>Host, client and credentials used by all API endpoints of this environment.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Environment</Label>
              <Select value={draft.environment} onValueChange={v => update({ environment: v })}>
                <SelectTrigger><SelectValue placeholder="DEV" /></SelectTrigger>
                <SelectContent>{ENVIRONMENTS.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Display Name</Label>
              <Input value={draft.name} onChange={e => update({ name: e.target.value })} placeholder="SAP ECC Development" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>SAP Base URL</Label>
              <Input value={draft.baseUrl} onChange={e => update({ baseUrl: e.target.value })} placeholder="http://10.200.1.2:8000" />
              <p className="text-[11px] text-muted-foreground">Change this to point the whole app at another SAP system — no code changes needed.</p>
            </div>
            <div className="space-y-1.5">
              <Label>SAP Client</Label>
              <Input value={draft.sapClient} onChange={e => update({ sapClient: e.target.value })} placeholder="100" />
            </div>
            <div className="space-y-1.5">
              <Label>SAP Username</Label>
              <Input value={draft.username} onChange={e => update({ username: e.target.value })} placeholder="SAP_USER" autoComplete="off" />
            </div>
            <div className="space-y-1.5">
              <Label>SAP Password</Label>
              <div className="relative">
                <Input
                  type={showPass ? 'text' : 'password'}
                  value={draft.password}
                  onChange={e => update({ password: e.target.value })}
                  autoComplete="new-password"
                />
                <Button type="button" size="icon" variant="ghost" className="absolute right-1 top-1 h-7 w-7" onClick={() => setShowPass(v => !v)}>
                  {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Description</Label>
              <Textarea rows={2} value={draft.description} onChange={e => update({ description: e.target.value })} placeholder="Notes about this environment…" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button onClick={save} disabled={saving} className="gap-2">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save System
            </Button>
            {selectedId && activeLabel !== draft.environment && (
              <Button variant="outline" className="gap-2" onClick={() => makeActive(draft)}>
                <CheckCircle2 className="h-4 w-4" /> Set as Active
              </Button>
            )}
            {selectedId && (
              <Button variant="ghost" className="gap-2 text-destructive" onClick={() => remove(draft)}>
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

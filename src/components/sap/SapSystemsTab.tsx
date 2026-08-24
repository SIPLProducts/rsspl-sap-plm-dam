import { useEffect, useState } from 'react';
import {
  Database, Plus, Trash2, Save, Eye, EyeOff, Loader2, CheckCircle2,
  Activity, ShieldCheck, ChevronDown,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  SapSystem, SapApiConfig, fetchSapSystems, upsertSapSystem, deleteSapSystem,
  loadSapSystems, saveSapSystemsCache, getActiveSapSystem, setActiveSapSystem,
  loadMiddlewareSettings, callSapViaProxy,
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
  const [testing, setTesting] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);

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

  const select = (s: SapSystem) => { setSelectedId(s.id); setDraft(s); setShowPass(false); };

  const startNew = () => { setSelectedId(''); setDraft(emptySystem()); setShowPass(false); };

  const update = (patch: Partial<SapSystem>) => setDraft(prev => ({ ...prev, ...patch }));

  const stored = systems.find(s => s.id === selectedId);
  const passwordIsSet = !!stored?.password;

  const save = async () => {
    if (!draft.environment.trim()) { toast.error('Environment is required'); return; }
    setSaving(true);
    try {
      const payload: SapSystem = {
        ...draft,
        password: draft.password || stored?.password || '',
      };
      const saved = await upsertSapSystem(payload);
      const list = await fetchSapSystems();
      setSystems(list);
      setSelectedId(saved.id);
      setDraft(saved);
      onChanged?.();
      toast.success('SAP connection saved');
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
      if (selectedId === s.id) {
        if (list[0]) select(list[0]); else startNew();
      }
      onChanged?.();
      toast.success('SAP system removed');
    } catch {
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

  const testConnection = async () => {
    if (!draft.baseUrl.trim()) { toast.error('Enter a SAP Base URL first'); return; }
    setTesting(true);
    try {
      const mw = loadMiddlewareSettings();
      const probe: SapApiConfig = {
        id: 'connection-test',
        name: 'Connection test',
        system: draft.environment,
        baseUrl: draft.baseUrl,
        endpointPath: '/',
        method: 'GET',
        authType: 'Basic Auth',
        username: draft.username,
        password: draft.password || stored?.password || '',
        connectionMode: mw.connectionMode,
        connectionModeUrl: mw.middlewareUrl,
        connectionModePassword: mw.proxySecret,
        sapClient: draft.sapClient,
        timeout: mw.timeout,
        status: 'Active',
      };
      const res = await callSapViaProxy(probe);
      if (res.status > 0 && res.status < 500) {
        toast.success(`Reachable — SAP responded with HTTP ${res.status}`);
      } else {
        toast.error(`Connection failed (HTTP ${res.status}): ${String(res.body).slice(0, 160)}`);
      }
    } catch (e) {
      toast.error('Connection failed: ' + (e instanceof Error ? e.message : 'Unknown error'));
    } finally {
      setTesting(false);
    }
  };

  const activeLabel = getActiveSapSystem();

  return (
    <Card className="max-w-5xl">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">SAP Connection</CardTitle>
            </div>
            <CardDescription className="max-w-2xl">
              Base URL and technical-user credentials for the active SAP system. Endpoints that store a
              relative path (e.g. /sap/opu/odata/...) inherit this Base URL automatically — switching
              DEV → QAS is a one-field change.
            </CardDescription>
          </div>
          <Button variant="outline" className="gap-2" onClick={testConnection} disabled={testing}>
            {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Activity className="h-4 w-4" />}
            Test connection
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        )}

        {systems.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {systems.map(s => (
              <button
                key={s.id}
                onClick={() => select(s)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  selectedId === s.id ? 'border-primary bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                {s.environment}
                {activeLabel === s.environment && <CheckCircle2 className="h-3 w-3" />}
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Environment</Label>
            <Select value={draft.environment} onValueChange={v => update({ environment: v })}>
              <SelectTrigger><SelectValue placeholder="DEV" /></SelectTrigger>
              <SelectContent>{ENVIRONMENTS.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>SAP Base URL</Label>
            <Input value={draft.baseUrl} onChange={e => update({ baseUrl: e.target.value })} placeholder="http://10.200.1.2:8000" />
          </div>
          <div className="space-y-1.5">
            <Label>SAP Username</Label>
            <Input value={draft.username} onChange={e => update({ username: e.target.value })} placeholder="sipl_qm" autoComplete="off" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Label>SAP Password</Label>
              {passwordIsSet && (
                <Badge variant="secondary" className="gap-1 px-1.5 py-0 text-[10px]">
                  <ShieldCheck className="h-3 w-3" /> SET
                </Badge>
              )}
            </div>
            <div className="relative">
              <Input
                type={showPass ? 'text' : 'password'}
                value={draft.password}
                onChange={e => update({ password: e.target.value })}
                placeholder={passwordIsSet ? '•••••••• (leave blank to keep)' : 'Technical user password'}
                autoComplete="new-password"
              />
              <Button type="button" size="icon" variant="ghost" className="absolute right-1 top-1 h-7 w-7" onClick={() => setShowPass(v => !v)}>
                {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>
        </div>

        <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-1.5 px-2 text-xs text-muted-foreground">
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${advancedOpen ? 'rotate-180' : ''}`} />
              Advanced
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Display Name</Label>
                <Input value={draft.name} onChange={e => update({ name: e.target.value })} placeholder="SAP ECC Development" />
              </div>
              <div className="space-y-1.5">
                <Label>SAP Client</Label>
                <Input value={draft.sapClient} onChange={e => update({ sapClient: e.target.value })} placeholder="100" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Description</Label>
                <Textarea rows={2} value={draft.description} onChange={e => update({ description: e.target.value })} placeholder="Notes about this environment…" />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <div className="flex flex-wrap items-center gap-1">
            <Button variant="ghost" className="gap-2 text-muted-foreground" onClick={startNew}>
              <Plus className="h-4 w-4" /> Add another system
            </Button>
            {selectedId && activeLabel !== draft.environment && (
              <Button variant="ghost" className="gap-2" onClick={() => makeActive(draft)}>
                <CheckCircle2 className="h-4 w-4" /> Set as active
              </Button>
            )}
            {selectedId && (
              <Button variant="ghost" className="gap-2 text-destructive" onClick={() => remove(draft)}>
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            )}
          </div>
          <Button onClick={save} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save SAP connection
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

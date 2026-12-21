import { RingSpinner } from '@/components/shared/RingSpinner';
import { saveErrorMessage } from '@/lib/saveErrorMessage';
import { useEffect, useState } from 'react';
import {
  Database, Plus, Trash2, Save, Eye, EyeOff, CheckCircle2,
  ShieldCheck, Activity, ChevronDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  SapSystem, fetchSapSystems, upsertSapSystem, deleteSapSystem,
  loadSapSystems, saveSapSystemsCache, getActiveSapSystem, setActiveSapSystem,
  callSapViaProxy, loadMiddlewareSettings,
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
  const [passwordTouched, setPasswordTouched] = useState(false);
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
      if (active) { setSelectedId(active.id); setDraft({ ...active, password: '' }); }
      setPasswordTouched(false);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const storedPassword = systems.find(s => s.id === selectedId)?.password || '';

  const select = (s: SapSystem) => {
    setSelectedId(s.id);
    setDraft({ ...s, password: '' });
    setPasswordTouched(false);
    setShowPass(false);
  };

  const startNew = () => {
    setSelectedId('');
    setDraft(emptySystem());
    setPasswordTouched(true);
    setShowPass(false);
  };

  const update = (patch: Partial<SapSystem>) => setDraft(prev => ({ ...prev, ...patch }));

  const effectivePassword = () => (passwordTouched && draft.password ? draft.password : storedPassword);

  const save = async () => {
    if (!draft.environment.trim()) { toast.error('Environment is required'); return; }
    setSaving(true);
    try {
      const saved = await upsertSapSystem({ ...draft, password: effectivePassword() });
      const list = await fetchSapSystems();
      setSystems(list);
      setSelectedId(saved.id);
      setDraft({ ...saved, password: '' });
      setPasswordTouched(false);
      onChanged?.();
      toast.success('SAP connection saved');
    } catch (e) {
      toast.error('Failed to save: ' + saveErrorMessage(e));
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
      const res = await callSapViaProxy({
        id: 'sap-system-test',
        name: 'SAP system test',
        system: draft.environment,
        baseUrl: draft.baseUrl,
        endpointPath: '/sap/bc/ping',
        method: 'GET',
        authType: 'Basic Auth',
        username: draft.username,
        password: effectivePassword(),
        connectionMode: mw.connectionMode,
        connectionModeUrl: mw.middlewareUrl,
        connectionModePassword: mw.proxySecret,
        sapClient: draft.sapClient,
        timeout: mw.timeout || '30000',
        status: 'Active',
      });
      if (res.status === 200) {
        toast.success('Connected — login OK');
      } else if (res.status === 401) {
        // A middleware rejection happens before SAP; never infer SAP access from 401 alone.
        let middlewareError = '';
        try {
          const body = JSON.parse(res.body);
          if (typeof body?.error === 'string') middlewareError = body.error;
        } catch { /* SAP may return HTML or plain text instead of JSON. */ }
        if (middlewareError === 'Invalid or missing x-proxy-secret' || res.body.trim() === 'Invalid or missing x-proxy-secret') {
          toast.error('Middleware authentication failed: Proxy Secret mismatch. Check Middleware Configuration. SAP login was not tested.');
        } else if (Object.entries(res.headers || {}).some(([key, value]) =>
          key.toLowerCase() === 'www-authenticate' && /\bSAP\b/i.test(String(value))) ||
          /SAP (?:NetWeaver|Web Application Server|logon)|Logon failed/i.test(res.body)) {
          toast.error('SAP rejected authentication (HTTP 401). Check SAP Username, Password, Client and account status.');
        } else {
          toast.error('Authentication failed (HTTP 401). The response does not identify whether middleware or SAP rejected it. Check the proxy response and Middleware Configuration.');
        }
      } else if (res.status === 403 || res.status === 404) {
        toast.warning(`Ping check returned HTTP ${res.status} — login not verified. The ping service may be disabled or access denied; ask SAP Basis to check /sap/bc/ping in SICF. If this response is from the middleware, check its access settings.`);
      } else {
        toast.error(`Cannot verify SAP connection (HTTP ${res.status})`);
      }
    } catch (e) {
      toast.error('Cannot reach SAP: ' + saveErrorMessage(e));
    } finally {
      setTesting(false);
    }
  };

  const activeLabel = getActiveSapSystem();
  const isNew = !selectedId;

  return (
    <Card className="border-border/70">
      <CardHeader className="pb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <Database className="h-5 w-5 text-primary" />
              <CardTitle className="text-xl font-semibold tracking-tight">SAP Connection</CardTitle>
            </div>
            <CardDescription className="max-w-2xl leading-relaxed">
              Base URL and technical-user credentials for the active SAP system. Endpoints that store a
              relative path (e.g. <span className="font-mono text-[11px]">/sap/opu/odata/…</span>) inherit
              this Base URL automatically — switching DEV → QAS is a one-field change.
            </CardDescription>
          </div>
          <Button variant="outline" className="gap-2" onClick={testConnection} disabled={testing}>
            {testing ? <RingSpinner className="h-4 w-4 " /> : <Activity className="h-4 w-4" />}
            Test connection
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-8">
        {loading && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <RingSpinner className="h-3.5 w-3.5 " /> Loading systems…
          </div>
        )}

        {!loading && systems.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {systems.map(s => {
              const selected = selectedId === s.id;
              return (
                <div
                  key={s.id}
                  className={`group flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                    selected ? 'border-primary bg-primary/5 text-foreground' : 'border-border text-muted-foreground hover:bg-muted/60'
                  }`}
                >
                  <button type="button" onClick={() => select(s)} className="flex items-center gap-1.5 font-medium">
                    {activeLabel === s.environment && <CheckCircle2 className="h-3.5 w-3.5 text-primary" />}
                    <span className="font-mono">{s.environment}</span>
                    {s.name && <span className="text-muted-foreground">· {s.name}</span>}
                  </button>
                  {selected && (
                    <button
                      type="button"
                      aria-label={`Delete ${s.environment}`}
                      onClick={() => remove(s)}
                      className="ml-0.5 text-muted-foreground/70 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
            {isNew && (
              <Badge variant="secondary" className="rounded-full px-3 py-1.5 text-xs">New system</Badge>
            )}
          </div>
        )}

        <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Environment</Label>
            <Select value={draft.environment} onValueChange={v => update({ environment: v })}>
              <SelectTrigger className="h-11"><SelectValue placeholder="DEV" /></SelectTrigger>
              <SelectContent>{ENVIRONMENTS.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>SAP Base URL</Label>
            <Input
              className="h-11 font-mono text-sm"
              value={draft.baseUrl}
              onChange={e => update({ baseUrl: e.target.value })}
              placeholder="http://10.200.1.2:8000"
            />
          </div>

          <div className="space-y-2">
            <Label>SAP Username</Label>
            <Input
              className="h-11"
              value={draft.username}
              onChange={e => update({ username: e.target.value })}
              placeholder="sipl_qm"
              autoComplete="off"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label>SAP Password</Label>
              {storedPassword && (
                <Badge variant="secondary" className="gap-1 px-1.5 py-0 text-[10px] font-semibold">
                  <ShieldCheck className="h-3 w-3" /> SET
                </Badge>
              )}
            </div>
            <div className="relative">
              <Input
                className="h-11 pr-10"
                type={showPass ? 'text' : 'password'}
                value={draft.password}
                onChange={e => { setPasswordTouched(true); update({ password: e.target.value }); }}
                placeholder={storedPassword ? '•••••••• (leave blank to keep)' : 'Enter password'}
                autoComplete="new-password"
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="absolute right-1 top-1 h-9 w-9"
                onClick={() => setShowPass(v => !v)}
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>

        <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-1.5 px-0 text-xs text-muted-foreground hover:bg-transparent hover:text-foreground">
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${advancedOpen ? 'rotate-180' : ''}`} />
              Advanced
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4">
            <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Display Name</Label>
                <Input className="h-11" value={draft.name} onChange={e => update({ name: e.target.value })} placeholder="SAP ECC Development" />
              </div>
              <div className="space-y-2">
                <Label>SAP Client</Label>
                <Input className="h-11" value={draft.sapClient} onChange={e => update({ sapClient: e.target.value })} placeholder="100" />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Description</Label>
                <Textarea rows={2} value={draft.description} onChange={e => update({ description: e.target.value })} placeholder="Notes about this environment…" />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        <Separator />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" className="gap-1.5 px-2 text-sm" onClick={startNew}>
              <Plus className="h-4 w-4" /> Add another system
            </Button>
            {!isNew && activeLabel !== draft.environment && (
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => makeActive(draft)}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Set as active
              </Button>
            )}
          </div>
          <Button onClick={save} disabled={saving} className="gap-2">
            {saving ? <RingSpinner className="h-4 w-4 " /> : <Save className="h-4 w-4" />}
            Save SAP connection
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

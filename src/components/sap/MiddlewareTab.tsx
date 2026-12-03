import { RingSpinner } from '@/components/shared/RingSpinner';
import { saveErrorMessage } from '@/lib/saveErrorMessage';
import { useEffect, useState } from 'react';
import { Network, Save, Eye, EyeOff, Copy, Activity } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { MIDDLEWARE_PRESETS, applyPortToUrl, isReservedPort, presetForPort, checkMiddlewareHealth, type MiddlewareHealthResult } from '@/lib/middlewareHealth';
import { MiddlewareHealthBanner } from '@/components/sap/middleware/MiddlewareHealthBanner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  SapMiddlewareSettings, fetchMiddlewareSettings, saveMiddlewareSettings, loadMiddlewareSettings, resolveMiddlewareBase, isLoopbackMiddlewareUrl, detectSapGateway,
} from '@/lib/sapConfig';

export function MiddlewareTab({ onChanged }: { onChanged?: () => void }) {
  const [settings, setSettings] = useState<SapMiddlewareSettings>(() => loadMiddlewareSettings());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [checking, setChecking] = useState(false);
  const [health, setHealth] = useState<MiddlewareHealthResult | null>(null);

  const runHealthCheck = async () => {
    setChecking(true);
    try { setHealth(await checkMiddlewareHealth(settings.middlewareUrl)); } finally { setChecking(false); }
  };

  const setPort = (port: string) => setSettings(prev => ({ ...prev, middlewarePort: port, middlewareUrl: applyPortToUrl(prev.middlewareUrl, port) }));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const s = await fetchMiddlewareSettings();
      if (!cancelled) { setSettings(s); setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, []);

  const update = (patch: Partial<SapMiddlewareSettings>) => setSettings(prev => ({ ...prev, ...patch }));

  const save = async () => {
    setSaving(true);
    try {
      const saved = await saveMiddlewareSettings(settings);
      setSettings(saved);
      onChanged?.();
      toast.success('Middleware configuration saved');
    } catch (e) {
      toast.error('Failed to save: ' + saveErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const [gatewayMode, setGatewayMode] = useState<boolean | null>(null);
  useEffect(() => { detectSapGateway().then(setGatewayMode); }, []);
  const proxyEndpoint = `${resolveMiddlewareBase(settings.middlewareUrl) || 'http://127.0.0.1:<port>'}/proxy`;

  return (
    <Card className="max-w-3xl">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Network className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Node.js Middleware</CardTitle>
          </div>
          <Button variant="outline" size="sm" className="gap-2" onClick={runHealthCheck} disabled={checking}>
            {checking ? <RingSpinner className="h-4 w-4 " /> : <Activity className="h-4 w-4" />} Check middleware health
          </Button>
        </div>
        <CardDescription>
          How the app reaches SAP. Every endpoint inherits these values unless it overrides them.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {health && <MiddlewareHealthBanner result={health} />}
        {loading && (
          <div className="flex items-center gap-2 text-sm"><RingSpinner className="h-4 w-4 " /> Loading…</div>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Connection Mode</Label>
            <Select value={settings.connectionMode} onValueChange={v => update({ connectionMode: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Via Proxy Server">Via Proxy Server</SelectItem>
                <SelectItem value="Direct">Direct</SelectItem>
                <SelectItem value="VPN Tunnel">VPN Tunnel</SelectItem>
                <SelectItem value="Cloud Connector">Cloud Connector</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Deployment Mode</Label>
            <Select value={settings.deploymentMode} onValueChange={v => update({ deploymentMode: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Local">Local (on-premise)</SelectItem>
                <SelectItem value="Cloud">Cloud (hosted proxy)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Middleware Port</Label>
            <Input value={settings.middlewarePort} onChange={e => setPort(e.target.value)} placeholder="3009" />
            <div className="flex flex-wrap gap-1.5">
              {MIDDLEWARE_PRESETS.map(p => (
                <Button key={p.env} type="button" size="sm" variant={settings.middlewarePort === p.port ? 'default' : 'outline'} className="h-6 px-2 text-[11px]" onClick={() => setPort(p.port)}>
                  {p.env} · {p.port}
                </Button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {isReservedPort(settings.middlewarePort)
                ? <span className="text-destructive">Port {settings.middlewarePort} belongs to PR Hub — do not use it for DAM.</span>
                : presetForPort(settings.middlewarePort) ? `${presetForPort(settings.middlewarePort)!.label} middleware port` : 'Custom port'}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label>Request Timeout (ms)</Label>
            <Input value={settings.timeout} onChange={e => update({ timeout: e.target.value })} placeholder="30000" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Node.js Middleware URL</Label>
            <Input value={settings.middlewareUrl} onChange={e => update({ middlewareUrl: e.target.value })} placeholder="http://127.0.0.1:3009" />
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <span className="font-mono truncate">{gatewayMode === false ? 'Direct' : 'Server-side'}: POST {proxyEndpoint}</span>
              {(
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => { navigator.clipboard.writeText(proxyEndpoint); toast.success('Copied'); }}>
                  <Copy className="h-3 w-3" />
                </Button>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {gatewayMode === false
                ? 'Direct tunnel mode (no DAM server detected): the browser calls this URL with the proxy secret, as before. On your own servers use http://127.0.0.1:<port>.'
                : settings.middlewareUrl && !isLoopbackMiddlewareUrl(settings.middlewareUrl)
                ? <span className="text-destructive">Use the internal address http://127.0.0.1:&lt;port&gt;. Public, tunnel or /api/proxy addresses are not accepted by the server.</span>
                : 'Server-side middleware URL. The DAM server calls it on this machine; the browser never connects to it. DEV http://127.0.0.1:3009 · QAS http://127.0.0.1:3011 · PRD http://127.0.0.1:3013.'}
            </p>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <div className="flex items-center gap-2">
              <Label>Proxy Secret</Label>
              {settings.proxySecret && <Badge variant="outline" className="h-5 border-primary/40 bg-primary/10 px-1.5 text-[10px] text-primary">SET</Badge>}
            </div>
            <div className="relative">
              <Input
                type={showSecret ? 'text' : 'password'}
                value={settings.proxySecret}
                onChange={e => update({ proxySecret: e.target.value })}
                placeholder="Must match PROXY_SECRET in the middleware .env"
                autoComplete="new-password"
              />
              <Button type="button" size="icon" variant="ghost" className="absolute right-1 top-1 h-7 w-7" onClick={() => setShowSecret(v => !v)}>
                {showSecret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>
        </div>

        <Button onClick={save} disabled={saving} className="gap-2">
          {saving ? <RingSpinner className="h-4 w-4 " /> : <Save className="h-4 w-4" />} Save Configuration
        </Button>
      </CardContent>
    </Card>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle2, Download, PackageCheck, RefreshCw, Upload } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { confirmDialog } from '@/components/shared/ConfirmDialog';
import { getActiveSapSystem } from '@/lib/sapConfig';
import { shouldAutoApply, validateRelease, type SapConfigRelease } from '@/lib/sapConfigReleaseCore';
import {
  applyRelease, exportCurrentRelease, loadBundledRelease, probeLoginService, readReleaseStatus,
  type LoginServiceState, type ReleaseStatus,
} from '@/lib/sapConfigReleaseSync';

// One automatic attempt per page load, even if the screen mounts twice.
let autoApplyTried = false;

interface Props {
  /** True once the page has finished loading (and adding default) APIs, so the two never write at the same time. */
  ready: boolean;
  onApplied: () => void | Promise<void>;
}

const day = (iso?: string) => (iso ? new Date(iso).toLocaleString() : '');

export function ConfigReleasePanel({ ready, onApplied }: Props) {
  const [release, setRelease] = useState<SapConfigRelease | null>(null);
  const [origin, setOrigin] = useState<'bundled' | 'file'>('bundled');
  const [status, setStatus] = useState<ReleaseStatus | null>(null);
  const [login, setLogin] = useState<LoginServiceState | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [details, setDetails] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async (target: SapConfigRelease) => {
    try { setError(''); const next = await readReleaseStatus(target); setStatus(next); return next; }
    catch (e) { setError(e instanceof Error ? e.message : 'The saved APIs could not be compared with the release.'); return null; }
  }, []);

  const apply = useCallback(async (target: SapConfigRelease, from: 'bundled' | 'file', silent = false) => {
    setBusy(true);
    try {
      const result = await applyRelease(target, from);
      await onApplied();
      await refresh(target);
      if (result.failed.length) toast.error(`Release ${target.releaseId} was only partly applied`, { description: result.failed.slice(0, 3).join(' · ') });
      else if (result.inserted || result.updated || !silent) toast.success(`Release ${target.releaseId} applied`, { description: `${result.inserted} APIs added, ${result.updated} updated. Nothing was deleted.` });
    } catch (e) {
      if (!silent) toast.error(e instanceof Error ? e.message : 'The release could not be applied.');
    } finally { setBusy(false); }
  }, [onApplied, refresh]);

  useEffect(() => { probeLoginService().then(setLogin); }, []);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      try {
        const bundled = await loadBundledRelease();
        if (cancelled) return;
        setRelease(bundled); setOrigin('bundled');
        const current = await refresh(bundled);
        if (cancelled || !current || current.problems.length || autoApplyTried) return;
        autoApplyTried = true;
        if (shouldAutoApply(bundled, current.log, current.isSource)) await apply(bundled, 'bundled', true);
      } catch (e) { if (!cancelled) setError(e instanceof Error ? e.message : 'The bundled release could not be read.'); }
    })();
    return () => { cancelled = true; };
  }, [ready, refresh, apply]);

  const download = async () => {
    setBusy(true);
    try {
      const current = await exportCurrentRelease(getActiveSapSystem() || (status?.isSource ? 'DEV' : 'This environment'));
      const url = URL.createObjectURL(new Blob([`${JSON.stringify(current, null, 1)}\n`], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url; link.download = 'sapConfigRelease.json'; link.click();
      URL.revokeObjectURL(url);
      toast.success(`Release ${current.releaseId} downloaded`, { description: `${current.apis.length} APIs, without hosts, clients, credentials or middleware settings.` });
    } catch (e) { toast.error(e instanceof Error ? e.message : 'The release file could not be created.'); }
    finally { setBusy(false); }
  };

  const importFile = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as SapConfigRelease;
      const problems = validateRelease(parsed);
      if (problems.length) { toast.error('This release file was rejected', { description: problems.slice(0, 3).join(' · ') }); return; }
      setRelease(parsed); setOrigin('file');
      await refresh(parsed);
      setDetails(true);
    } catch { toast.error('This is not a configuration release file.'); }
    finally { if (fileInput.current) fileInput.current.value = ''; }
  };

  const confirmApply = async () => {
    if (!release || !status) return;
    const ok = await confirmDialog({
      title: `Apply release ${release.releaseId}?`,
      description: `${status.diff.missing.length} APIs will be added and ${status.diff.outdated.length} updated. Nothing is deleted, and SAP hosts, clients, credentials, middleware settings and on/off switches stay as they are here.`,
      confirmText: 'Apply release',
    });
    if (ok) await apply(release, origin);
  };

  const diff = status?.diff;
  const pending = (diff?.missing.length || 0) + (diff?.outdated.length || 0);
  const loginBad = login && login.state !== 'ok';

  return (
    <Card data-testid="config-release-panel">
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <PackageCheck className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold">Configuration release</span>
              {release && <Badge variant="secondary">{release.releaseId}</Badge>}
              {origin === 'file' && <Badge variant="outline">Imported file</Badge>}
              {status?.isSource && <Badge variant="outline">Source environment</Badge>}
            </div>
            {!status && !error && <p className="text-sm text-muted-foreground">Comparing saved APIs with the release…</p>}
            {error && <p className="text-sm text-destructive">{error}</p>}
            {status && status.problems.length > 0 && (
              <p className="text-sm text-destructive">This release is not valid and will not be applied: {status.problems[0]}</p>
            )}
            {status && !status.problems.length && diff && (
              <p className="text-sm text-muted-foreground" data-testid="config-release-summary">
                {pending === 0
                  ? <span className="inline-flex items-center gap-1 text-foreground"><CheckCircle2 className="h-4 w-4 text-primary" /> All {release?.apis.length} released APIs match.</span>
                  : <span className="inline-flex items-center gap-1 text-foreground"><AlertTriangle className="h-4 w-4 text-destructive" /> {diff.missing.length} missing here, {diff.outdated.length} different here.</span>}
                {' '}{diff.inactiveHere.length > 0 && `${diff.inactiveHere.length} switched off here. `}{diff.extras.length > 0 && `${diff.extras.length} saved only here.`}
              </p>
            )}
            {status && status.isSource && pending > 0 && origin === 'bundled' && (
              <p className="text-sm text-muted-foreground">APIs changed here since this release was produced. Download a new release file to carry them to QAS.</p>
            )}
            {status && !status.isSource && !status.log.available && (
              <p className="text-sm text-muted-foreground">Releases are not applied automatically here until the one-time release log setup has been run on this environment's database. Apply still works.</p>
            )}
            {status?.log.latest && (
              <p className="text-xs text-muted-foreground">Last applied here: {status.log.latest.release_id} on {day(status.log.latest.applied_at)}</p>
            )}
            {login && (
              <p className={`text-sm ${loginBad ? 'text-destructive' : 'text-muted-foreground'}`} data-testid="login-service-state">
                {login.state === 'ok' && `Login service is up to date and uses ${login.loginApi || '/pr/login/login'}.`}
                {login.state === 'outdated' && 'The login service on this server is older than this app. Update it with the login service file from this build.'}
                {login.state === 'problem' && login.message}
                {login.state === 'unreachable' && `The login service could not be reached (${login.message}).`}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {status && !status.problems.length && pending > 0 && (!status.isSource || origin === 'file') && (
              <Button size="sm" variant="success" disabled={busy} onClick={confirmApply}>Apply release</Button>
            )}
            {diff && (pending > 0 || diff.extras.length > 0 || diff.inactiveHere.length > 0) && (
              <Button size="sm" variant="outline" onClick={() => setDetails(true)}>Details</Button>
            )}
            <Button size="sm" variant="outline" className="gap-1.5" disabled={busy} onClick={download}><Download className="h-3.5 w-3.5" /> Download release file</Button>
            <Button size="sm" variant="outline" className="gap-1.5" disabled={busy} onClick={() => fileInput.current?.click()}><Upload className="h-3.5 w-3.5" /> Import release file</Button>
            <Button size="icon" variant="ghost" aria-label="Compare again" disabled={busy || !release} onClick={() => release && refresh(release)}><RefreshCw className="h-4 w-4" /></Button>
            <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" aria-label="Release file" onChange={e => importFile(e.target.files?.[0])} />
          </div>
        </div>
      </CardContent>

      <Dialog open={details} onOpenChange={setDetails}>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Release {release?.releaseId}</DialogTitle>
            <DialogDescription>Produced {day(release?.generatedAt)} from {release?.source?.label || 'another environment'}. Applying adds and updates APIs only.</DialogDescription>
          </DialogHeader>
          {diff && (
            <div className="space-y-4 text-sm">
              <ReleaseList title="Missing here (will be added)" rows={diff.missing.map(a => ({ name: a.name, method: a.method, note: a.endpointPath }))} />
              <ReleaseList title="Different here (will be updated)" rows={diff.outdated.map(o => ({ name: o.api.name, method: o.api.method, note: o.changes.join(', ') }))} />
              <ReleaseList title="Switched off here (left as is)" rows={diff.inactiveHere.map(a => ({ name: a.name, method: a.method, note: a.endpointPath }))} />
              <ReleaseList title="Saved only here (left as is)" rows={diff.extras.map(r => ({ name: String(r.name), method: String(r.method), note: String(r.endpoint_path || '') }))} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function ReleaseList({ title, rows }: { title: string; rows: { name: string; method: string; note: string }[] }) {
  if (!rows.length) return null;
  return (
    <section>
      <h3 className="mb-1 font-medium">{title} · {rows.length}</h3>
      <ul className="divide-y rounded-md border">
        {rows.map((r, i) => (
          <li key={`${r.name}|${r.method}|${i}`} className="flex flex-wrap items-baseline gap-x-2 px-3 py-1.5">
            <span className="font-medium">{r.name}</span>
            <Badge variant="outline" className="text-[10px]">{r.method}</Badge>
            <span className="min-w-0 break-all text-muted-foreground">{r.note}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

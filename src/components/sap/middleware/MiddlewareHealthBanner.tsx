import { CheckCircle2, XCircle } from 'lucide-react';
import type { MiddlewareHealthResult } from '@/lib/middlewareHealth';

export function MiddlewareHealthBanner({ result }: { result: MiddlewareHealthResult }) {
  if (result.online) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm">
        <span className="flex items-center gap-1.5 font-medium text-primary"><CheckCircle2 className="h-4 w-4" /> Middleware online</span>
        <span className="text-muted-foreground">Latency {result.latencyMs} ms</span>
        {result.port !== undefined && <span className="text-muted-foreground">Port {result.port}</span>}
        {result.version && <span className="text-muted-foreground">Version {result.version}</span>}
        {result.middlewareUrl && <span className="font-mono text-xs text-muted-foreground">{result.middlewareUrl} · checked server-side</span>}
        {result.secretConfigured === false && <span className="text-destructive">Secret not set on middleware</span>}
      </div>
    );
  }
  return (
    <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm">
      <span className="flex items-center gap-1.5 font-medium text-destructive"><XCircle className="h-4 w-4" /> Middleware offline</span>
      <p className="mt-1 text-xs text-muted-foreground">
        {result.error}. Check the DAM app server is running and the middleware service listens on this port.
      </p>
    </div>
  );
}

/** Isolated helpers for the Middleware settings screen: dedicated DAM ports and /health checks. */
import { resolveMiddlewareBase } from '@/lib/sapConfig';

export interface MiddlewarePreset { env: 'DEV' | 'QAS' | 'PRD'; label: string; port: string }

/** Dedicated DAM middleware ports. 3010/3012 belong to PR Hub and are never offered. */
export const MIDDLEWARE_PRESETS: MiddlewarePreset[] = [
  { env: 'DEV', label: 'Development', port: '3009' },
  { env: 'QAS', label: 'Quality', port: '3011' },
  { env: 'PRD', label: 'Production', port: '3013' },
];

export const RESERVED_PR_HUB_PORTS = ['3010', '3012'];

export const isReservedPort = (port: string) => RESERVED_PR_HUB_PORTS.includes(String(port).trim());

/** Replace (or add) the port in an absolute middleware URL; relative gateway paths (e.g. /api/proxy) are returned unchanged. */
export const applyPortToUrl = (url: string, port: string): string => {
  const trimmed = (url || '').trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    u.port = String(port).trim();
    return u.toString().replace(/\/$/, '');
  } catch {
    return trimmed;
  }
};

export const presetForPort = (port: string) => MIDDLEWARE_PRESETS.find(p => p.port === String(port).trim());

export interface MiddlewareHealthResult {
  online: boolean;
  latencyMs: number;
  httpStatus?: number;
  port?: number;
  version?: string;
  secretConfigured?: boolean;
  error?: string;
}

/** /api/proxy -> /api/proxy/health; blank or legacy tunnel URLs use the same-origin gateway. */
export const healthUrl = (middlewareUrl: string) => `${resolveMiddlewareBase(middlewareUrl)}/health`;

export async function checkMiddlewareHealth(
  middlewareUrl: string,
  timeoutMs = 8000,
  fetchImpl: typeof fetch = fetch,
): Promise<MiddlewareHealthResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = performance.now();
  try {
    const res = await fetchImpl(healthUrl(middlewareUrl), { method: 'GET', signal: controller.signal });
    const latencyMs = Math.round(performance.now() - started);
    let json: any = {};
    try { json = await res.json(); } catch { /* non-JSON */ }
    const online = res.ok && json?.ok === true;
    return {
      online, latencyMs, httpStatus: res.status,
      port: typeof json?.port === 'number' ? json.port : undefined,
      version: typeof json?.version === 'string' ? json.version : undefined,
      secretConfigured: typeof json?.secretConfigured === 'boolean' ? json.secretConfigured : undefined,
      error: online ? undefined : (res.ok ? 'Response is not a DAM middleware health reply' : `HTTP ${res.status}`),
    };
  } catch (e) {
    const aborted = (e as Error)?.name === 'AbortError';
    return { online: false, latencyMs: Math.round(performance.now() - started), error: aborted ? 'Timed out' : 'Cannot reach middleware (network/CORS)' };
  } finally {
    clearTimeout(timer);
  }
}

/** Isolated helpers for the Middleware settings screen: dedicated DAM ports and /health checks. */
import { SAP_GATEWAY_HEALTH, isLoopbackMiddlewareUrl, sapGatewayHeaders, detectSapGateway, sapGatewayMode, resolveMiddlewareBase } from '@/lib/sapConfig';

export interface MiddlewarePreset { env: 'DEV' | 'QAS' | 'PRD'; label: string; port: string }

/** Dedicated DAM middleware ports. 3010/3012 belong to PR Hub and are never offered. */
export const MIDDLEWARE_PRESETS: MiddlewarePreset[] = [
  { env: 'DEV', label: 'Development', port: '3009' },
  { env: 'QAS', label: 'Quality', port: '3011' },
  { env: 'PRD', label: 'Production', port: '3013' },
];

export const RESERVED_PR_HUB_PORTS = ['3010', '3012'];

export const isReservedPort = (port: string) => RESERVED_PR_HUB_PORTS.includes(String(port).trim());

/** Internal middleware address for a port: keeps the saved loopback host, otherwise http://127.0.0.1:<port>. */
export const applyPortToUrl = (url: string, port: string): string => {
  const p = String(port).trim();
  const trimmed = (url || '').trim();
  if (isLoopbackMiddlewareUrl(trimmed)) {
    try { const u = new URL(trimmed); u.port = p; return u.toString().replace(/\/$/, ''); } catch { /* fall through */ }
  }
  return p ? `http://127.0.0.1:${p}` : trimmed;
};

export const presetForPort = (port: string) => MIDDLEWARE_PRESETS.find(p => p.port === String(port).trim());

export interface MiddlewareHealthResult {
  online: boolean;
  latencyMs: number;
  httpStatus?: number;
  port?: number;
  version?: string;
  secretConfigured?: boolean;
  middlewareUrl?: string;
  error?: string;
}

/** Health is always checked by the server-side gateway; a typed loopback URL is checked before it is saved. */
export const healthUrl = (middlewareUrl: string) => sapGatewayMode() === false && resolveMiddlewareBase(middlewareUrl)
  ? `${resolveMiddlewareBase(middlewareUrl)}/health`
  : isLoopbackMiddlewareUrl(middlewareUrl)
  ? `${SAP_GATEWAY_HEALTH}?url=${encodeURIComponent(middlewareUrl.trim().replace(/\/+$/, ''))}`
  : SAP_GATEWAY_HEALTH;

export async function checkMiddlewareHealth(
  middlewareUrl: string,
  timeoutMs = 8000,
  fetchImpl: typeof fetch = fetch,
): Promise<MiddlewareHealthResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = performance.now();
  try {
    await detectSapGateway(fetchImpl);
    const res = await fetchImpl(healthUrl(middlewareUrl), { method: 'GET', headers: await sapGatewayHeaders(), signal: controller.signal });
    const latencyMs = Math.round(performance.now() - started);
    let json: any = {};
    try { json = await res.json(); } catch { /* non-JSON */ }
    const online = res.ok && json?.ok === true;
    return {
      online, latencyMs, httpStatus: res.status,
      port: typeof json?.port === 'number' ? json.port : undefined,
      version: typeof json?.version === 'string' ? json.version : undefined,
      secretConfigured: typeof json?.secretConfigured === 'boolean' ? json.secretConfigured : undefined,
      middlewareUrl: typeof json?.middlewareUrl === 'string' ? json.middlewareUrl : undefined,
      error: online ? undefined : (typeof json?.error === 'string' ? json.error : res.ok ? 'Response is not a DAM middleware health reply' : `HTTP ${res.status}`),
    };
  } catch (e) {
    const aborted = (e as Error)?.name === 'AbortError';
    return { online: false, latencyMs: Math.round(performance.now() - started), error: aborted ? 'Timed out' : sapGatewayMode() === false ? 'Cannot reach the middleware URL' : 'Cannot reach the DAM server-side gateway (/api/sap/health)' };
  } finally {
    clearTimeout(timer);
  }
}

import { describe, it, expect } from 'vitest';
import { resolveProxyEndpoint, DEFAULT_MIDDLEWARE_GATEWAY } from '@/lib/sapConfig';
import { healthUrl, applyPortToUrl } from '@/lib/middlewareHealth';

describe('same-origin middleware gateway', () => {
  it('relative /api/proxy sends SAP calls to /api/proxy/proxy', () => {
    expect(resolveProxyEndpoint('/api/proxy')).toBe('/api/proxy/proxy');
    expect(resolveProxyEndpoint('/api/proxy/')).toBe('/api/proxy/proxy');
  });
  it('health check resolves to /api/proxy/health', () => {
    expect(healthUrl('/api/proxy')).toBe('/api/proxy/health');
  });
  it('blank and old ngrok/onrender URLs fall back to the gateway', () => {
    expect(DEFAULT_MIDDLEWARE_GATEWAY).toBe('/api/proxy');
    expect(resolveProxyEndpoint('')).toBe('/api/proxy/proxy');
    expect(resolveProxyEndpoint('https://pulse.ngrok-free.app')).toBe('/api/proxy/proxy');
    expect(resolveProxyEndpoint('https://mb21sapapis.onrender.com')).toBe('/api/proxy/proxy');
    expect(healthUrl('https://abc.ngrok-free.dev')).toBe('/api/proxy/health');
  });
  it('port presets leave the relative gateway unchanged', () => {
    expect(applyPortToUrl('/api/proxy', '3013')).toBe('/api/proxy');
  });
});

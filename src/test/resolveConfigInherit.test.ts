import { it, expect } from 'vitest';
import { resolveConfig } from '@/lib/sapConfig';

it('ignores a stale per-API middleware URL like 261126 and uses Middleware Configuration', () => {
  localStorage.setItem('sap_middleware_settings', JSON.stringify({ middlewareUrl: 'https://mw.example.com', proxySecret: 's', connectionMode: 'VPN Tunnel', timeout: '30000' }));
  const r = resolveConfig({ connectionModeUrl: '261126', connectionModePassword: '', timeout: '30000' } as never);
  expect((r as { connectionModeUrl: string }).connectionModeUrl).toBe('https://mw.example.com');
});

import { describe, it, expect } from 'vitest';
import { describeTestNetworkError, parseProxyText } from '@/lib/sapTestError';
describe('sapTestError', () => {
  it('names the unreachable connection server origin', () => {
    const m = describeTestNetworkError(new TypeError('Failed to fetch'), 'https://abc.ngrok-free.dev/proxy');
    expect(m).toContain('https://abc.ngrok-free.dev');
    expect(m).not.toContain('Failed to fetch');
  });
  it('wraps non-JSON proxy replies', () => {
    expect(parseProxyText('<html>offline</html>', 404)).toEqual({ status: 404, body: '<html>offline</html>' });
  });
});
import { proxySecretHint } from '@/lib/sapTestError';
describe('proxySecretHint', () => {
  it('blames the card override only when the card has its own password', () => {
    const body = '{"error":"Invalid or missing x-proxy-secret"}';
    expect(proxySecretHint(401, body, true)).toContain('overrides');
    expect(proxySecretHint(401, body, false)).toContain('Middleware settings');
    expect(proxySecretHint(200, body, true)).toBe('');
  });
});

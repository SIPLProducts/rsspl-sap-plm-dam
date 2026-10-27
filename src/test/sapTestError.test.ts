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

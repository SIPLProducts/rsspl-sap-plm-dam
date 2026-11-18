import { describe, it, expect } from 'vitest';
import { resolveCreateRevision } from '@/lib/notificationRevision';

describe('resolveCreateRevision', () => {
  it('sends the configured Revision box value', () =>
    expect(resolveCreateRevision([{ key: 'REVISION', label: 'Revision' }], { REVISION: 'PM2026' }, '')).toBe('PM2026'));
  it('uses the local box when no configured box is shown', () =>
    expect(resolveCreateRevision([{ key: 'QMTXT' }], {}, 'PM2026')).toBe('PM2026'));
});

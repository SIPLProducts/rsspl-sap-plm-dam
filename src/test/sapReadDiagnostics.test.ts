import { describe, expect, it } from 'vitest';
import { createSingleFlight } from '@/lib/sapReadDiagnostics';

describe('Notification read single-flight lifecycle', () => {
  it('shares overlapping reads and permits a fresh refresh after completion', async () => {
    const read = createSingleFlight<number>();
    let calls = 0;
    const fetch = async () => ++calls;
    const first = read(fetch);
    expect(read(fetch)).toBe(first);
    expect(await first).toBe(1);
    expect(await read(fetch)).toBe(2);
  });

  it('releases a failed read so Retry is not stuck on a rejected promise', async () => {
    const read = createSingleFlight<number>();
    const failed = read(async () => { throw new Error('offline'); });
    await expect(failed).rejects.toThrow('offline');
    expect(await read(async () => 3)).toBe(3);
  });
});
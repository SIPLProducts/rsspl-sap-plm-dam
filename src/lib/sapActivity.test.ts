import { describe, expect, it } from 'vitest';
import { beginSapRequest, getSapActivity, isSapActivityScreen, trackSapRequest } from './sapActivity';

describe('SAP request activity', () => {
  it('stays busy until successful response processing completes', async () => {
    let complete: (value: string) => void = () => {};
    const response = new Promise<string>(resolve => { complete = resolve; });
    const pending = trackSapRequest(() => response);
    expect(getSapActivity()).toBe('loading');
    complete('received');
    expect(await pending).toBe('received');
    expect(getSapActivity()).toBe('idle');
  });

  it('cleans up on rejected network requests without changing the error', async () => {
    const error = new Error('Connection failed');
    await expect(trackSapRequest(async () => { throw error; })).rejects.toBe(error);
    expect(getSapActivity()).toBe('idle');
  });

  it('cleans up after an abort or timeout', async () => {
    await expect(trackSapRequest(async () => { throw new DOMException('Aborted', 'AbortError'); }))
      .rejects.toMatchObject({ name: 'AbortError' });
    expect(getSapActivity()).toBe('idle');
  });

  it('keeps concurrent reads active after a write completes', () => {
    const endRead = beginSapRequest();
    const endWrite = beginSapRequest('write');
    expect(getSapActivity()).toBe('processing');
    endWrite();
    expect(getSapActivity()).toBe('loading');
    endWrite();
    expect(getSapActivity()).toBe('loading');
    endRead();
    expect(getSapActivity()).toBe('idle');
  });

  it('preserves HTTP and SAP error results and clears activity', async () => {
    const reply = { status: 500, body: 'SAP rejection', headers: {} };
    expect(await trackSapRequest(async () => reply, 'write')).toBe(reply);
    expect(getSapActivity()).toBe('idle');
  });

  it('limits the layout badge to the four requested screen groups', () => {
    for (const path of ['/work-orders', '/notifications', '/order-confirmation', '/measuring-documents']) {
      expect(isSapActivityScreen(path)).toBe(true);
      expect(isSapActivityScreen(`${path}/display`)).toBe(true);
    }
    for (const path of ['/login', '/equipment', '/measuring-points', '/work-orders-other']) {
      expect(isSapActivityScreen(path)).toBe(false);
    }
  });
});
import { describe as d2, it as i2, expect as e2 } from 'vitest';
import { beginSapRequest as b2, getSapActivity as g2 } from './sapActivity';
d2('silent F4 requests', () => {
  i2('do not show the loading overlay', () => {
    const end = b2('silent');
    e2(g2()).toBe('idle');
    end();
  });
});

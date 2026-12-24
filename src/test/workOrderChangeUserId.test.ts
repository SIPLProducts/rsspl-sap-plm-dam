import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock('@/lib/sapConfig', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/sapConfig')>(), callSapViaProxy: mocks.send,
}));
import { buildChangeWorkOrderPayload, callChangeWorkOrder } from '@/lib/sapWorkOrderChange';
import type { SapApiConfig } from '@/lib/sapConfig';

const session = (user: unknown) => localStorage.setItem('sap_session', JSON.stringify({ user }));
beforeEach(() => { localStorage.clear(); mocks.send.mockReset(); mocks.send.mockResolvedValue({ status: 200, headers: {}, body: '[]' }); });

describe('Change Work Order current SAP user', () => {
  for (const wrapped of [false, true]) for (const array of [false, true]) {
    const row = { number: '42', text: '', zuser_id: 'STALE', SERVICES: [{ TAX_TARIF: '996600', SRV_LINE: '30', SER_ACT: 'CHANGE' }] };
    const target = array ? [row, { ...row, number: '43' }] : row;
    const payload = wrapped ? { update: target, EXTRA: 'keep' } : target;
    const config = { bodyTemplate: JSON.stringify(payload), bodyRootKey: wrapped ? 'update' : '', method: 'PUT' } as SapApiConfig;
    it(`attributes ${wrapped ? 'wrapped' : 'plain'} ${array ? 'array' : 'object'} submissions without changing other values`, async () => {
      session('  CURRENT_USER  ');
      await callChangeWorkOrder(config, payload);
      const sent = mocks.send.mock.calls[0][1];
      const expectedRow = { number: '42', text: '', SERVICES: row.SERVICES, ZUSER_ID: 'CURRENT_USER' };
      const expected = array ? [expectedRow, { ...expectedRow, number: '43' }] : expectedRow;
      expect(sent).toEqual(wrapped ? { update: expected, EXTRA: 'keep' } : expected);
      expect(row.zuser_id).toBe('STALE');
      expect(mocks.send.mock.calls[0][0].method).toBe('PUT');
    });
    it(`refreshes user at submission after ${wrapped ? 'wrapped' : 'plain'} ${array ? 'array' : 'object'} build`, async () => {
      session('FIRST');
      const built = buildChangeWorkOrderPayload(config, { OrderNumber: '42' }) as any;
      const header = wrapped ? built.update : built;
      expect((array ? header[0] : header).ZUSER_ID).toBe('FIRST');
      session('SECOND');
      await callChangeWorkOrder(config, built);
      const sent = mocks.send.mock.calls[0][1];
      const sentHeader = wrapped ? sent.update : sent;
      expect((array ? sentHeader[0] : sentHeader).ZUSER_ID).toBe('SECOND');
      expect((array ? header[0] : header).ZUSER_ID).toBe('FIRST');
    });
  }
  it('adds only header attribution in the itemized builder and overrides live/draft IDs', () => {
    session('LIVE_USER');
    const config = { bodyTemplate: JSON.stringify({ AUFNR: '42', ZUSER_ID: 'OLD', OPERATIONS: [], COMPONENTS: [] }) } as SapApiConfig;
    const screen = { OrderNumber: '42', ConfiguredPayload: { ZUSER_ID: 'DRAFT' }, SapResponse: { AUFNR: '42', ZUSER_ID: 'OLD_LIVE' } };
    const built = buildChangeWorkOrderPayload(config, screen) as any;
    expect(built.ZUSER_ID).toBe('LIVE_USER');
    expect(built.OPERATIONS).toEqual([]);
    expect(built.COMPONENTS).toEqual([]);
  });
  it('adds a missing itemized header ID without changing nested row actions or explicit clears', async () => {
    session('CURRENT');
    const payload = { AUFNR: '42', KTEXT: '', OPERATIONS: [{ OP_ACT: 'CHANGE', ACTIVITY: '0010', SERVICES: [{ SER_ACT: 'CREATE', TAX_TARIF: '996600', SRV_LINE: '30' }] }], COMPONENTS: [{ COM_ACT: 'DELETE', ITEMNO: '0010' }] };
    await callChangeWorkOrder({ method: 'PUT' } as SapApiConfig, payload);
    expect(mocks.send.mock.calls[0][1]).toEqual({ ...payload, ZUSER_ID: 'CURRENT' });
    expect(payload).not.toHaveProperty('ZUSER_ID');
  });
  for (const raw of [null, 'invalid JSON', '{}', '{"user":"  "}', '{"user":123}', '[]']) {
    it(`blocks Change without a usable SAP session: ${raw}`, async () => {
      if (raw !== null) localStorage.setItem('sap_session', raw);
      await expect(callChangeWorkOrder({} as SapApiConfig, { ZUSER_ID: 'TEMPLATE' })).rejects.toThrow('Sign in with your SAP account');
      expect(mocks.send).not.toHaveBeenCalled();
    });
  }
  it('adds a blank rather than a template user when building without a session', () => {
    const built = buildChangeWorkOrderPayload({ bodyTemplate: '{"number":"42","ZUSER_ID":"OLD"}' }, {}) as any;
    expect(built.ZUSER_ID).toBe('');
  });
});
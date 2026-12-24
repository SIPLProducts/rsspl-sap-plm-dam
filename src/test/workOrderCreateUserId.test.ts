import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock('@/lib/sapConfig', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/sapConfig')>(), callSapViaProxy: mocks.send,
}));
import { buildCreateWorkOrderPayload, callCreateWorkOrder } from '@/lib/sapWorkOrderCreate';
import type { SapApiConfig } from '@/lib/sapConfig';

const header = { AUART: 'ZM01', KTEXT: 'Keep description', ZUSER_ID: 'OLD_USER', OPERATIONS: [{ ACTIVITY: '0010' }], COMPONENTS: [{ MATNR: 'M1' }], SERVICES: [{ TAX_TARIF: '996600', SRV_LINE: '30' }] };
const session = (user: unknown) => localStorage.setItem('sap_session', JSON.stringify({ user }));
const config = (wrapped = false) => ({ method: 'POST', bodyRootKey: wrapped ? 'ORDER' : '', bodyTemplate: JSON.stringify(wrapped ? { ORDER: header, EXTRA: 'keep' } : header) }) as SapApiConfig;
beforeEach(() => { localStorage.clear(); mocks.send.mockReset(); mocks.send.mockResolvedValue({ status: 200, headers: {}, body: '[]' }); });

describe('Create Work Order current SAP user', () => {
  for (const wrapped of [false, true]) {
    it(`overrides the template ID in ${wrapped ? 'wrapped' : 'plain'} builders`, () => {
      session('  CURRENT_USER  ');
      const payload = buildCreateWorkOrderPayload(config(wrapped), {}) as any;
      const result = wrapped ? payload.ORDER : payload;
      expect(result.ZUSER_ID).toBe('CURRENT_USER');
      expect(result.KTEXT).toBe(header.KTEXT);
      expect(result.SERVICES).toEqual(header.SERVICES);
      expect(header.ZUSER_ID).toBe('OLD_USER');
    });
    it(`resolves a changed session at ${wrapped ? 'wrapped' : 'plain'} submission`, async () => {
      session('FIRST_USER');
      const payload = buildCreateWorkOrderPayload(config(wrapped), { Components: [{ ComponentNumber: 'M1', Quantity: 1 }] });
      const builtHeader = wrapped ? (payload as any).ORDER : payload;
      session('Second_User');
      await callCreateWorkOrder(config(wrapped), payload);
      const sent = mocks.send.mock.calls[0][1];
      const result = wrapped ? sent.ORDER : sent;
      expect(result.ZUSER_ID).toBe('Second_User');
      expect(result.OPERATIONS).toEqual(header.OPERATIONS);
      expect(result.COMPONENTS).toEqual((builtHeader as any).COMPONENTS);
      expect(result.COMPONENTS[0].MATNR).toBe('M1');
      expect(result.SERVICES).toEqual(header.SERVICES);
      if (wrapped) { expect(sent.EXTRA).toBe('keep'); expect(sent.ZUSER_ID).toBeUndefined(); }
    });
  }
  it('overrides a manually typed API Settings user ID', async () => {
    session('TEST_USER');
    await callCreateWorkOrder(config(), header);
    expect(mocks.send.mock.calls[0][1].ZUSER_ID).toBe('TEST_USER');
  });
  for (const raw of [null, 'invalid JSON', '{}', '{"user":"  "}', '{"user":123}', '[]']) {
    it(`blocks Create without a usable SAP session: ${raw}`, async () => {
      if (raw !== null) localStorage.setItem('sap_session', raw);
      await expect(callCreateWorkOrder(config(), header)).rejects.toThrow('Sign in with your SAP account');
      expect(mocks.send).not.toHaveBeenCalled();
    });
  }
  it('does not reuse a template ID when building without a session', () => {
    expect(buildCreateWorkOrderPayload(config(), {}).ZUSER_ID).toBe('');
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildOrderConfirmationPayload, callOrderConfirmation, normalizeOrderConfirmationPayload } from './sapOrderConfirmation';
import { callSapViaProxy } from './sapConfig';
vi.mock('./sapConfig', async importOriginal => ({ ...await importOriginal<typeof import('./sapConfig')>(), callSapViaProxy: vi.fn() }));
const config = { id: 'confirmation', method: 'POST', bodyTemplate: '{"AUFNRD":"","ZUSER_ID":"TEMPLATE"}' } as any;
const session = (user: unknown) => localStorage.setItem('sap_session', JSON.stringify({ user }));
beforeEach(() => { localStorage.clear(); vi.clearAllMocks(); vi.mocked(callSapViaProxy).mockResolvedValue({ status: 200, headers: {}, body: '[{"STATUS":"TRUE","MSGTXT":"Saved"}]' }); });
describe('single Create Order Confirmation user', () => {
  it('overrides template and form users while retaining normalized confirmation fields', () => {
    session(' CURRENT_USER ');
    const body = buildOrderConfirmationPayload(config, { AUFNRD: '7001', ZUSER_ID: 'STALE', zuser_id: 'OTHER', VORNR: '0030', ACT_WORK: '2.5', POSTG_DATE: '2026-12-24', LTXA1: 'Confirmed' });
    expect(body).toMatchObject({ ZUSER_ID: 'CURRENT_USER', AUFNRD: '7001', VORNR: '0030', ACT_WORK: 2.5, POSTG_DATE: '20261224', LTXA1: 'Confirmed' });
    expect(body).not.toHaveProperty('zuser_id');
  });
  it('adds the user even when the saved template has no user key', () => {
    session('NEW_USER');
    expect(buildOrderConfirmationPayload({ bodyTemplate: '{"AUFNRD":""}' }, { AUFNRD: '7002' }).ZUSER_ID).toBe('NEW_USER');
  });
  it('uses the latest session on each submission, not a previously built body', async () => {
    session('FIRST'); const body = buildOrderConfirmationPayload(config, { AUFNRD: '7003' });
    session('SECOND'); await callOrderConfirmation(config, body);
    expect(vi.mocked(callSapViaProxy).mock.calls[0][1]).toMatchObject({ AUFNRD: '7003', ZUSER_ID: 'SECOND' });
  });
  it('keeps a configured wrapper and its siblings across repeated builds and send', async () => {
    session('WRAPPED_USER');
    const wrapped = { ...config, bodyRootKey: 'CONFIRM', bodyTemplate: '{"CONFIRM":{"AUFNRD":"","ZUSER_ID":"OLD"},"EXTRA":"keep"}' };
    const body = buildOrderConfirmationPayload(wrapped, { AUFNRD: '7004', ACT_WORK: 3 });
    await callOrderConfirmation(wrapped, body);
    expect(vi.mocked(callSapViaProxy).mock.calls[0][1]).toMatchObject({ CONFIRM: { AUFNRD: '7004', ACT_WORK: 3, ZUSER_ID: 'WRAPPED_USER' }, EXTRA: 'keep' });
  });
  it.each([undefined, '', '   ', 123])('blocks submission with missing or invalid SAP user %s', async user => {
    if (user !== undefined) session(user);
    await expect(callOrderConfirmation(config, { AUFNRD: '7005', ZUSER_ID: 'STALE' })).rejects.toThrow('Sign in with your SAP account');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
  it('does not restore a draft user after logout', async () => {
    session('FIRST'); const body = buildOrderConfirmationPayload(config, { AUFNRD: '7006' }); localStorage.removeItem('sap_session');
    expect(normalizeOrderConfirmationPayload(body).ZUSER_ID).toBe('');
    await expect(callOrderConfirmation(config, body)).rejects.toThrow('Sign in with your SAP account');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
});

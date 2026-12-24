import { beforeEach, expect, it, vi } from 'vitest';
import { buildMassFetchPayload, callOrderConfirmationMassFetch, isMassFetchRequest } from './sapOrderConfirmation';
import { callSapViaProxy } from './sapConfig';
vi.mock('./sapConfig', async original => ({ ...await original<typeof import('./sapConfig')>(), callSapViaProxy: vi.fn() }));
const config = { method: 'POST', endpointPath: '/dam/iw41/confirmation', bodyTemplate: '{"ACTION":"MASS_FETCH","ORDER":"old","zuser_id":"old","EXTRA":"keep"}' } as any;
beforeEach(() => { localStorage.clear(); vi.clearAllMocks(); vi.mocked(callSapViaProxy).mockResolvedValue({ status: 200, headers: {}, body: '[]' }); });
it('adds current user and preserves template fields and selected order', () => {
  localStorage.setItem('sap_session', '{"user":" FIRST "}');
  expect(buildMassFetchPayload(config, ' 7001 ')).toEqual({ ACTION: 'MASS_FETCH', ORDER: '7001', EXTRA: 'keep', ZUSER_ID: 'FIRST' });
});
it('uses the latest user and preserves the exact typed Settings body except user aliases', async () => {
  localStorage.setItem('sap_session', '{"user":"FIRST"}');
  const body = buildMassFetchPayload(config, '7002');
  localStorage.setItem('sap_session', '{"user":"SECOND"}');
  await callOrderConfirmationMassFetch(config, '', { requestBody: { ...body, EXTRA: 'typed', zuser_id: 'stale' } });
  expect(vi.mocked(callSapViaProxy).mock.calls[0][1]).toEqual({ ACTION: 'MASS_FETCH', ORDER: '7002', EXTRA: 'typed', ZUSER_ID: 'SECOND' });
});
it.each([null, '', '   ', 123])('blocks missing or invalid user %s before sending', async user => {
  localStorage.setItem('sap_session', JSON.stringify({ user }));
  await expect(callOrderConfirmationMassFetch(config, '7001')).rejects.toThrow('Sign in with your SAP account');
  expect(callSapViaProxy).not.toHaveBeenCalled();
});
it('does not reuse a stale Settings ID after logout', async () => {
  await expect(callOrderConfirmationMassFetch(config, '', { requestBody: { ACTION: 'MASS_FETCH', ORDER: '7001', ZUSER_ID: 'OLD' } })).rejects.toThrow('Sign in');
  expect(callSapViaProxy).not.toHaveBeenCalled();
});
it('identifies Mass Fetch independently of its name and excludes other actions/methods', () => {
  expect(isMassFetchRequest(config, { ACTION: 'MASS_FETCH' })).toBe(true);
  for (const ACTION of ['MASS_CREATE', 'MASS_CANCEL', 'FETCH_DISPLAY', 'FETCH_CONFIRMATION_DETAIL', 'CANCEL_CONFIRMATION']) expect(isMassFetchRequest(config, { ACTION })).toBe(false);
  expect(isMassFetchRequest({ ...config, method: 'PUT' }, { ACTION: 'MASS_FETCH' })).toBe(false);
  expect(isMassFetchRequest({ ...config, bodyTemplate: '{"ACTION":"FETCH"}' }, { ORDER: '1' })).toBe(true);
});

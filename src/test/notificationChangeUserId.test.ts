import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildChangeNotificationPayload, callChangeNotification, shapeChangeNotificationPayload } from '@/lib/sapNotificationChange';
import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';
vi.mock('@/lib/sapConfig', async original => ({ ...await original<typeof import('@/lib/sapConfig')>(), callSapViaProxy: vi.fn() }));
const header = { QMNUM: '110000000633', QMTXT: '', ITEMS: [{ QLFDPOS: '1', OTGRP: 'G' }], CAUSE: [{ ITEM_SORT_NO: '1', CAUSE_CODE: 'C' }], TASK: [{ TASK_SORT_NO: '1', TASK_CODE: 'T' }], ACTIVITY: [{ ACT_SORT_NO: '1', ACT_CODE: 'A' }] };
const config = (value: unknown = header, key = 'CHANGE') => ({ method: 'PUT', bodyTemplate: JSON.stringify({ [key]: value }), bodyRootKey: key === 'CHANGE' ? '' : key, username: 'CONNECTION_USER' }) as SapApiConfig;
beforeEach(() => {
  localStorage.setItem('sap_session', JSON.stringify({ user: ' CURRENT_USER ' }));
  vi.mocked(callSapViaProxy).mockResolvedValue({ status: 200, headers: {}, body: '[{"STATUS":"TRUE","NUMBER":"200"}]' });
});
afterEach(() => { localStorage.removeItem('sap_session'); vi.resetAllMocks(); });
describe('Change Notification signed-in user ID', () => {
  it.each(['ZUSER_ID', 'zuser_id', 'Zuser_Id'])('overrides %s and preserves all other headers and collections', key => {
    const template = { ...header, [key]: 'STALE' };
    expect(buildChangeNotificationPayload(config(template), { CHANGE: { ...header, [key]: 'TYPED' } })).toEqual({ CHANGE: { ...header, ZUSER_ID: 'CURRENT_USER' } });
    expect(template[key]).toBe('STALE');
  });
  it('retains the ID through screen projection even when the template lacks it', () => {
    const built = buildChangeNotificationPayload(config(), { CHANGE: header });
    expect(shapeChangeNotificationPayload(built, header).CHANGE).toMatchObject({ ZUSER_ID: 'CURRENT_USER', QMNUM: header.QMNUM, QMTXT: '' });
  });
  it.each(['change', 'UPDATE'])('preserves configured root %s', async key => {
    await callChangeNotification(config(header, key), { [key]: header });
    expect(callSapViaProxy).toHaveBeenLastCalledWith(expect.objectContaining({ method: 'PUT' }), { [key]: { ...header, ZUSER_ID: 'CURRENT_USER' } });
  });
  it('uses the latest user after the CSRF handshake and writes once', async () => {
    vi.mocked(callSapViaProxy).mockImplementationOnce(async () => {
      localStorage.setItem('sap_session', JSON.stringify({ user: ' NEW_USER ' }));
      return { status: 200, headers: { 'x-csrf-token': 'fixture' }, body: '' };
    });
    await callChangeNotification(config(), { CHANGE: { ...header, ZUSER_ID: 'OLD_USER' } });
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
    expect(callSapViaProxy).toHaveBeenLastCalledWith(expect.objectContaining({ method: 'PUT', _csrfToken: 'fixture' }), { CHANGE: { ...header, ZUSER_ID: 'NEW_USER' } });
  });
  it('blocks the write if the user logs out during CSRF', async () => {
    vi.mocked(callSapViaProxy).mockImplementationOnce(async () => {
      localStorage.removeItem('sap_session');
      return { status: 200, headers: {}, body: '' };
    });
    await expect(callChangeNotification(config(), { CHANGE: header })).rejects.toThrow('Sign in with your SAP account before changing a Notification.');
    expect(callSapViaProxy).toHaveBeenCalledTimes(1);
    expect(callSapViaProxy).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET' }));
  });
  it.each([null, {}, { user: '' }, { user: ' ' }, { user: 123 }, { user: [] }, 'malformed'])('blocks invalid session %j before any request', async value => {
    localStorage.setItem('sap_session', value === 'malformed' ? 'not-json' : JSON.stringify(value));
    await expect(callChangeNotification(config({ ...header, ZUSER_ID: 'STALE' }), { CHANGE: header })).rejects.toThrow('Sign in with your SAP account before changing a Notification.');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
});
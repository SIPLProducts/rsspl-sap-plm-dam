import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildPostponeNotificationPayload, callPostponeNotification, selectNotificationPostponeConfig } from '@/lib/sapNotificationPostpone';
import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: vi.fn(), getActiveConfigs: () => [] }));
const config: SapApiConfig = {
  id: 'put', name: 'Change Notification', method: 'PUT', status: 'Active',
  baseUrl: 'https://sap.test', endpointPath: '/dam/notification/notification?sap-client=300',
  username: '', password: '', authType: '', sapClient: '300', timeout: '100', connectionMode: '', connectionModeUrl: '', connectionModePassword: '',
  bodyTemplate: '{"CHANGE":{"QMNUM":"sample","QMTXT":"unchanged"}}',
};
const csrf = { status: 200, headers: { 'x-csrf-token': 'test-token', 'set-cookie': 'session=test; Path=/' }, body: '' };
const data = { status: 'TRUE', message: 'Live SAP message', action: 'POSTPONE', notificationNumber: '160000001186', notificationStatus: 'NOPO', systemStatus: 'NOPO', userStatus: '' };
beforeEach(() => localStorage.setItem('sap_session', JSON.stringify({ user: ' POSTPONE_USER ' })));
afterEach(() => { vi.resetAllMocks(); localStorage.removeItem('sap_session'); });

describe('Notification Postpone', () => {
  it('uses selected values and the top-level action contract with the signed-in user', () => {
    expect(buildPostponeNotificationPayload('123', ' POSTPONE_USER ')).toEqual({ ACTION: 'POSTPONE', QMNUM: '000000000123', ZUSER_ID: 'POSTPONE_USER' });
    for (const id of ['', '0', 'abc', '1234567890123']) expect(() => buildPostponeNotificationPayload(id, 'POSTPONE_USER')).toThrow();
    expect(() => buildPostponeNotificationPayload('123', ' ')).toThrow('Sign in with your SAP account');
  });
  it('prefers an explicit active Postpone template without mutating Change settings', () => {
    const dedicated = { ...config, id: 'postpone', bodyTemplate: '{"ACTION":"POSTPONE","QMNUM":""}' };
    expect(selectNotificationPostponeConfig([config, dedicated])?.id).toBe('postpone');
    expect(selectNotificationPostponeConfig([config])).toBe(config);
    expect(selectNotificationPostponeConfig([{ ...config, status: 'Inactive' }])).toBeUndefined();
    expect(() => selectNotificationPostponeConfig([dedicated, { ...dedicated, id: 'other' }])).toThrow('Multiple');
  });
  it('uses the current SAP session user for each Postpone request', async () => {
    localStorage.setItem('sap_session', JSON.stringify({ user: 'FIRST_USER' }));
    vi.mocked(callSapViaProxy)
      .mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(data) })
      .mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(data) });
    await callPostponeNotification(config, data.notificationNumber);
    localStorage.setItem('sap_session', JSON.stringify({ user: 'SECOND_USER' }));
    await callPostponeNotification(config, data.notificationNumber);
    expect(callSapViaProxy).toHaveBeenNthCalledWith(2, expect.objectContaining({ method: 'PUT' }), { ACTION: 'POSTPONE', QMNUM: data.notificationNumber, ZUSER_ID: 'FIRST_USER' });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(4, expect.objectContaining({ method: 'PUT' }), { ACTION: 'POSTPONE', QMNUM: data.notificationNumber, ZUSER_ID: 'SECOND_USER' });
    expect(callSapViaProxy).toHaveBeenCalledTimes(4);
  });
  it.each([
    { label: 'missing', value: undefined },
    { label: 'blank', value: JSON.stringify({ user: ' ' }) },
    { label: 'malformed', value: 'not-json' },
    { label: 'non-string', value: JSON.stringify({ user: 42 }) },
  ])('does not postpone with a $label SAP session or a connection-user fallback', async ({ value }) => {
    if (value === undefined) localStorage.removeItem('sap_session');
    else localStorage.setItem('sap_session', value);
    await expect(callPostponeNotification({ ...config, username: 'CONNECTION_USER' }, data.notificationNumber)).rejects.toThrow('Sign in with your SAP account');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
  it('fetches a token then submits exactly one PUT without a CHANGE wrapper and preserves live response values', async () => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(data) });
    const result = await callPostponeNotification(config, data.notificationNumber);
    expect(callSapViaProxy).toHaveBeenNthCalledWith(1, { ...config, method: 'GET', bodyTemplate: '' });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(2, expect.objectContaining({ method: 'PUT', _csrfToken: 'test-token', _csrfCookie: 'session=test' }), { ACTION: 'POSTPONE', QMNUM: data.notificationNumber, ZUSER_ID: 'POSTPONE_USER' });
    expect(result).toMatchObject({ success: true, message: data.message, data });
    expect(config.bodyTemplate).toContain('CHANGE');
  });
  it('does not send a write after an unsuccessful authorization handshake', async () => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce({ ...csrf, headers: {} });
    await expect(callPostponeNotification(config, data.notificationNumber)).rejects.toThrow('No Postpone request');
    expect(callSapViaProxy).toHaveBeenCalledTimes(1);
  });
  it.each([
    { ...data, status: 'FALSE' }, { ...data, notificationNumber: '999' },
    { ...data, action: 'COMPLETE' }, { ...data, status: '' },
  ])('rejects unconfirmed or mismatched business results without replaying PUT', async body => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(body) });
    expect((await callPostponeNotification(config, data.notificationNumber)).success).toBe(false);
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it('keeps timeout outcomes unconfirmed without replaying', async () => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 504, headers: {}, body: 'timed out' });
    const result = await callPostponeNotification(config, data.notificationNumber);
    expect(result.success).toBe(false);
    expect(result.message).toContain('unconfirmed');
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
});
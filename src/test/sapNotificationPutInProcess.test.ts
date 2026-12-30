import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildNotificationPutInProcessPayload, callPutNotificationInProcess, selectNotificationPutInProcessConfig } from '@/lib/sapNotificationPutInProcess';
import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: vi.fn(), getActiveConfigs: () => [], getActiveSapSystem: () => '', loadSapConfigs: () => [], resolveConfig: (config: unknown) => config }));
const config: SapApiConfig = {
  id: 'change', name: 'Change Notification', method: 'PUT', status: 'Active',
  baseUrl: 'https://sap.test', endpointPath: '/dam/notification/notification?sap-client=300',
  username: '', password: '', authType: '', sapClient: '300', timeout: '100', connectionMode: '', connectionModeUrl: '', connectionModePassword: '',
  bodyTemplate: '{"CHANGE":{"QMNUM":"sample","QMTXT":"unchanged"}}',
};
const csrf = { status: 200, headers: { 'X-CSRF-Token': 'test-token', 'set-cookie': 'session=test; Path=/' }, body: '' };
const data = { status: 'TRUE', message: 'SAP put the selected notification in process.', action: 'PUT_IN_PROCESS', notificationNumber: '987654321', notificationStatus: 'OSTS, NOPR', systemStatus: 'NOPR OSTS', userStatus: '' };
beforeEach(() => localStorage.setItem('sap_session', JSON.stringify({ user: ' RELEASE_USER ' })));
afterEach(() => { vi.resetAllMocks(); localStorage.removeItem('sap_session'); });

describe('Notification Put in Process', () => {
  it('builds the top-level action contract with the signed-in user', () => {
    expect(buildNotificationPutInProcessPayload('987654321', ' RELEASE_USER ')).toEqual({ ACTION: 'PUT_IN_PROCESS', QMNUM: '000987654321', ZUSER_ID: 'RELEASE_USER' });
    for (const id of ['', '000', 'abc', '1234567890123']) expect(() => buildNotificationPutInProcessPayload(id, 'RELEASE_USER')).toThrow();
    expect(() => buildNotificationPutInProcessPayload('123', ' ')).toThrow('Sign in with your SAP account');
  });
  it('prefers its dedicated API without borrowing another action or changing templates', () => {
    const dedicated = { ...config, id: 'flag', bodyTemplate: '{"ACTION":"PUT_IN_PROCESS","QMNUM":""}' };
    const postpone = { ...config, id: 'postpone', bodyTemplate: '{"ACTION":"POSTPONE"}' };
    const setFlag = { ...config, id: 'set', bodyTemplate: '{"ACTION":"SET_DELETE_FLAG"}' };
    expect(selectNotificationPutInProcessConfig([setFlag])).toBeUndefined();
    expect(selectNotificationPutInProcessConfig([config, postpone, dedicated])).toBe(dedicated);
    expect(selectNotificationPutInProcessConfig([config, postpone])).toBe(config);
    expect(selectNotificationPutInProcessConfig([postpone])).toBeUndefined();
    expect(selectNotificationPutInProcessConfig([{ ...config, status: 'Inactive' }])).toBeUndefined();
    expect(selectNotificationPutInProcessConfig([{ ...config, bodyTemplate: 'invalid' }])).toBeUndefined();
    expect(() => selectNotificationPutInProcessConfig([dedicated, { ...dedicated, id: 'other' }])).toThrow('Multiple');
    expect(() => selectNotificationPutInProcessConfig([config, { ...config, id: 'other' }])).toThrow('Multiple');
    expect(config.bodyTemplate).toContain('CHANGE');
  });
  it('uses the current SAP session user for each Release request', async () => {
    localStorage.setItem('sap_session', JSON.stringify({ user: 'FIRST_USER' }));
    vi.mocked(callSapViaProxy)
      .mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(data) })
      .mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(data) });
    await callPutNotificationInProcess(config, data.notificationNumber);
    localStorage.setItem('sap_session', JSON.stringify({ user: 'SECOND_USER' }));
    await callPutNotificationInProcess(config, data.notificationNumber);
    expect(callSapViaProxy).toHaveBeenNthCalledWith(2, expect.objectContaining({ method: 'PUT' }), { ACTION: 'PUT_IN_PROCESS', QMNUM: '000987654321', ZUSER_ID: 'FIRST_USER' });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(4, expect.objectContaining({ method: 'PUT' }), { ACTION: 'PUT_IN_PROCESS', QMNUM: '000987654321', ZUSER_ID: 'SECOND_USER' });
    expect(callSapViaProxy).toHaveBeenCalledTimes(4);
  });
  it.each([
    { label: 'missing', value: undefined },
    { label: 'blank', value: JSON.stringify({ user: ' ' }) },
    { label: 'malformed', value: 'not-json' },
    { label: 'non-string', value: JSON.stringify({ user: 42 }) },
  ])('does not release with a $label SAP session or a connection-user fallback', async ({ value }) => {
    if (value === undefined) localStorage.removeItem('sap_session');
    else localStorage.setItem('sap_session', value);
    await expect(callPutNotificationInProcess({ ...config, username: 'CONNECTION_USER' }, data.notificationNumber)).rejects.toThrow('Sign in with your SAP account');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
  it('fetches a CSRF session then writes once and retains complete returned statuses', async () => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(data) });
    expect(await callPutNotificationInProcess(config, data.notificationNumber)).toMatchObject({ success: true, message: data.message, data });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(1, { ...config, method: 'GET', bodyTemplate: '' });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(2, expect.objectContaining({ method: 'PUT', _csrfToken: 'test-token', _csrfCookie: 'session=test' }), { ACTION: 'PUT_IN_PROCESS', QMNUM: '000987654321', ZUSER_ID: 'RELEASE_USER' });
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it.each([{ ...csrf, headers: {} }, { ...csrf, status: 403 }, { ...csrf, headers: { 'x-csrf-token': 'Required' } }])('does not write after an invalid handshake', async handshake => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(handshake);
    await expect(callPutNotificationInProcess(config, data.notificationNumber)).rejects.toThrow('No Put in Process request');
    expect(callSapViaProxy).toHaveBeenCalledTimes(1);
  });
  it.each([{ ...data, status: 'FALSE' }, { ...data, status: '' }, { ...data, notificationNumber: '999' }, { ...data, action: 'REPUT_IN_PROCESS' }])('rejects unconfirmed/mismatched results even with HTTP 200', async body => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(body) });
    const result = await callPutNotificationInProcess(config, data.notificationNumber);
    expect(result.success).toBe(false);
    expect(result.message).toContain('did not confirm');
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it('keeps failed writes unconfirmed without replaying', async () => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 504, headers: {}, body: 'timed out' });
    const result = await callPutNotificationInProcess(config, data.notificationNumber);
    expect(result.success).toBe(false);
    expect(result.message).toContain('unconfirmed');
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it('rejects unsupported methods before any request', async () => {
    await expect(callPutNotificationInProcess({ ...config, method: 'POST' }, '123')).rejects.toThrow('PUT');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
});
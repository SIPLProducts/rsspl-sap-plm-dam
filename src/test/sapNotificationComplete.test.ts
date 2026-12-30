import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildNotificationCompletePayload, callCompleteNotification, selectNotificationCompleteConfig } from '@/lib/sapNotificationComplete';
import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: vi.fn(), getActiveConfigs: () => [] }));
const config: SapApiConfig = {
  id: 'change', name: 'Change Notification', method: 'PUT', status: 'Active',
  baseUrl: 'https://sap.test', endpointPath: '/dam/notification/notification?sap-client=300',
  username: '', password: '', authType: '', sapClient: '300', timeout: '100', connectionMode: '', connectionModeUrl: '', connectionModePassword: '',
  bodyTemplate: '{"CHANGE":{"QMNUM":"sample","QMTXT":"unchanged"}}',
};
const csrf = { status: 200, headers: { 'X-CSRF-Token': 'test-token', 'set-cookie': 'session=test; Path=/' }, body: '' };
const data = { status: 'TRUE', message: 'SAP completed the selected notification.', action: 'COMPLETE', notificationNumber: '987654321', notificationStatus: 'ATCO, NOCO', systemStatus: 'ATCO NOCO', userStatus: '' };
beforeEach(() => localStorage.setItem('sap_session', JSON.stringify({ user: ' COMPLETE_USER ' })));
afterEach(() => { vi.resetAllMocks(); localStorage.removeItem('sap_session'); });

describe('Notification Complete', () => {
  it('uses the selected ID with the top-level action contract and signed-in user', () => {
    expect(buildNotificationCompletePayload('110000000723', { refDate: '20261203', refTime: '124902' }, ' COMPLETE_USER ')).toEqual({ ACTION: 'COMPLETE', QMNUM: '110000000723', REFDATE: '20261203', REFTIME: '124902', ZUSER_ID: 'COMPLETE_USER' });
    expect(buildNotificationCompletePayload('987654321', undefined, 'COMPLETE_USER')).toMatchObject({ ACTION: 'COMPLETE', QMNUM: '000987654321', ZUSER_ID: 'COMPLETE_USER' });
    for (const ref of [{ refDate: '20261332', refTime: '124902' }, { refDate: '20261203', refTime: '250000' }, { refDate: '', refTime: '' }]) expect(() => buildNotificationCompletePayload('123', ref, 'COMPLETE_USER')).toThrow('Reference date');
    for (const id of ['', '000', 'abc', '1234567890123']) expect(() => buildNotificationCompletePayload(id, undefined, 'COMPLETE_USER')).toThrow();
    expect(() => buildNotificationCompletePayload('123', undefined, ' ')).toThrow('Sign in with your SAP account');
  });
  it('prefers its dedicated API without borrowing another action or changing templates', () => {
    const dedicated = { ...config, id: 'flag', bodyTemplate: '{"ACTION":"COMPLETE","QMNUM":""}' };
    const postpone = { ...config, id: 'postpone', bodyTemplate: '{"ACTION":"POSTPONE"}' };
    const setFlag = { ...config, id: 'set', bodyTemplate: '{"ACTION":"SET_DELETE_FLAG"}' };
    expect(selectNotificationCompleteConfig([setFlag])).toBeUndefined();
    expect(selectNotificationCompleteConfig([config, postpone, dedicated])).toBe(dedicated);
    expect(selectNotificationCompleteConfig([config, postpone])).toBe(config);
    expect(selectNotificationCompleteConfig([postpone])).toBeUndefined();
    expect(selectNotificationCompleteConfig([{ ...config, status: 'Inactive' }])).toBeUndefined();
    expect(selectNotificationCompleteConfig([{ ...config, bodyTemplate: 'invalid' }])).toBeUndefined();
    expect(() => selectNotificationCompleteConfig([dedicated, { ...dedicated, id: 'other' }])).toThrow('Multiple');
    expect(() => selectNotificationCompleteConfig([config, { ...config, id: 'other' }])).toThrow('Multiple');
    expect(config.bodyTemplate).toContain('CHANGE');
  });
  it('uses the current SAP session user for each Complete request', async () => {
    const reference = { refDate: '20261203', refTime: '124902' };
    localStorage.setItem('sap_session', JSON.stringify({ user: 'FIRST_USER' }));
    vi.mocked(callSapViaProxy)
      .mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(data) })
      .mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(data) });
    await callCompleteNotification(config, data.notificationNumber, reference);
    localStorage.setItem('sap_session', JSON.stringify({ user: 'SECOND_USER' }));
    await callCompleteNotification(config, data.notificationNumber, reference);
    expect(callSapViaProxy).toHaveBeenNthCalledWith(2, expect.objectContaining({ method: 'PUT' }), { ACTION: 'COMPLETE', QMNUM: '000987654321', REFDATE: '20261203', REFTIME: '124902', ZUSER_ID: 'FIRST_USER' });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(4, expect.objectContaining({ method: 'PUT' }), { ACTION: 'COMPLETE', QMNUM: '000987654321', REFDATE: '20261203', REFTIME: '124902', ZUSER_ID: 'SECOND_USER' });
    expect(callSapViaProxy).toHaveBeenCalledTimes(4);
  });
  it.each([
    { label: 'missing', value: undefined },
    { label: 'blank', value: JSON.stringify({ user: ' ' }) },
    { label: 'malformed', value: 'not-json' },
    { label: 'non-string', value: JSON.stringify({ user: 42 }) },
  ])('does not complete with a $label SAP session or a connection-user fallback', async ({ value }) => {
    if (value === undefined) localStorage.removeItem('sap_session');
    else localStorage.setItem('sap_session', value);
    await expect(callCompleteNotification({ ...config, username: 'CONNECTION_USER' }, data.notificationNumber)).rejects.toThrow('Sign in with your SAP account');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
  it('fetches a CSRF session then writes once and retains complete returned statuses', async () => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(data) });
    expect(await callCompleteNotification(config, data.notificationNumber, { refDate: '20261203', refTime: '124902' })).toMatchObject({ success: true, message: data.message, data });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(1, { ...config, method: 'GET', bodyTemplate: '' });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(2, expect.objectContaining({ method: 'PUT', _csrfToken: 'test-token', _csrfCookie: 'session=test' }), { ACTION: 'COMPLETE', QMNUM: '000987654321', REFDATE: '20261203', REFTIME: '124902', ZUSER_ID: 'COMPLETE_USER' });
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it.each([{ ...csrf, headers: {} }, { ...csrf, status: 403 }, { ...csrf, headers: { 'x-csrf-token': 'Required' } }])('does not write after an invalid handshake', async handshake => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(handshake);
    await expect(callCompleteNotification(config, data.notificationNumber)).rejects.toThrow('No Complete request');
    expect(callSapViaProxy).toHaveBeenCalledTimes(1);
  });
  it.each([{ ...data, status: 'FALSE' }, { ...data, status: '' }, { ...data, notificationNumber: '999' }, { ...data, action: 'RECOMPLETE' }])('rejects unconfirmed/mismatched results even with HTTP 200', async body => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(body) });
    const result = await callCompleteNotification(config, data.notificationNumber);
    expect(result.success).toBe(false);
    expect(result.message).toContain('did not confirm');
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it('keeps failed writes unconfirmed without replaying', async () => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 504, headers: {}, body: 'timed out' });
    const result = await callCompleteNotification(config, data.notificationNumber);
    expect(result.success).toBe(false);
    expect(result.message).toContain('unconfirmed');
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it('rejects unsupported methods before any request', async () => {
    await expect(callCompleteNotification({ ...config, method: 'POST' }, '123')).rejects.toThrow('PUT');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
});
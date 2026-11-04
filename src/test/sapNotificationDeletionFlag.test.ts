import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildNotificationDeletionFlagPayload, callSetNotificationDeletionFlag, selectNotificationDeletionFlagConfig } from '@/lib/sapNotificationDeletionFlag';
import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: vi.fn(), getActiveConfigs: () => [] }));
const config: SapApiConfig = {
  id: 'change', name: 'Change Notification', method: 'PUT', status: 'Active',
  baseUrl: 'https://sap.test', endpointPath: '/dam/notification/notification?sap-client=300',
  username: '', password: '', authType: '', sapClient: '300', timeout: '100', connectionMode: '', connectionModeUrl: '', connectionModePassword: '',
  bodyTemplate: '{"CHANGE":{"QMNUM":"sample","QMTXT":"unchanged"}}',
};
const csrf = { status: 200, headers: { 'X-CSRF-Token': 'test-token', 'set-cookie': 'session=test; Path=/' }, body: '' };
const data = { status: 'TRUE', message: 'SAP flagged the selected notification.', action: 'SET_DELETE_FLAG', notificationNumber: '987654321', notificationStatus: 'ATCO, NOCO, DLFL', systemStatus: '', userStatus: '' };
afterEach(() => vi.resetAllMocks());

describe('Notification Set Deletion Flag', () => {
  it('uses the selected ID with only the top-level action contract', () => {
    expect(buildNotificationDeletionFlagPayload('987654321')).toEqual({ ACTION: 'SET_DELETE_FLAG', QMNUM: '000987654321' });
    for (const id of ['', '000', 'abc', '1234567890123']) expect(() => buildNotificationDeletionFlagPayload(id)).toThrow();
  });
  it('prefers its dedicated API without borrowing another action or changing templates', () => {
    const dedicated = { ...config, id: 'flag', bodyTemplate: '{"ACTION":"SET_DELETE_FLAG","QMNUM":""}' };
    const postpone = { ...config, id: 'postpone', bodyTemplate: '{"ACTION":"POSTPONE"}' };
    expect(selectNotificationDeletionFlagConfig([config, postpone, dedicated])).toBe(dedicated);
    expect(selectNotificationDeletionFlagConfig([config, postpone])).toBe(config);
    expect(selectNotificationDeletionFlagConfig([postpone])).toBeUndefined();
    expect(selectNotificationDeletionFlagConfig([{ ...config, status: 'Inactive' }])).toBeUndefined();
    expect(selectNotificationDeletionFlagConfig([{ ...config, bodyTemplate: 'invalid' }])).toBeUndefined();
    expect(() => selectNotificationDeletionFlagConfig([dedicated, { ...dedicated, id: 'other' }])).toThrow('Multiple');
    expect(() => selectNotificationDeletionFlagConfig([config, { ...config, id: 'other' }])).toThrow('Multiple');
    expect(config.bodyTemplate).toContain('CHANGE');
  });
  it('fetches a CSRF session then writes once and retains complete returned statuses', async () => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(data) });
    expect(await callSetNotificationDeletionFlag(config, data.notificationNumber)).toMatchObject({ success: true, message: data.message, data });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(1, { ...config, method: 'GET', bodyTemplate: '' });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(2, expect.objectContaining({ method: 'PUT', _csrfToken: 'test-token', _csrfCookie: 'session=test' }), { ACTION: 'SET_DELETE_FLAG', QMNUM: '000987654321' });
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it.each([{ ...csrf, headers: {} }, { ...csrf, status: 403 }, { ...csrf, headers: { 'x-csrf-token': 'Required' } }])('does not write after an invalid handshake', async handshake => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(handshake);
    await expect(callSetNotificationDeletionFlag(config, data.notificationNumber)).rejects.toThrow('No Set Deletion Flag request');
    expect(callSapViaProxy).toHaveBeenCalledTimes(1);
  });
  it.each([{ ...data, status: 'FALSE' }, { ...data, status: '' }, { ...data, notificationNumber: '999' }, { ...data, action: 'RESET_DELETE_FLAG' }])('rejects unconfirmed/mismatched results even with HTTP 200', async body => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(body) });
    const result = await callSetNotificationDeletionFlag(config, data.notificationNumber);
    expect(result.success).toBe(false);
    expect(result.message).toContain('did not confirm');
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it('keeps failed writes unconfirmed without replaying', async () => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 504, headers: {}, body: 'timed out' });
    const result = await callSetNotificationDeletionFlag(config, data.notificationNumber);
    expect(result.success).toBe(false);
    expect(result.message).toContain('unconfirmed');
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it('rejects unsupported methods before any request', async () => {
    await expect(callSetNotificationDeletionFlag({ ...config, method: 'POST' }, '123')).rejects.toThrow('PUT');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
});
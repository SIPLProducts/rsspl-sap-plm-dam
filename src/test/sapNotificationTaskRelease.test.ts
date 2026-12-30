import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildNotificationTaskReleasePayload, callReleaseNotificationTask, selectNotificationTaskReleaseConfig } from '@/lib/sapNotificationTaskRelease';
import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: vi.fn(), getActiveConfigs: () => [], getActiveSapSystem: () => '', loadSapConfigs: () => [], resolveConfig: (config: unknown) => config }));
const config: SapApiConfig = {
  id: 'change', name: 'Change Notification', method: 'PUT', status: 'Active',
  baseUrl: 'https://sap.test', endpointPath: '/dam/notification/notification?sap-client=300',
  username: '', password: '', authType: '', sapClient: '300', timeout: '100', connectionMode: '', connectionModeUrl: '', connectionModePassword: '',
  bodyTemplate: '{"CHANGE":{"QMNUM":"sample","QMTXT":"unchanged"}}',
};
const csrf = { status: 200, headers: { 'X-CSRF-Token': 'test-token', 'set-cookie': 'session=test; Path=/' }, body: '' };
const data = { status: 'TRUE', message: 'SAP released the selected task.', action: 'TASK_RELEASE', notificationNumber: '987654321', notificationStatus: 'OSNO, OSTS', systemStatus: 'TSRL', taskSortNo: '0001', taskStatus: 'TSRL', userStatus: '' };
beforeEach(() => localStorage.setItem('sap_session', JSON.stringify({ user: 'TASK_USER' })));
afterEach(() => { vi.resetAllMocks(); localStorage.removeItem('sap_session'); });

describe('Notification Task Release', () => {
  it('uses the selected ID with only the top-level action contract', () => {
    expect(buildNotificationTaskReleasePayload('110000000706', '1', '2', '  TASK_USER  ')).toEqual({ ACTION: 'TASK_RELEASE', QMNUM: '110000000706', ZUSER_ID: 'TASK_USER', TASKS: [{ ITEM_SORT_NO: '2', TASK_SORT_NO: '1' }] });
    expect(() => buildNotificationTaskReleasePayload('123', '1', '', 'TASK_USER')).toThrow('item number');
    for (const id of ['', '000', 'abc', '1234567890123']) expect(() => buildNotificationTaskReleasePayload(id, '1', '1', 'TASK_USER')).toThrow();
  });
  it('preserves selected task formatting and rejects missing or invalid task IDs', () => {
    expect(buildNotificationTaskReleasePayload('123', '0001', '1', 'TASK_USER').TASKS[0].TASK_SORT_NO).toBe('0001');
    for (const task of ['', '0', 'abc', '10000']) expect(() => buildNotificationTaskReleasePayload('123', task, '1', 'TASK_USER')).toThrow('task number');
  });
  it('prefers its dedicated API without borrowing another action or changing templates', () => {
    const dedicated = { ...config, id: 'task', bodyTemplate: '{"ACTION":"TASK_RELEASE","QMNUM":"","TASK_SORT_NO":""}' };
    const postpone = { ...config, id: 'postpone', bodyTemplate: '{"ACTION":"POSTPONE"}' };
    const setFlag = { ...config, id: 'set', bodyTemplate: '{"ACTION":"SET_DELETE_FLAG"}' };
    expect(selectNotificationTaskReleaseConfig([setFlag])).toBeUndefined();
    expect(selectNotificationTaskReleaseConfig([config, postpone, dedicated])).toBe(dedicated);
    expect(selectNotificationTaskReleaseConfig([config, postpone])).toBe(config);
    expect(selectNotificationTaskReleaseConfig([postpone])).toBeUndefined();
    expect(selectNotificationTaskReleaseConfig([{ ...config, status: 'Inactive' }])).toBeUndefined();
    expect(selectNotificationTaskReleaseConfig([{ ...config, bodyTemplate: 'invalid' }])).toBeUndefined();
    expect(() => selectNotificationTaskReleaseConfig([dedicated, { ...dedicated, id: 'other' }])).toThrow('Multiple');
    expect(() => selectNotificationTaskReleaseConfig([config, { ...config, id: 'other' }])).toThrow('Multiple');
    expect(config.bodyTemplate).toContain('CHANGE');
  });
  it('fetches a CSRF session then writes once and retains complete returned statuses', async () => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(data) });
    expect(await callReleaseNotificationTask(config, data.notificationNumber, '1', '1')).toMatchObject({ success: true, message: data.message, data });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(1, { ...config, method: 'GET', bodyTemplate: '' });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(2, expect.objectContaining({ method: 'PUT', _csrfToken: 'test-token', _csrfCookie: 'session=test' }), { ACTION: 'TASK_RELEASE', QMNUM: '000987654321', ZUSER_ID: 'TASK_USER', TASKS: [{ ITEM_SORT_NO: '1', TASK_SORT_NO: '1' }] });
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it('uses the current signed-in SAP user for each request', async () => {
    localStorage.setItem('sap_session', JSON.stringify({ user: 'FIRST_USER' }));
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(data) });
    await callReleaseNotificationTask(config, data.notificationNumber, '1', '1');
    localStorage.setItem('sap_session', JSON.stringify({ user: 'SECOND_USER' }));
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(data) });
    await callReleaseNotificationTask(config, data.notificationNumber, '1', '1');
    expect(callSapViaProxy).toHaveBeenNthCalledWith(2, expect.objectContaining({ method: 'PUT' }), { ACTION: 'TASK_RELEASE', QMNUM: '000987654321', ZUSER_ID: 'FIRST_USER', TASKS: [{ ITEM_SORT_NO: '1', TASK_SORT_NO: '1' }] });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(4, expect.objectContaining({ method: 'PUT' }), { ACTION: 'TASK_RELEASE', QMNUM: '000987654321', ZUSER_ID: 'SECOND_USER', TASKS: [{ ITEM_SORT_NO: '1', TASK_SORT_NO: '1' }] });
  });
  it.each([
    { name: 'missing', value: null },
    { name: 'blank', value: JSON.stringify({ user: '   ' }) },
    { name: 'malformed', value: 'not-json' },
    { name: 'non-string', value: JSON.stringify({ user: 42 }) },
  ])('blocks $name SAP sessions before any request without a connection-user fallback', async ({ value }) => {
    localStorage.removeItem('sap_session');
    if (value !== null) localStorage.setItem('sap_session', value);
    await expect(callReleaseNotificationTask({ ...config, username: 'CONNECTION_USER' }, '123', '1', '1')).rejects.toThrow('Sign in with your SAP account before releasing a task.');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
  it.each([{ ...csrf, headers: {} }, { ...csrf, status: 403 }, { ...csrf, headers: { 'x-csrf-token': 'Required' } }])('does not write after an invalid handshake', async handshake => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(handshake);
    await expect(callReleaseNotificationTask(config, data.notificationNumber, '1', '1')).rejects.toThrow('No Task Release request');
    expect(callSapViaProxy).toHaveBeenCalledTimes(1);
  });
  it.each([{ ...data, status: 'FALSE' }, { ...data, status: '' }, { ...data, notificationNumber: '999' }, { ...data, action: 'RECOMPLETE' }, { ...data, taskSortNo: '2' }, { ...data, taskSortNo: '' }])('rejects unconfirmed/mismatched results even with HTTP 200', async body => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(body) });
    const result = await callReleaseNotificationTask(config, data.notificationNumber, '1', '1');
    expect(result.success).toBe(false);
    expect(result.message).toContain('did not confirm');
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it('keeps failed writes unconfirmed without replaying', async () => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 504, headers: {}, body: 'timed out' });
    const result = await callReleaseNotificationTask(config, data.notificationNumber, '1', '1');
    expect(result.success).toBe(false);
    expect(result.message).toContain('unconfirmed');
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it('rejects unsupported methods before any request', async () => {
    await expect(callReleaseNotificationTask({ ...config, method: 'POST' }, '123', '1', '1')).rejects.toThrow('PUT');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
});
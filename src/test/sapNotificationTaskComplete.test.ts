import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildNotificationTaskCompletePayload, callCompleteNotificationTask, selectNotificationTaskCompleteConfig } from '@/lib/sapNotificationTaskComplete';
import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: vi.fn(), getActiveConfigs: () => [] }));
const config: SapApiConfig = {
  id: 'change', name: 'Change Notification', method: 'PUT', status: 'Active',
  baseUrl: 'https://sap.test', endpointPath: '/dam/notification/notification?sap-client=300',
  username: '', password: '', authType: '', sapClient: '300', timeout: '100', connectionMode: '', connectionModeUrl: '', connectionModePassword: '',
  bodyTemplate: '{"CHANGE":{"QMNUM":"sample","QMTXT":"unchanged"}}',
};
const csrf = { status: 200, headers: { 'X-CSRF-Token': 'test-token', 'set-cookie': 'session=test; Path=/' }, body: '' };
const data = { status: 'TRUE', message: 'SAP completed the selected notification.', action: 'TASK_COMPLETE', notificationNumber: '987654321', notificationStatus: 'ATCO, NOCO', systemStatus: 'TSCO', taskSortNo: '0001', taskStatus: 'TSCO', userStatus: '' };
afterEach(() => vi.resetAllMocks());

describe('Notification Task Complete', () => {
  it('uses the selected ID with only the top-level action contract', () => {
    expect(buildNotificationTaskCompletePayload('110000000706', '1', '1')).toEqual({ ACTION: 'TASK_COMPLETE', QMNUM: '110000000706', TASKS: [{ ITEM_SORT_NO: '1', TASK_SORT_NO: '1' }] });
    expect(() => buildNotificationTaskCompletePayload('123', '1', '')).toThrow('item number');
    for (const id of ['', '000', 'abc', '1234567890123']) expect(() => buildNotificationTaskCompletePayload(id, '1', '1')).toThrow();
  });
  it('preserves selected task formatting and rejects missing or invalid task IDs', () => {
    expect(buildNotificationTaskCompletePayload('123', '0001', '1').TASKS[0].TASK_SORT_NO).toBe('0001');
    for (const task of ['', '0', 'abc', '10000']) expect(() => buildNotificationTaskCompletePayload('123', task, '1')).toThrow('task number');
  });
  it('prefers its dedicated API without borrowing another action or changing templates', () => {
    const dedicated = { ...config, id: 'task', bodyTemplate: '{"ACTION":"TASK_COMPLETE","QMNUM":"","TASK_SORT_NO":""}' };
    const postpone = { ...config, id: 'postpone', bodyTemplate: '{"ACTION":"POSTPONE"}' };
    const setFlag = { ...config, id: 'set', bodyTemplate: '{"ACTION":"SET_DELETE_FLAG"}' };
    expect(selectNotificationTaskCompleteConfig([setFlag])).toBeUndefined();
    expect(selectNotificationTaskCompleteConfig([config, postpone, dedicated])).toBe(dedicated);
    expect(selectNotificationTaskCompleteConfig([config, postpone])).toBe(config);
    expect(selectNotificationTaskCompleteConfig([postpone])).toBeUndefined();
    expect(selectNotificationTaskCompleteConfig([{ ...config, status: 'Inactive' }])).toBeUndefined();
    expect(selectNotificationTaskCompleteConfig([{ ...config, bodyTemplate: 'invalid' }])).toBeUndefined();
    expect(() => selectNotificationTaskCompleteConfig([dedicated, { ...dedicated, id: 'other' }])).toThrow('Multiple');
    expect(() => selectNotificationTaskCompleteConfig([config, { ...config, id: 'other' }])).toThrow('Multiple');
    expect(config.bodyTemplate).toContain('CHANGE');
  });
  it('fetches a CSRF session then writes once and retains complete returned statuses', async () => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(data) });
    expect(await callCompleteNotificationTask(config, data.notificationNumber, '1', '1')).toMatchObject({ success: true, message: data.message, data });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(1, { ...config, method: 'GET', bodyTemplate: '' });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(2, expect.objectContaining({ method: 'PUT', _csrfToken: 'test-token', _csrfCookie: 'session=test' }), { ACTION: 'TASK_COMPLETE', QMNUM: '000987654321', TASKS: [{ ITEM_SORT_NO: '1', TASK_SORT_NO: '1' }] });
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it.each([{ ...csrf, headers: {} }, { ...csrf, status: 403 }, { ...csrf, headers: { 'x-csrf-token': 'Required' } }])('does not write after an invalid handshake', async handshake => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(handshake);
    await expect(callCompleteNotificationTask(config, data.notificationNumber, '1', '1')).rejects.toThrow('No Task Complete request');
    expect(callSapViaProxy).toHaveBeenCalledTimes(1);
  });
  it.each([{ ...data, status: 'FALSE' }, { ...data, status: '' }, { ...data, notificationNumber: '999' }, { ...data, action: 'RECOMPLETE' }, { ...data, taskSortNo: '2' }, { ...data, taskSortNo: '' }])('rejects unconfirmed/mismatched results even with HTTP 200', async body => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify(body) });
    const result = await callCompleteNotificationTask(config, data.notificationNumber, '1', '1');
    expect(result.success).toBe(false);
    expect(result.message).toContain('did not confirm');
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it('keeps failed writes unconfirmed without replaying', async () => {
    vi.mocked(callSapViaProxy).mockResolvedValueOnce(csrf).mockResolvedValueOnce({ status: 504, headers: {}, body: 'timed out' });
    const result = await callCompleteNotificationTask(config, data.notificationNumber, '1', '1');
    expect(result.success).toBe(false);
    expect(result.message).toContain('unconfirmed');
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });
  it('rejects unsupported methods before any request', async () => {
    await expect(callCompleteNotificationTask({ ...config, method: 'POST' }, '123', '1', '1')).rejects.toThrow('PUT');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
});
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildCreateNotificationPayload, callCreateNotification, shapeCreateNotificationPayload } from '@/lib/sapNotificationCreate';
import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

vi.mock('@/lib/sapConfig', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/sapConfig')>(), callSapViaProxy: vi.fn() }));
const header = { ACTION: 'CREATE', QMART: 'R1', QMTXT: '', ITEMS: [{ QLFDPOS: '1', FETXT: '' }], CAUSE: [{ ITEM_SORT_NO: '1', CAUSE_CODE: '' }], TASK: [{ TASK_SORT_NO: '1', TASK_CODE: '' }], ACTIVITY: [{ ACT_SORT_NO: '1', ACT_CODE: '' }] };
const config = (template: unknown = header, bodyRootKey = '') => ({ method: 'POST', bodyTemplate: JSON.stringify(template), bodyRootKey, username: 'CONNECTION_USER' }) as SapApiConfig;
beforeEach(() => {
  localStorage.setItem('sap_session', JSON.stringify({ user: '  CURRENT_USER  ' }));
  vi.mocked(callSapViaProxy).mockResolvedValue({ status: 200, headers: {}, body: '' });
});
afterEach(() => { localStorage.removeItem('sap_session'); vi.clearAllMocks(); });

describe('Create Notification current SAP user', () => {
  it.each(['ZUSER_ID', 'zuser_id', 'Zuser_Id'])('overrides stale %s while preserving other values and all collections', key => {
    const template = { ...header, [key]: 'STALE' };
    const out = buildCreateNotificationPayload(config(template), { ...header, [key]: 'TYPED' });
    expect(out).toEqual({ ...header, ZUSER_ID: 'CURRENT_USER' });
    expect(template[key]).toBe('STALE');
  });
  it('adds the key to older templates and retains it through screen projection', () => {
    const built = buildCreateNotificationPayload(config(), header);
    expect(shapeCreateNotificationPayload(built, header)).toMatchObject({ ZUSER_ID: 'CURRENT_USER', QMTXT: '' });
  });
  it('keeps a configured wrapper and outside metadata unchanged', async () => {
    const cfg = config({ CREATE: { ...header, zuser_id: 'STALE' }, metadata: 'keep' }, 'CREATE');
    const built = buildCreateNotificationPayload(cfg, { CREATE: header });
    expect(built).toEqual({ CREATE: { ...header, ZUSER_ID: 'CURRENT_USER' }, metadata: 'keep' });
    await callCreateNotification(cfg, built, { prebuilt: true });
    expect(callSapViaProxy).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST' }), built);
  });
  it.each([false, true])('resolves the user again on submission, prebuilt=%s', prebuilt => {
    const built = buildCreateNotificationPayload(config(), header);
    localStorage.setItem('sap_session', JSON.stringify({ user: 'NEW_USER' }));
    return callCreateNotification(config(), { ...built, zuser_id: 'TYPED' }, { prebuilt }).then(result => {
      expect(result.requestBody).toEqual({ ...header, ZUSER_ID: 'NEW_USER' });
      expect(callSapViaProxy).toHaveBeenCalledTimes(1);
    });
  });
  it.each([null, {}, { user: '' }, { user: '   ' }, { user: 123 }, { user: [] }])('blocks invalid session %j without a request or connection fallback', async session => {
    localStorage.setItem('sap_session', JSON.stringify(session));
    await expect(callCreateNotification(config({ ...header, ZUSER_ID: 'STALE' }), header)).rejects.toThrow('Sign in with your SAP account before creating a Notification.');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
  it('blocks malformed session storage even with a prebuilt user ID', async () => {
    localStorage.setItem('sap_session', 'not-json');
    await expect(callCreateNotification(config(), { ...header, ZUSER_ID: 'STALE' }, { prebuilt: true })).rejects.toThrow('Sign in with your SAP account');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
});
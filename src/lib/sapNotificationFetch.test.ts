import { afterEach, beforeEach, describe, it, expect } from 'vitest';
import sample from '@/test/fixtures/notificationFetch110000000615.json';
import { pickNotificationFetchConfig, buildNotificationFetchBody, parseNotificationFetchReply } from './sapNotificationFetch';
const cfg = (id: string, body: object) => ({ id, name: id, method: 'PUT', status: 'Active', endpointPath: '/dam/notification/notification?sap-client=300', bodyTemplate: JSON.stringify(body) }) as any;
describe('notification fetch', () => {
  afterEach(() => localStorage.removeItem('sap_session'));
  beforeEach(() => localStorage.setItem('sap_session', JSON.stringify({ user: 'FETCH_USER' })));
  it('picks the PUT with QMNUM and no ACTION', () => {
    expect(pickNotificationFetchConfig([cfg('post', { ACTION: 'POSTPONE', QMNUM: '' }), cfg('fetch', { QMNUM: '' })])?.id).toBe('fetch');
  });
  it('sends QMNUM and the signed-in user', () => {
    expect(buildNotificationFetchBody(cfg('f', { QMNUM: '' }), '110000000615')).toEqual({ QMNUM: '110000000615', ZUSER_ID: 'FETCH_USER' });
  });
  it('maps header and tables from the sample', () => {
    const row = parseNotificationFetchReply(sample, '110000000615')!;
    expect(row.QMTXT).toBe('Update compressor issue');
    expect(row.LONG_TEXT).toBe('Compressor Issue Too Long');
    expect(row.QMDAT).toBe('20261016');
    expect(row.QMNAM).toBe('');
    expect((row.ITEMS as any[]).length).toBe(3);
    expect((row.ITEMS as any[])[0].ITEM_CODE_TEXT).toBe('Compressor Element');
    expect((row.CAUSE as any[])[0].CAUSE_CODEGRP).toBe('COMPRESR');
    expect((row.TASK as any[])[0].TASK_CODE_TEXT).toBe('Replace Filter');
    expect((row.ACTIVITY as any[])[0].ACT_CODE).toBe('0004');
  });
  it('rejects another notification', () => {
    expect(parseNotificationFetchReply(sample, '110000000999')).toBeNull();
  });
});

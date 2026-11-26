import { describe, it, expect } from 'vitest';
import { parseDisplayUsersReply, isDisplayUserConfig, isCreateUserConfig } from './userManagementService';

const sample = JSON.stringify([
  { ZUSER: '9000001', ZFIRST_NAME: 'Test', ZLAST_NAME: 'User1', ZPASSWORD: 'Test@123', ZCONFPSWD: 'Test@123', ZEMAIL: 'abc@gmail.com', ZCONTACT: '', ZSTATUS: 'ACTIVE', ZWERKS: '3210', ZROLE: 'ADMIN' },
  { ZUSER: '9000021', ZFIRST_NAME: 'sam', ZLAST_NAME: 'yadavs', ZPASSWORD: 'x', ZCONFPSWD: 'x', ZEMAIL: 'sam@gmail.com', ZCONTACT: '9999999999', ZSTATUS: 'ACTIVE', ZWERKS: '3704', ZROLE: 'APPROVER' },
  { ZUSER: '9000021', ZFIRST_NAME: 'sam', ZLAST_NAME: 'yadavs', ZEMAIL: 'sam@gmail.com', ZCONTACT: '9999999999', ZSTATUS: 'ACTIVE', ZWERKS: '3210', ZROLE: 'USER' },
]);

describe('Display Users reply', () => {
  it('groups rows by ZUSER into plant-role pairs', () => {
    const r = parseDisplayUsersReply(sample);
    expect(r.ok).toBe(true);
    expect(r.users).toHaveLength(2);
    expect(r.users[1].plantRoles).toEqual([{ plant: '3704', role: 'APPROVER' }, { plant: '3210', role: 'USER' }]);
    expect(r.users[0].contact).toBe('');
  });
  it('never keeps passwords', () => {
    expect(JSON.stringify(parseDisplayUsersReply(sample).users)).not.toContain('Test@123');
  });
  it('reports SAP FALSE as failure', () => {
    expect(parseDisplayUsersReply('{"STATUS":"FALSE","MESSAGE":"No auth"}')).toMatchObject({ ok: false, message: 'No auth' });
  });
  it('picks the GET config, not the POST one', () => {
    const c = { status: 'Active', method: 'GET', endpointPath: '/pr/login/login?sap-client=300' } as never;
    expect(isDisplayUserConfig(c)).toBe(true);
    expect(isCreateUserConfig(c)).toBe(false);
  });
});

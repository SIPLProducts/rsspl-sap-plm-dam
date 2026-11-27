import { describe, it, expect } from 'vitest';
import { parseDisplayUsersReply, getSapPassword } from './userManagementService';
import { validateUserForm, emptyUserForm } from './userManagement';

describe('Edit User password', () => {
  it('keeps SAP password off user rows but available for Edit prefill', () => {
    const r = parseDisplayUsersReply(JSON.stringify([{ ZUSER: '9000021', ZFIRST_NAME: 'sam', ZPASSWORD: 'Sh@rv!2026', ZCONFPSWD: 'Sh@rv!2026', ZWERKS: '3704', ZROLE: 'APPROVER' }]));
    expect(JSON.stringify(r.users)).not.toContain('Sh@rv!2026');
    expect(getSapPassword('9000021')).toEqual({ password: 'Sh@rv!2026', confirm: 'Sh@rv!2026' });
  });
  it('requires matching passwords in edit mode', () => {
    const v = { ...emptyUserForm(), password: 'Test@123', confirmPassword: 'Other' };
    expect(validateUserForm(v, 'edit', [], undefined, 'Test@123').confirmPassword).toBe('Passwords do not match');
  });
});

import { describe, it, expect } from 'vitest';
import { buildEditUserPayload, emptyUserForm, type UmUser } from '@/lib/userManagement';
import { parseCreateUserReply } from '@/lib/userManagementService';

const u: UmUser = { id: '1', userId: 'TESTUSER', username: 'TESTUSER', sapUserId: 'TESTUSER', name: 'Test User', firstName: 'Test', lastName: 'User', email: 'abc@gmail.com', phone: '', roleIds: ['r1'], plants: ['3703'], plantRoles: [{ plant: '3703', roleId: 'r1' }], department: '', designation: '', status: 'Active', createdAt: '' };
const roles = [{ id: 'r1', name: 'USER', description: '', permissions: {} }];

describe('Edit User payload', () => {
  it('matches the SAP sample', () => {
    const v = { ...emptyUserForm(), ...u, password: 'Test@1234', confirmPassword: 'Test@1234' };
    expect(buildEditUserPayload(v, u, roles)).toEqual({ edit: { user: 'TESTUSER', first_name: 'Test', last_name: 'User', plants: [{ werks: '3703' }], roles: [{ werks: '3703', role: 'USER' }], email: 'abc@gmail.com', contact: '', password: 'Test@1234', zconfpswd: 'Test@1234', status: 'ACTIVE' } });
  });
  it('sends INACTIVE when status changed', () => {
    const v = { ...emptyUserForm(), ...u, status: 'Inactive' as const, password: '', confirmPassword: '' };
    expect(buildEditUserPayload(v, u, roles).edit.status).toBe('INACTIVE');
  });
  it('accepts SAP success reply', () => {
    expect(parseCreateUserReply('{"STATUS":"TRUE","MESSAGE":"User TESTUSER updated successfully","NUMBER":"200"}')).toMatchObject({ ok: true, message: 'User TESTUSER updated successfully' });
  });
});

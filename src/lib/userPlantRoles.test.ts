import { describe, it, expect } from 'vitest';
import { buildCreateUserPayload, buildEditUserPayload, emptyUserForm, type UmRole } from './userManagement';
import { parseDisplayUsersReply } from './userManagementService';

const roles: UmRole[] = [
  { id: 'r1', code: 'ADMIN', name: 'Administrator', description: '', permissions: {} },
  { id: 'r2', code: 'USER', name: 'User', description: '', permissions: {} },
];
const pr = [{ plant: '3210', roleId: 'r1' }, { plant: '3703', roleId: 'r2' }];
const expected = { plants: [{ werks: '3210' }, { werks: '3703' }], roles: [{ werks: '3210', role: 'ADMIN' }, { werks: '3703', role: 'USER' }] };

describe('plant-wise roles', () => {
  it('Create sends every plant-role pair with SAP role codes', () => {
    const p = buildCreateUserPayload({ userId: '123', firstName: 'T', lastName: 'U', email: '', phone: '', plantRoles: pr, plants: ['3210', '3703'], password: '', confirmPassword: '' }, roles);
    expect({ plants: p.create.plants, roles: p.create.roles }).toEqual(expected);
  });
  it('Edit sends the added second plant-role pair', () => {
    const u = { ...emptyUserForm(), id: 'x', userId: 'TESTUSER', name: 'Test User', plants: ['3703'], roleIds: ['r2'], plantRoles: [{ plant: '3703', roleId: 'r2' }], createdAt: '' } as never;
    const p = buildEditUserPayload({ ...(u as object), plants: ['3210', '3703'], plantRoles: pr } as never, u, roles);
    expect({ plants: p.edit.plants, roles: p.edit.roles }).toEqual(expected);
  });
  it('Display groups one row per plant into all pairs', () => {
    const body = JSON.stringify([
      { ZUSER: '123', ZFIRST_NAME: 'T', ZSTATUS: 'ACTIVE', ZWERKS: '3210', ZROLE: 'ADMIN' },
      { ZUSER: '123', ZFIRST_NAME: 'T', ZSTATUS: 'ACTIVE', ZWERKS: '3703', ZROLE: 'USER' },
    ]);
    expect(parseDisplayUsersReply(body).users[0].plantRoles).toEqual([{ plant: '3210', role: 'ADMIN' }, { plant: '3703', role: 'USER' }]);
  });
});

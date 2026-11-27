import { describe, it, expect } from 'vitest';
import { buildCreateUserPayload, buildEditUserPayload, emptyWizard, emptyUserForm, validateStep2, prunePlantRoles, type UmRole, type UmUser } from '@/lib/userManagement';

const roles: UmRole[] = [{ id: 'a', name: 'ADMIN', description: '', permissions: {} }, { id: 'u', name: 'USER', description: '', permissions: {} }];
const pr = [{ plant: '3210', roleId: 'a' }, { plant: '3703', roleId: 'u' }];
const expected = { plants: [{ werks: '3210' }, { werks: '3703' }], roles: [{ werks: '3210', role: 'ADMIN' }, { werks: '3703', role: 'USER' }] };

describe('plant-wise roles', () => {
  it('create sends each plant with its own role', () => {
    const p = buildCreateUserPayload({ ...emptyWizard(), userId: 'X', plants: ['3210', '3703'], plantRoles: pr }, roles).create;
    expect({ plants: p.plants, roles: p.roles }).toEqual(expected);
  });
  it('edit sends each plant with its own role', () => {
    const u = { id: '1', userId: 'X', name: 'A B', email: 'a@b.co', phone: '', plants: ['3210'], roleIds: ['a'], plantRoles: [pr[0]] } as UmUser;
    const p = buildEditUserPayload({ ...emptyUserForm(), name: 'A B', email: 'a@b.co', plants: ['3210', '3703'], roleIds: ['a', 'u'], plantRoles: pr }, u, roles).edit;
    expect({ plants: p.plants, roles: p.roles }).toEqual(expected);
  });
  it('a selected plant without a role is rejected', () => {
    expect(validateStep2({ ...emptyWizard(), plants: ['3210', '3703'], plantRoles: [pr[0]] }).plantRoles).toContain('3703');
  });
  it('removing a plant drops its roles', () => {
    expect(prunePlantRoles(['3210'], pr)).toEqual([pr[0]]);
  });
});

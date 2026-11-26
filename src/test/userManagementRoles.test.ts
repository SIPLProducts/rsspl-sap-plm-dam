import { describe, expect, it } from 'vitest';
import { makeRole, roleCodeFromName, roleScreens, roleUserCount, setRolePermission, validateRole, withRoleScreens } from '@/lib/userManagementRoles';
import { PERMISSION_ACTIONS, type UmUser } from '@/lib/userManagement';

const values = { name: 'Plant Manager', code: 'PLANT_MANAGER', description: 'Manages plant access' };
describe('role configuration rules', () => {
  it('requires name', () => expect(validateRole({ ...values, name: ' ' }, [])).toHaveProperty('name'));
  it('derives the code from the name when blank', () => {
    expect(roleCodeFromName('Gate Entry')).toBe('GATE_ENTRY');
    expect(makeRole({ ...values, code: '' }).code).toBe('PLANT_MANAGER');
    expect(validateRole({ ...values, code: '' }, [])).toEqual({});
    expect(validateRole({ name: 'Plant-Manager', code: '', description: '' }, [makeRole(values)])).toHaveProperty('code');
  });
  it('select all / deselect all screens', () => {
    const all = withRoleScreens({ '/a': ['edit'] }, ['/a', '/b', '/c']);
    expect(all).toEqual({ '/a': ['edit'], '/b': ['view'], '/c': ['view'] });
    expect(roleScreens({ permissions: all })).toHaveLength(3);
    expect(roleScreens({ permissions: withRoleScreens(all, []) })).toHaveLength(0);
  });
  it('rejects duplicate names regardless of case', () => expect(validateRole({ ...values, name: 'plant manager', code: 'OTHER' }, [makeRole(values)])).toHaveProperty('name'));
  it('rejects duplicate codes regardless of case', () => expect(validateRole({ ...values, name: 'Other', code: 'plant_manager' }, [makeRole(values)])).toHaveProperty('code'));
  it('accepts letters numbers and underscores only', () => {
    expect(validateRole({ ...values, code: 'PM_12' }, [])).toEqual({});
    expect(validateRole({ ...values, code: 'PM-12' }, [])).toHaveProperty('code');
  });
  it('uppercases code and starts with no screen access', () => {
    const role = makeRole({ ...values, code: 'plant_manager' });
    expect(role.code).toBe('PLANT_MANAGER');
    expect(role.permissions).toEqual({});
    expect(role.type).toBe('Custom');
  });
  it('keeps the permanent code and permissions on edit', () => {
    const original = makeRole(values);
    original.permissions = { '/dashboard': ['view'] };
    const edited = makeRole({ ...values, code: 'CHANGED', name: 'New name' }, original);
    expect(edited.code).toBe('PLANT_MANAGER');
    expect(edited.id).toBe(original.id);
    expect(edited.permissions).toEqual({ '/dashboard': ['view'] });
    expect(validateRole(values, [original], original.id)).toEqual({});
  });
  it('assigns all six reference permissions independently and preserves other roles and screens', () => {
    expect(PERMISSION_ACTIONS).toEqual(['view', 'create', 'edit', 'delete', 'approve', 'export']);
    const role = makeRole(values);
    const other = makeRole({ ...values, name: 'Other', code: 'OTHER' });
    let roles = [role, other];
    for (const action of PERMISSION_ACTIONS) roles = setRolePermission(roles, role.id, '/dashboard', action, true);
    expect(roles[0].permissions['/dashboard']).toEqual(PERMISSION_ACTIONS);
    roles = setRolePermission(roles, role.id, '/other', 'view', true);
    roles = setRolePermission(roles, role.id, '/dashboard', 'approve', false);
    expect(roles[0].permissions['/dashboard']).not.toContain('approve');
    expect(roles[0].permissions['/other']).toEqual(['view']);
    expect(roles[1]).toEqual(other);
  });
  it('counts each assigned user once', () => {
    const users = [{ roleIds: ['pm', 'other'] }, { roleIds: ['pm'] }, { roleIds: [] }] as UmUser[];
    expect(roleUserCount(users, 'pm')).toBe(2);
    expect(roleUserCount(users, 'missing')).toBe(0);
  });
});
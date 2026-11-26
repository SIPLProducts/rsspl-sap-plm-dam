import type { PermissionAction, UmRole, UmUser } from './userManagement';

export interface RoleValues { name: string; code: string; description: string }

/** Permanent role code derived from the name when none is given (letters, numbers, underscores). */
export const roleCodeFromName = (name: string) => name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');

/** Screens a role can access (any permission on the screen counts). */
export const roleScreens = (role: Pick<UmRole, 'permissions'>) => Object.keys(role.permissions).filter(k => role.permissions[k]?.length);

/** Sets the exact screen list: kept screens keep their actions, new ones get View, removed ones are cleared. */
export const withRoleScreens = (permissions: UmRole['permissions'], screens: string[]): UmRole['permissions'] =>
  Object.fromEntries(screens.map(s => [s, permissions[s]?.length ? permissions[s] : ['view' as PermissionAction]]));

export const validateRole = (values: RoleValues, roles: UmRole[], editingId?: string) => {
  const errors: Record<string, string> = {};
  const others = roles.filter(r => r.id !== editingId);
  const name = values.name.trim();
  const code = (values.code.trim() || roleCodeFromName(name)).toUpperCase();
  if (!name) errors.name = 'Role name is required';
  else if (others.some(r => r.name.trim().toLowerCase() === name.toLowerCase())) errors.name = 'Role name already exists';
  if (!code) errors.code = 'Role code is required';
  else if (!/^[A-Z0-9_]+$/.test(code)) errors.code = 'Use letters, numbers or underscores only';
  else if (others.some(r => r.code?.trim().toUpperCase() === code)) errors.code = 'Role code already exists';
  return errors;
};

export const makeRole = (values: RoleValues, existing?: UmRole): UmRole => ({
  id: existing?.id ?? crypto.randomUUID(),
  name: values.name.trim(),
  code: existing?.code ? existing.code : (values.code.trim() || roleCodeFromName(values.name)).toUpperCase(),
  description: values.description.trim(),
  type: existing?.type ?? 'Custom',
  permissions: existing?.permissions ?? {},
});

export const roleUserCount = (users: UmUser[], roleId: string) => users.filter(u => u.roleIds.includes(roleId)).length;

export const setRolePermission = (roles: UmRole[], roleId: string, screen: string, action: PermissionAction, checked: boolean) =>
  roles.map(role => {
    if (role.id !== roleId) return role;
    const current = role.permissions[screen] ?? [];
    const next = checked ? [...new Set([...current, action])] : current.filter(a => a !== action);
    return { ...role, permissions: { ...role.permissions, [screen]: next } };
  });
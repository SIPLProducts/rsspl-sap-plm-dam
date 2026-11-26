import type { PermissionAction, UmRole, UmUser } from './userManagement';

export interface RoleValues { name: string; code: string; description: string }

export const validateRole = (values: RoleValues, roles: UmRole[], editingId?: string) => {
  const errors: Record<string, string> = {};
  const others = roles.filter(r => r.id !== editingId);
  const name = values.name.trim();
  const code = values.code.trim().toUpperCase();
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
  code: existing ? existing.code : values.code.trim().toUpperCase(),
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
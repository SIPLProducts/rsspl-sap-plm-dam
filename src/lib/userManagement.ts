/** User Management shared types and validators (UI-only stage; no backend/SAP yet). */
export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'execute';
export const PERMISSION_ACTIONS: PermissionAction[] = ['view', 'create', 'edit', 'delete', 'execute'];

export interface UmUser {
  id: string; userId: string; username: string; sapUserId: string;
  name: string; email: string; phone: string;
  roleIds: string[]; plants: string[];
  department: string; designation: string;
  status: 'Active' | 'Inactive'; createdAt: string;
}
export interface UmRole { id: string; name: string; description: string; permissions: Record<string, PermissionAction[]> }
export interface UmMaster { id: string; name: string; description: string }
export interface UmAudit {
  operationId: string; action: string; targetUser: string; doneBy: string;
  timestamp: string; status: 'Local only' | 'Success' | 'Failed'; sapMessage: string;
}

export interface UserFormValues {
  userId: string; username: string; sapUserId: string; name: string; email: string; phone: string;
  roleIds: string[]; plants: string[]; department: string; designation: string;
  password: string; confirmPassword: string; status: 'Active' | 'Inactive';
}

export const emptyUserForm = (): UserFormValues => ({
  userId: '', username: '', sapUserId: '', name: '', email: '', phone: '',
  roleIds: [], plants: [], department: '', designation: '',
  password: '', confirmPassword: '', status: 'Active',
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const passwordProblems = (pw: string): string[] => {
  const p: string[] = [];
  if (pw.length < 8) p.push('at least 8 characters');
  if (!/[A-Z]/.test(pw)) p.push('an uppercase letter');
  if (!/[a-z]/.test(pw)) p.push('a lowercase letter');
  if (!/\d/.test(pw)) p.push('a number');
  if (!/[^A-Za-z0-9]/.test(pw)) p.push('a special character');
  return p;
};

/** Returns field → error message. Password is required only when creating. */
export const validateUserForm = (
  v: UserFormValues, mode: 'create' | 'edit', existing: UmUser[], editingId?: string,
): Record<string, string> => {
  const e: Record<string, string> = {};
  const others = existing.filter(u => u.id !== editingId);
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  if (!v.userId.trim()) e.userId = 'User ID is required';
  else if (!/^[A-Za-z0-9_.-]{3,12}$/.test(v.userId.trim())) e.userId = '3–12 letters, numbers, . _ -';
  else if (others.some(u => same(u.userId, v.userId))) e.userId = 'User ID already exists';
  if (!v.username.trim()) e.username = 'Username is required';
  if (!v.name.trim()) e.name = 'Name is required';
  if (!v.email.trim()) e.email = 'Email is required';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email';
  else if (others.some(u => same(u.email, v.email))) e.email = 'Email already exists';
  if (v.sapUserId.trim() && others.some(u => same(u.sapUserId, v.sapUserId))) e.sapUserId = 'SAP User ID already exists';
  if (v.phone.trim() && !/^\+?[0-9 -]{7,15}$/.test(v.phone.trim())) e.phone = 'Enter a valid phone number';
  if (v.roleIds.length === 0) e.roleIds = 'Pick at least one role';
  if (v.plants.length === 0) e.plants = 'Pick at least one plant';
  if (mode === 'create' || v.password) {
    const probs = passwordProblems(v.password);
    if (!v.password) e.password = 'Password is required';
    else if (probs.length) e.password = `Needs ${probs.join(', ')}`;
    if (v.password !== v.confirmPassword) e.confirmPassword = 'Passwords do not match';
  }
  return e;
};

export const newOperationId = () =>
  `OP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

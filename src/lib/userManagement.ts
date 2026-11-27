/** User Management shared types and validators (UI-only stage; no backend/SAP yet). */
export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'execute' | 'approve' | 'export';
export const PERMISSION_ACTIONS: PermissionAction[] = ['view', 'create', 'edit', 'delete', 'approve', 'export'];

export interface UmUser {
  id: string; userId: string; username: string; sapUserId: string;
  name: string; email: string; phone: string;
  roleIds: string[]; plants: string[];
  department: string; designation: string;
  status: 'Active' | 'Inactive'; createdAt: string;
  firstName?: string; lastName?: string; plantRoles?: { plant: string; roleId: string }[];
}
export interface UmRole { id: string; name: string; code?: string; type?: 'Standard' | 'Custom'; description: string; permissions: Record<string, PermissionAction[]> }
export interface UmMaster { id: string; name: string; description: string }
export interface UmAudit {
  operationId: string; action: string; targetUser: string; doneBy: string;
  timestamp: string; status: 'Local only' | 'Success' | 'Failed'; sapMessage: string;
}

export interface UserFormValues {
  userId: string; username: string; sapUserId: string; name: string; email: string; phone: string;
  roleIds: string[]; plants: string[]; department: string; designation: string;
  password: string; confirmPassword: string; status: 'Active' | 'Inactive';
  /** Plant-wise role pairs (Edit User). When present they define plants/roles sent to SAP. */
  plantRoles?: PlantRole[];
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
  v: UserFormValues, mode: 'create' | 'edit', existing: UmUser[], editingId?: string, originalPassword?: string,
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
  if (v.plants.length === 0) e.plants = 'Pick at least one plant';
  if (v.plantRoles) { const m = missingRolePlants(v.plants, v.plantRoles); if (m.length) e.roleIds = `Pick a role for plant ${m.join(', ')}`; }
  else if (v.roleIds.length === 0) e.roleIds = 'Pick at least one role';
  if (mode === 'create' || v.password || originalPassword) {
    const probs = passwordProblems(v.password);
    if (!v.password) e.password = 'Password is required';
    else if (probs.length && (mode === 'create' || v.password !== originalPassword)) e.password = `Needs ${probs.join(', ')}`;
    if (v.password !== v.confirmPassword) e.confirmPassword = 'Passwords do not match';
  }
  return e;
};

export const newOperationId = () =>
  `OP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

/* ---------- Create User wizard ---------- */
export interface PlantRole { plant: string; roleId: string }
export interface CreateUserWizardValues {
  userId: string; firstName: string; lastName: string; email: string; phone: string;
  plantRoles: PlantRole[]; password: string; confirmPassword: string;
  /** Selected plants (may include plants that have no role yet). Defaults to plants in plantRoles. */
  plants?: string[];
}
/** Plants that have no role assigned. */
export const missingRolePlants = (plants: string[], pr: PlantRole[]) => plants.filter(p => !pr.some(r => r.plant === p && r.roleId));
/** Drop role pairs whose plant is no longer selected. */
export const prunePlantRoles = (plants: string[], pr: PlantRole[]) => pr.filter(r => plants.includes(r.plant));
export const emptyWizard = (): CreateUserWizardValues => ({
  userId: '', firstName: '', lastName: '', email: '', phone: '',
  plantRoles: [], plants: [], password: '', confirmPassword: '',
});
export const displayNameOf = (v: { firstName: string; lastName: string }) =>
  [v.firstName.trim(), v.lastName.trim()].filter(Boolean).join(' ');

export const validateStep1 = (v: CreateUserWizardValues, existing: UmUser[]) => {
  const e: Record<string, string> = {};
  const id = v.userId.trim();
  if (!id) e.userId = 'Application User ID is required';
  else if (!/^[A-Za-z0-9]{1,12}$/.test(id)) e.userId = 'Use 1–12 letters or numbers';
  else if (existing.some(u => u.userId.toLowerCase() === id.toLowerCase())) e.userId = 'User ID already exists';
  if (!v.firstName.trim()) e.firstName = 'First name is required';
  if (!v.email.trim()) e.email = 'Contact email is required';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email';
  else if (existing.some(u => u.email.toLowerCase() === v.email.trim().toLowerCase())) e.email = 'Email already exists';
  if (v.phone.trim() && !/^[0-9]{7,15}$/.test(v.phone.trim())) e.phone = 'Use 7–15 digits';
  return e;
};
export const validateStep2 = (v: CreateUserWizardValues) => {
  const e: Record<string, string> = {};
  const plants = v.plants ?? [...new Set(v.plantRoles.map(r => r.plant).filter(Boolean))];
  if (plants.length === 0 && v.plantRoles.length === 0) e.plants = 'Please select at least one plant';
  if (v.plantRoles.length === 0) e.plantRoles = 'Add at least one plant role';
  const missing = missingRolePlants(plants, v.plantRoles);
  if (missing.length) e.plantRoles = `Pick a role for plant ${missing.join(', ')}`;
  const seen = new Set<string>();
  v.plantRoles.forEach((r, i) => {
    if (!r.plant) e[`plant${i}`] = 'Pick a plant';
    if (!r.roleId) e[`role${i}`] = 'Pick a role';
    const k = `${r.plant}|${r.roleId}`;
    if (r.plant && r.roleId && seen.has(k)) e[`role${i}`] = 'Duplicate plant and role';
    seen.add(k);
  });
  return e;
};
export const validateStep3 = (v: CreateUserWizardValues) => {
  const e: Record<string, string> = {};
  if (v.password.length !== 10) e.password = 'Password must be exactly 10 characters';
  if (v.confirmPassword !== v.password) e.confirmPassword = 'Passwords do not match';
  return e;
};

export interface CreateUserPayload {
  create: {
    user: string; first_name: string; last_name: string;
    plants: { werks: string }[]; roles: { werks: string; role: string }[];
    email: string; contact: string; password: string; zconfpswd: string; status: 'ACTIVE' | 'INACTIVE';
  };
}
export const buildCreateUserPayload = (v: CreateUserWizardValues, roles: UmRole[], status: 'ACTIVE' | 'INACTIVE' = 'ACTIVE'): CreateUserPayload => ({
  create: {
    user: v.userId.trim(), first_name: v.firstName.trim(), last_name: v.lastName.trim(),
    plants: [...new Set(v.plantRoles.map(r => r.plant).filter(Boolean))].map(werks => ({ werks })),
    roles: v.plantRoles.filter(r => r.plant && r.roleId).map(r => { const x = roles.find(y => y.id === r.roleId); return { werks: r.plant, role: x?.code ?? x?.name ?? r.roleId }; }),
    email: v.email.trim(), contact: v.phone.trim(), password: v.password, zconfpswd: v.confirmPassword, status,
  },
});

export interface EditUserPayload { edit: CreateUserPayload['create'] }
/** Plant/role pairs for an edited user: keep saved pairs when plants and roles are unchanged, else pair every plant with every role. */
export const editPlantRoles = (v: UserFormValues, u: UmUser): PlantRole[] => {
  if (v.plantRoles) return prunePlantRoles(v.plants, v.plantRoles).filter(r => r.roleId);
  const same = v.plants.join() === u.plants.join() && v.roleIds.join() === u.roleIds.join();
  if (same && u.plantRoles?.length) return u.plantRoles;
  return v.plants.flatMap(plant => v.roleIds.map(roleId => ({ plant, roleId })));
};
export const buildEditUserPayload = (v: UserFormValues, u: UmUser, roles: UmRole[]): EditUserPayload => {
  const nameChanged = v.name.trim() !== u.name.trim();
  const parts = v.name.trim().split(/\s+/);
  const firstName = !nameChanged && u.firstName !== undefined ? u.firstName : parts[0] ?? '';
  const lastName = !nameChanged && u.lastName !== undefined ? u.lastName : parts.slice(1).join(' ');
  const { create } = buildCreateUserPayload({ userId: u.userId, firstName, lastName, email: v.email, phone: v.phone, plantRoles: editPlantRoles(v, u), password: v.password, confirmPassword: v.confirmPassword }, roles, v.status === 'Inactive' ? 'INACTIVE' : 'ACTIVE');
  return { edit: create };
};

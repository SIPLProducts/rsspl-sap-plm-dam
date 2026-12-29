import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: vi.fn() }, from: vi.fn() } }));
vi.mock('./demoAdminSession', () => ({ withDemoAdmin: (f: () => unknown) => f() }));
vi.mock('./sapLogin', () => ({ getSapSession: vi.fn() }));

import { supabase } from '@/integrations/supabase/client';
import { getSapSession } from './sapLogin';
import { mergeSapRoleCodes, upsertSavedRole, deleteSavedRole, loadSavedRoles } from './savedRoles';

const invoke = vi.mocked(supabase.functions.invoke);
const sapSession = vi.mocked(getSapSession);
const role = { id: 'local', code: 'Engineer', name: 'Engineer', description: 'Engineering role', type: 'Custom' as const, permissions: { '/user-management': ['view' as const] } };

beforeEach(() => {
  vi.clearAllMocks();
  sapSession.mockReturnValue(null);
});

describe('mergeSapRoleCodes', () => {
  it('keeps saved roles and adds unsaved SAP role codes once', () => {
    const saved = [{ id: '1', code: 'ADMIN', name: 'Admin', description: 'x', permissions: { dashboard: ['view' as const] } }];
    const out = mergeSapRoleCodes(saved as never, ['admin', 'APPROVER', 'approver', '']);
    expect(out.map(r => r.code)).toEqual(['ADMIN', 'APPROVER']);
    expect(out[0].permissions).toEqual({ dashboard: ['view'] });
  });
});

describe('non-admin SAP role persistence', () => {
  it('loads role definitions through the protected service', async () => {
    sapSession.mockReturnValue({ roles: ['Engineer'] } as never);
    invoke.mockResolvedValue({ data: { roles: [{ id: 'role-eng', code: 'Engineer', name: 'Engineer', description: 'Engineering', permissions: role.permissions }] }, error: null } as never);
    const roles = await loadSavedRoles();
    expect(invoke).toHaveBeenCalledWith('user-management-roles', { body: { action: 'list' } });
    expect(roles[0]).toMatchObject({ id: 'role-eng', code: 'Engineer', permissions: role.permissions });
  });

  it('uses the protected service for role create and edit', async () => {
    sapSession.mockReturnValue({ roles: ['Engineer'] } as never);
    invoke.mockResolvedValue({ data: { role: { id: 'stored-id' } }, error: null } as never);
    const stored = await upsertSavedRole(role);
    expect(invoke).toHaveBeenCalledWith('user-management-roles', { body: { action: 'upsert', role } });
    expect(stored.id).toBe('stored-id');
  });

  it('uses the protected service for role delete', async () => {
    sapSession.mockReturnValue({ roles: ['Engineer'] } as never);
    invoke.mockResolvedValue({ data: { ok: true }, error: null } as never);
    await deleteSavedRole(role);
    expect(invoke).toHaveBeenCalledWith('user-management-roles', { body: { action: 'delete', code: 'Engineer' } });
  });

  it('does not turn a refused role save into a success', async () => {
    sapSession.mockReturnValue({ roles: ['Engineer'] } as never);
    invoke.mockResolvedValue({ data: null, error: { message: 'denied' } } as never);
    await expect(upsertSavedRole(role)).rejects.toThrow('Role management is unavailable. Please sign in again.');
  });
});

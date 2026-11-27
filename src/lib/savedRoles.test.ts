import { describe, it, expect, vi } from 'vitest';
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('./demoAdminSession', () => ({ withDemoAdmin: (f: () => unknown) => f() }));
import { mergeSapRoleCodes } from './savedRoles';

describe('mergeSapRoleCodes', () => {
  it('keeps saved roles and adds unsaved SAP role codes once', () => {
    const saved = [{ id: '1', code: 'ADMIN', name: 'Admin', description: 'x', permissions: { dashboard: ['view' as const] } }];
    const out = mergeSapRoleCodes(saved as never, ['admin', 'APPROVER', 'approver', '']);
    expect(out.map(r => r.code)).toEqual(['ADMIN', 'APPROVER']);
    expect(out[0].permissions).toEqual({ dashboard: ['view'] });
  });
});

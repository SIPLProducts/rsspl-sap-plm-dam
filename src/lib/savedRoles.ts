/** Roles confirmed by SAP are kept in the app database, because SAP has no role-list API. */
import { supabase } from '@/integrations/supabase/client';
import { withDemoAdmin } from './demoAdminSession';
import type { UmRole } from './userManagement';
import { getSapSession } from './sapLogin';

/* eslint-disable @typescript-eslint/no-explicit-any */

const isNonAdminSapSession = () => {
  const sap = getSapSession();
  return !!sap && !(sap.roles ?? []).some(r => r.toUpperCase() === 'ADMIN');
};

async function invokeRoleManagement(body: Record<string, unknown>): Promise<any> {
  const { data, error } = await supabase.functions.invoke('user-management-roles', { body });
  if (error) {
    let message = 'Role management is unavailable. Please sign in again.';
    try {
      const response = (error as { context?: Response }).context;
      const payload = response ? await response.json() : null;
      if (payload?.error) message = payload.error;
    } catch { /* keep the safe fallback */ }
    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

const table = () => (supabase as any).from('um_roles');

export async function loadSavedRoles(): Promise<UmRole[]> {
  if (isNonAdminSapSession()) {
    const data = await invokeRoleManagement({ action: 'list' });
    return (data.roles ?? []).map((r: any) => ({ id: r.id, code: r.code, name: r.name, description: r.description ?? '', type: 'Custom' as const, permissions: r.permissions ?? {} }));
  }
  const { data, error } = await table().select('*').order('created_at');
  if (error) throw error;
  return (data ?? []).map((r: any) => ({ id: r.id, code: r.code, name: r.name, description: r.description, type: 'Custom' as const, permissions: r.permissions ?? {} }));
}

export async function upsertSavedRole(role: UmRole): Promise<UmRole> {
  if (isNonAdminSapSession()) {
    const data = await invokeRoleManagement({ action: 'upsert', role });
    return { ...role, id: data.role.id };
  }
  return withDemoAdmin(async () => {
    const { data, error } = await table().upsert({ code: role.code ?? role.name, name: role.name, description: role.description, permissions: role.permissions }, { onConflict: 'code' }).select().single();
    if (error) throw error;
    return { ...role, id: data.id };
  });
}

export async function deleteSavedRole(role: UmRole): Promise<void> {
  if (isNonAdminSapSession()) {
    await invokeRoleManagement({ action: 'delete', code: role.code ?? role.name });
    return;
  }
  await withDemoAdmin(async () => {
    const { error } = await table().delete().eq('code', role.code ?? role.name);
    if (error) throw error;
  });
}

/** Adds roles seen on SAP users (ZROLE) that are not saved yet, with no screens assigned. */
export function mergeSapRoleCodes(saved: UmRole[], codes: string[]): UmRole[] {
  const known = new Set(saved.map(r => (r.code ?? r.name).toUpperCase()));
  const extra: UmRole[] = [];
  for (const c of codes.map(x => x.trim()).filter(Boolean)) {
    const k = c.toUpperCase();
    if (known.has(k)) continue;
    known.add(k);
    extra.push({ id: `sap-role-${k}`, code: k, name: c, description: '', type: 'Standard', permissions: {} });
  }
  return [...saved, ...extra];
}

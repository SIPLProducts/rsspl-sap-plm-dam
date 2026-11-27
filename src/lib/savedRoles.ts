/** Roles confirmed by SAP are kept in the app database, because SAP has no role-list API. */
import { supabase } from '@/integrations/supabase/client';
import { withDemoAdmin } from './demoAdminSession';
import type { UmRole } from './userManagement';

/* eslint-disable @typescript-eslint/no-explicit-any */
const table = () => (supabase as any).from('um_roles');

export async function loadSavedRoles(): Promise<UmRole[]> {
  const { data, error } = await table().select('*').order('created_at');
  if (error) throw error;
  return (data ?? []).map((r: any) => ({ id: r.id, code: r.code, name: r.name, description: r.description, type: 'Custom' as const, permissions: r.permissions ?? {} }));
}

export async function upsertSavedRole(role: UmRole): Promise<UmRole> {
  return withDemoAdmin(async () => {
    const { data, error } = await table().upsert({ code: role.code ?? role.name, name: role.name, description: role.description, permissions: role.permissions }, { onConflict: 'code' }).select().single();
    if (error) throw error;
    return { ...role, id: data.id };
  });
}

export async function deleteSavedRole(role: UmRole): Promise<void> {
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

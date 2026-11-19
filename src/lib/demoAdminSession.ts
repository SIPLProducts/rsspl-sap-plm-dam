import { supabase } from '@/integrations/supabase/client';
import { getCurrentRole } from '@/lib/roles';

let inFlight: Promise<boolean> | null = null;

const isDemoAdmin = () =>
  typeof window !== 'undefined' &&
  localStorage.getItem('demo_session') === '1' &&
  getCurrentRole() === 'ADMIN';

const startDemoAdminSession = async (): Promise<boolean> => {
  const { data, error } = await supabase.functions.invoke('demo-admin-session');
  if (error || !data?.access_token) return false;
  const { error: setErr } = await supabase.auth.setSession({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
  });
  return !setErr;
};

/**
 * Makes sure the Admin demo role has the real admin account signed in, so
 * saving SAP settings is accepted. Does nothing for other roles or when a
 * session already exists (unless `force`, used after a refused save).
 */
export const ensureDemoAdminSession = async (force = false): Promise<boolean> => {
  if (!isDemoAdmin()) return false;
  if (!force) {
    const { data } = await supabase.auth.getSession();
    if (data.session) return true;
  }
  if (!inFlight) inFlight = startDemoAdminSession().catch(() => false).finally(() => { inFlight = null; });
  return inFlight;
};

const isPermissionDenied = (e: unknown) =>
  !!e && typeof e === 'object' && (e as { code?: string }).code === '42501';

/** Runs a settings write; for the Admin demo role, restores admin access and retries once if refused. */
export const withDemoAdmin = async <T>(write: () => Promise<T>): Promise<T> => {
  await ensureDemoAdminSession();
  try {
    return await write();
  } catch (e) {
    if (isPermissionDenied(e) && (await ensureDemoAdminSession(true))) return write();
    throw e;
  }
};

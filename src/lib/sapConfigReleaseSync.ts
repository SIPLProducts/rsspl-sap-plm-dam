/** Reads, applies and records SAP API configuration releases against this environment's own settings. */
import { supabase } from '@/integrations/supabase/client';
import { withDemoAdmin } from '@/lib/demoAdminSession';
import { invalidateSapSettingsReads } from '@/lib/sapConfig';
import {
  buildRelease, diffRelease, learnTargetClient, releaseRowInsert, textHash, validateRelease,
  type ConfigRow, type ReleaseDiff, type ReleaseLogState, type SapConfigRelease,
} from '@/lib/sapConfigReleaseCore';

/** The login service this app version expects (supabase/functions/sap-login). */
export const LOGIN_SERVICE_CONTRACT = 2;

export const environmentId = () =>
  textHash(String(import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '').toLowerCase());

export const loadBundledRelease = async (): Promise<SapConfigRelease> =>
  (await import('@/config/sapConfigRelease.json')).default as unknown as SapConfigRelease;

const readRows = async (): Promise<ConfigRow[]> => {
  const { data, error } = await supabase.from('sap_api_configs').select('*').order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
};
export interface ReleaseLog extends ReleaseLogState { isSource: boolean }
/** `available: false` means the applied-release log does not exist here yet (one-time database setup pending). */
export const readReleaseLog = async (): Promise<ReleaseLog> => {
  const { data, error } = await supabase
    .from('sap_config_releases')
    .select('release_id, generated_at, applied_at, origin')
    .order('generated_at', { ascending: false })
    .limit(50);
  if (error) return { available: false, isSource: false };
  const rows = data ?? [];
  const latest = rows.find(r => r.origin !== 'source');
  return { available: true, isSource: rows.some(r => r.origin === 'source'), latest: latest && { release_id: latest.release_id, generated_at: latest.generated_at, applied_at: latest.applied_at } };
};

export interface ReleaseStatus { diff: ReleaseDiff; log: ReleaseLog; isSource: boolean; problems: string[] }
export const readReleaseStatus = async (release: SapConfigRelease): Promise<ReleaseStatus> => {
  const problems = validateRelease(release);
  const [rows, log] = await Promise.all([readRows(), readReleaseLog()]);
  const empty: ReleaseDiff = { missing: [], outdated: [], inactiveHere: [], extras: [], unchanged: 0 };
  return {
    diff: problems.length ? empty : diffRelease(release, rows),
    log, problems,
    // The source is marked in its own database; the build fingerprint covers a source without that mark.
    isSource: log.isSource || release.source?.id === environmentId(),
  };
};

export interface ApplyResult { inserted: number; updated: number; failed: string[]; recorded: boolean }
/**
 * Adds APIs this environment lacks and updates the release-owned parts of the ones it has.
 * Never deletes, never switches an API on or off, never writes hosts, clients, credentials,
 * middleware values or timeouts. Admin only.
 */
export const applyRelease = async (release: SapConfigRelease, origin: 'bundled' | 'file'): Promise<ApplyResult> => {
  const problems = validateRelease(release);
  if (problems.length) throw new Error(`This release cannot be applied: ${problems[0]}`);
  invalidateSapSettingsReads();
  const result = await withDemoAdmin(async (): Promise<ApplyResult> => {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user?.id;
    if (!userId) throw new Error('Sign in as an admin to apply a configuration release.');
    const { data: isAdmin } = await supabase.rpc('has_role', { _user_id: userId, _role: 'admin' });
    if (!isAdmin) throw new Error('Only an admin can apply a configuration release.');
    // Compare against what is saved right now, not what the screen loaded earlier.
    const rows = await readRows();
    const diff = diffRelease(release, rows);
    const client = learnTargetClient(release, rows);
    const failed: string[] = [];
    let inserted = 0, updated = 0;
    if (diff.missing.length) {
      const { error } = await supabase.from('sap_api_configs').insert(diff.missing.map(api => releaseRowInsert(api, release.sourceClient, client)) as any);
      if (error) failed.push(`Adding ${diff.missing.length} APIs: ${error.message}`); else inserted = diff.missing.length;
    }
    for (const { api, row, patch } of diff.outdated) {
      const { error } = await supabase.from('sap_api_configs').update(patch as any).eq('id', row.id);
      if (error) failed.push(`${api.name} (${api.method}): ${error.message}`); else updated += 1;
    }
    let recorded = false;
    if (!failed.length) {
      const { error } = await supabase.from('sap_config_releases').insert({
        release_id: release.releaseId, generated_at: release.generatedAt, source: release.source?.label || '',
        origin, inserted_count: inserted, updated_count: updated,
      });
      recorded = !error;
    }
    return { inserted, updated, failed, recorded };
  });
  invalidateSapSettingsReads();
  return result;
};

/** A release of what is saved here now, for download on the source environment. */
export const exportCurrentRelease = async (label: string): Promise<SapConfigRelease> => {
  const release = buildRelease(await readRows(), { sourceId: environmentId(), label });
  const problems = validateRelease(release);
  if (problems.length) throw new Error(`The saved APIs cannot form a release: ${problems[0]}`);
  return release;
};

export type LoginServiceState =
  | { state: 'ok'; loginApi: string }
  | { state: 'outdated' }
  | { state: 'problem'; message: string }
  | { state: 'unreachable'; message: string };

/** Asks the login service for its version and whether it can read this environment's settings. */
export const probeLoginService = async (): Promise<LoginServiceState> => {
  try {
    const { data, error } = await supabase.functions.invoke('sap-login', { body: { probe: true } });
    if (error) {
      const status = (error as { context?: Response }).context?.status;
      // A login service from before this check answers a probe as an invalid sign-in.
      if (status === 400) return { state: 'outdated' };
      return { state: 'unreachable', message: error.message || 'The login service did not answer.' };
    }
    if (data?.service !== 'sap-login' || !(Number(data.contract) >= LOGIN_SERVICE_CONTRACT)) return { state: 'outdated' };
    const s = data.settings || {};
    if (!s.readable) return { state: 'problem', message: `The login service cannot read this environment's API settings${s.problem ? ` (${s.problem})` : ''}.` };
    if (!s.loginApi) return { state: 'problem', message: `The login service read ${Number(s.apis) || 0} APIs but found no active Login API (POST /pr/login/login).` };
    if (!s.sapSystem) return { state: 'problem', message: 'The login service found no active SAP System.' };
    if (!s.middleware) return { state: 'problem', message: 'The login service has no middleware address.' };
    return { state: 'ok', loginApi: String(s.loginApiAddress || '') };
  } catch (e) {
    return { state: 'unreachable', message: e instanceof Error ? e.message : 'The login service did not answer.' };
  }
};

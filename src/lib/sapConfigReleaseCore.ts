/**
 * SAP API configuration release: the environment-neutral part of API Settings
 * (addresses, request templates, field mappings) that travels DEV -> QAS.
 * Hosts, SAP clients, credentials, middleware settings and timeouts never enter a release.
 * Pure helpers only; database access lives in sapConfigReleaseSync.ts.
 */
export const RELEASE_FORMAT = 1;
/** SAP ABAP confirmed this shared Login / User Management address. */
export const CONFIRMED_LOGIN_PATH = '/pr/login/login';

export interface ReleaseApi {
  name: string;
  method: string;
  module: string;
  description: string;
  endpointPath: string;
  authType: string;
  status: 'Active' | 'Inactive';
  bodyRootKey: string;
  bodyTemplate: string;
  fields: unknown[];
}
export interface SapConfigRelease {
  format: number;
  releaseId: string;
  generatedAt: string;
  /** Opaque fingerprint of the environment the release was taken from. */
  source: { id: string; label: string };
  /** SAP client used in the source addresses; swapped for the target's client when applied. */
  sourceClient: string;
  apis: ReleaseApi[];
}
/** A `sap_api_configs` database row. */
export type ConfigRow = Record<string, any>;

const API_KEYS = ['name', 'method', 'module', 'description', 'endpointPath', 'authType', 'status', 'bodyRootKey', 'bodyTemplate', 'fields'];
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const SECRET_KEY = /pass|pswd|secret|token/i;
const text = (v: unknown) => String(v ?? '');

export const releaseIdentity = (name: unknown, method: unknown) =>
  `${text(name).trim().toLowerCase()}|${text(method).trim().toUpperCase()}`;

/** Small stable text hash (works on plain http pages, where Web Crypto is unavailable). */
export const textHash = (value: string): string => {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < value.length; i++) {
    const ch = value.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return ((h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0'));
};

/** Empties password-like sample values in a request template; everything else is kept as typed. */
export const blankSecrets = (template: unknown): string => {
  const raw = text(template);
  if (!raw.trim()) return '';
  try {
    const parsed = JSON.parse(raw);
    let changed = false;
    const walk = (node: any) => {
      if (Array.isArray(node)) { node.forEach(walk); return; }
      if (!node || typeof node !== 'object') return;
      for (const key of Object.keys(node)) {
        if (SECRET_KEY.test(key) && typeof node[key] === 'string') {
          if (node[key] !== '') { node[key] = ''; changed = true; }
        } else walk(node[key]);
      }
    };
    walk(parsed);
    return changed ? JSON.stringify(parsed, null, 2) : raw;
  } catch {
    return raw.replace(/("[^"]*(?:pass|pswd|secret|token)[^"]*"\s*:\s*)"[^"]*"/gi, '$1""');
  }
};

const rowToApi = (r: ConfigRow): ReleaseApi => ({
  name: text(r.name),
  method: text(r.method).trim().toUpperCase() || 'GET',
  module: text(r.module).trim(),
  description: text(r.description).trim(),
  endpointPath: text(r.endpoint_path).trim(),
  authType: text(r.auth_type).trim() || 'Basic Auth',
  status: r.status === 'Active' ? 'Active' : 'Inactive',
  bodyRootKey: text(r.body_root_key).trim(),
  bodyTemplate: blankSecrets(r.body_template),
  fields: Array.isArray(r.fields) ? r.fields : [],
});

const clientOf = (path: string) => /[?&]sap-client=([^&]+)/i.exec(path)?.[1] ?? '';
const pathOnly = (path: unknown) => text(path).trim().split('?')[0].toLowerCase();

/**
 * The SAP client this environment uses, learned from saved addresses that already match a released
 * address. The SAP System's own client box is not used: requests take the client from each address.
 */
export const learnTargetClient = (release: SapConfigRelease, rows: ConfigRow[]): string => {
  const released = new Set(release.apis.filter(a => clientOf(a.endpointPath) === release.sourceClient).map(a => pathOnly(a.endpointPath)));
  const counts = new Map<string, number>();
  rows.forEach(r => { const c = clientOf(text(r.endpoint_path)); if (c && released.has(pathOnly(r.endpoint_path))) counts.set(c, (counts.get(c) || 0) + 1); });
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
};
/** An API already on the released address keeps its own client; a new or moved address gets the environment's. */
const clientForRow = (api: ReleaseApi, row: ConfigRow, learned: string) =>
  (pathOnly(row.endpoint_path) === pathOnly(api.endpointPath) && clientOf(text(row.endpoint_path))) || learned;

/** Builds a release from saved API rows. Rows tied to one SAP system are environment-specific and stay out. */
export const buildRelease = (rows: ConfigRow[], meta: { sourceId: string; label: string; generatedAt?: string }): SapConfigRelease => {
  const seen = new Set<string>();
  const apis = rows
    .filter(r => !text(r.system).trim())
    .map(rowToApi)
    .filter(api => {
      const key = releaseIdentity(api.name, api.method);
      if (!api.name.trim() || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => releaseIdentity(a.name, a.method).localeCompare(releaseIdentity(b.name, b.method)));
  const counts = new Map<string, number>();
  apis.forEach(a => { const c = clientOf(a.endpointPath); if (c) counts.set(c, (counts.get(c) || 0) + 1); });
  const sourceClient = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
  const generatedAt = meta.generatedAt || new Date().toISOString();
  return {
    format: RELEASE_FORMAT,
    releaseId: `${generatedAt.slice(0, 10)}-${textHash(JSON.stringify(apis)).slice(0, 8)}`,
    generatedAt,
    source: { id: meta.sourceId, label: meta.label },
    sourceClient,
    apis,
  };
};

const isLoginPath = (path: string, prefix: string) => new RegExp(`/${prefix}/login/login/?(?:\\?|$)`, 'i').test(path.trim());

/** Every reason a release must not be applied or shipped. Empty means it is safe. */
export const validateRelease = (release: unknown): string[] => {
  const r = release as SapConfigRelease;
  if (!r || typeof r !== 'object') return ['This is not a configuration release file.'];
  const problems: string[] = [];
  if (r.format !== RELEASE_FORMAT) problems.push(`Unsupported release format "${text(r.format)}".`);
  if (!text(r.releaseId).trim()) problems.push('The release has no name.');
  if (!r.generatedAt || Number.isNaN(Date.parse(r.generatedAt))) problems.push('The release has no valid date.');
  if (!Array.isArray(r.apis) || r.apis.length === 0) return [...problems, 'The release contains no APIs.'];
  const seen = new Set<string>();
  r.apis.forEach((api, i) => {
    const label = `"${text(api?.name).trim() || `API ${i + 1}`}" (${text(api?.method)})`;
    if (!api || typeof api !== 'object') { problems.push(`API ${i + 1} is not valid.`); return; }
    const extra = Object.keys(api).filter(k => !API_KEYS.includes(k));
    if (extra.length) problems.push(`${label} carries values a release must not contain: ${extra.join(', ')}.`);
    if (!text(api.name).trim()) problems.push(`API ${i + 1} has no name.`);
    if (!METHODS.includes(text(api.method))) problems.push(`${label} has an unknown method.`);
    if (api.status !== 'Active' && api.status !== 'Inactive') problems.push(`${label} has an unknown status.`);
    const path = text(api.endpointPath);
    if (api.status === 'Active' && !path.trim()) problems.push(`${label} is active but has no address.`);
    if (path && (!path.startsWith('/') || path.includes('://') || path !== path.trim())) problems.push(`${label} must have an address that starts with "/" and names no server.`);
    if (isLoginPath(path, 'dam')) problems.push(`${label} points to /dam/login/login; SAP confirmed ${CONFIRMED_LOGIN_PATH}.`);
    if (!Array.isArray(api.fields)) problems.push(`${label} has field mappings that are not a list.`);
    if (blankSecrets(api.bodyTemplate) !== text(api.bodyTemplate)) problems.push(`${label} has a password or secret value in its request template.`);
    const key = releaseIdentity(api.name, api.method);
    if (seen.has(key)) problems.push(`${label} appears more than once.`);
    seen.add(key);
  });
  const login = r.apis.some(a => a && a.status === 'Active' && a.method === 'POST' && isLoginPath(text(a.endpointPath), 'pr') && /"LOGIN"\s*:/i.test(text(a.bodyTemplate)));
  if (!login) problems.push(`The release has no active Login API (POST ${CONFIRMED_LOGIN_PATH} with a LOGIN request template).`);
  return problems;
};

/** Source addresses carry the source SAP client; the target keeps its own. */
export const endpointForTarget = (path: string, sourceClient: string, targetClient: string): string => {
  const from = text(sourceClient).trim(), to = text(targetClient).trim();
  if (!from || !to || from === to) return path;
  return path.replace(new RegExp(`([?&]sap-client=)${from.replace(/[^\w-]/g, '')}(?=&|$)`, 'i'), `$1${to}`);
};

const canonicalJson = (value: unknown): string => {
  const raw = text(value).trim();
  if (!raw) return '';
  try { return JSON.stringify(JSON.parse(raw)); } catch { return raw; }
};
const canonicalFields = (fields: unknown): string =>
  JSON.stringify((Array.isArray(fields) ? fields : []).map(f => {
    if (!f || typeof f !== 'object') return f;
    const { id: _id, ...rest } = f as Record<string, unknown>;
    return Object.fromEntries(Object.entries(rest).sort(([a], [b]) => a.localeCompare(b)));
  }));

/** The only columns a release may write on an existing API. Connection, credentials, timeout and status are never touched. */
export const releaseRowPatch = (api: ReleaseApi, sourceClient: string, targetClient: string) => ({
  endpoint_path: endpointForTarget(api.endpointPath, sourceClient, targetClient),
  module: api.module,
  description: api.description,
  auth_type: api.authType,
  body_root_key: api.bodyRootKey,
  body_template: api.bodyTemplate,
  fields: api.fields,
});
/** A missing API is added without connection details, so it inherits the target's SAP System and Middleware settings. */
export const releaseRowInsert = (api: ReleaseApi, sourceClient: string, targetClient: string) => ({
  name: api.name, method: api.method, system: '', status: api.status,
  ...releaseRowPatch(api, sourceClient, targetClient),
});

const CHANGE_LABELS: Record<string, string> = {
  endpoint_path: 'Address', module: 'Module', description: 'Description', auth_type: 'Authentication type',
  body_root_key: 'Template root', body_template: 'Request template', fields: 'Field mappings',
};
const changedParts = (row: ConfigRow, patch: ReturnType<typeof releaseRowPatch>): string[] => {
  const out: string[] = [];
  if (text(row.endpoint_path).trim() !== patch.endpoint_path) out.push('endpoint_path');
  if (text(row.module).trim() !== patch.module) out.push('module');
  if (text(row.description).trim() !== patch.description) out.push('description');
  if (text(row.auth_type).trim() !== patch.auth_type) out.push('auth_type');
  if (text(row.body_root_key).trim() !== patch.body_root_key) out.push('body_root_key');
  // Password-like sample values are never part of a release, so they are not a difference either.
  if (canonicalJson(blankSecrets(row.body_template)) !== canonicalJson(patch.body_template)) out.push('body_template');
  if (canonicalFields(row.fields) !== canonicalFields(patch.fields)) out.push('fields');
  return out.map(k => CHANGE_LABELS[k]);
};

export interface ReleaseDiff {
  missing: ReleaseApi[];
  outdated: { api: ReleaseApi; row: ConfigRow; changes: string[]; patch: ReturnType<typeof releaseRowPatch> }[];
  /** Active in the release, switched off here. Reported only; a release never switches an API on or off. */
  inactiveHere: ReleaseApi[];
  /** Saved here but not part of the release. Reported only; a release never deletes. */
  extras: ConfigRow[];
  unchanged: number;
}

export const diffRelease = (release: SapConfigRelease, rows: ConfigRow[]): ReleaseDiff => {
  const learned = learnTargetClient(release, rows);
  const global = rows.filter(r => !text(r.system).trim());
  const byKey = new Map<string, ConfigRow[]>();
  global.forEach(r => { const k = releaseIdentity(r.name, r.method); byKey.set(k, [...(byKey.get(k) || []), r]); });
  const diff: ReleaseDiff = { missing: [], outdated: [], inactiveHere: [], extras: [], unchanged: 0 };
  const keys = new Set<string>();
  for (const api of release.apis) {
    const key = releaseIdentity(api.name, api.method);
    keys.add(key);
    const matches = byKey.get(key);
    if (!matches?.length) { diff.missing.push(api); continue; }
    for (const row of matches) {
      const patch = releaseRowPatch(api, release.sourceClient, clientForRow(api, row, learned));
      const changes = changedParts(row, patch);
      if (changes.length) diff.outdated.push({ api, row, changes, patch }); else diff.unchanged += 1;
    }
    if (api.status === 'Active' && matches.every(r => r.status !== 'Active')) diff.inactiveHere.push(api);
  }
  diff.extras = global.filter(r => !keys.has(releaseIdentity(r.name, r.method)));
  return diff;
};

export interface ReleaseLogState { available: boolean; latest?: { release_id: string; generated_at: string; applied_at: string } }

/**
 * A bundled release is applied without asking only on a target environment, only when the
 * applied-release log can be read, and only when it is newer than the last one applied, so a
 * release is applied once and an older build can never undo a newer release.
 */
export const shouldAutoApply = (release: SapConfigRelease, log: ReleaseLogState, isSource: boolean): boolean => {
  if (isSource || !log.available) return false;
  if (!log.latest) return true;
  return Date.parse(log.latest.generated_at) < Date.parse(release.generatedAt);
};

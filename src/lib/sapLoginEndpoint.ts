import type { SapApiConfig } from './sapConfig';

/** SAP ABAP confirmed /pr/login/login; a saved /dam/login/login row is used only when no /pr row matches. */
export const isSapLoginEndpoint = (path: string) => /\/(?:dam|pr)\/login\/login\/?(?:\?|$)/i.test(path.trim());
export const isDamLoginEndpoint = (path: string) => /\/dam\/login\/login\/?(?:\?|$)/i.test(path.trim());
export function loginTemplateAction(config: SapApiConfig): string {
  try {
    const body = JSON.parse(config.bodyTemplate || '{}');
    return Object.keys(body).map(k => k.toUpperCase()).find(k => ['LOGIN', 'CREATE', 'EDIT', 'DELETE'].includes(k)) || '';
  } catch { return ''; }
}
export function preferConfirmedConfig(configs: SapApiConfig[], predicate: (c: SapApiConfig) => boolean) {
  const matches = configs.filter(predicate);
  return matches.find(c => !isDamLoginEndpoint(c.endpointPath || '')) ?? matches[0];
}

/** Action-specific rows, including inactive rows, take precedence over generic legacy connections. */
export function selectLoginWriteConfig(configs: SapApiConfig[], method: string, action: string) {
  const candidates = configs.filter(c => (c.method || '').toUpperCase() === method && isSapLoginEndpoint(c.endpointPath || ''));
  const configuredAction = (c: SapApiConfig) => loginTemplateAction(c) || (/\b(create|edit|delete)\b/i.exec(c.name || '')?.[1].toUpperCase() ?? '');
  const specific = candidates.filter(c => configuredAction(c) === action);
  const choices = specific.length ? specific : candidates.filter(c => !configuredAction(c) && !/login/i.test(c.name || ''));
  return preferConfirmedConfig(choices, c => c.status === 'Active');
}

import { getActiveSapSystem, loadSapConfigs, resolveConfig, type SapApiConfig } from '@/lib/sapConfig';

export type NotificationReleaseAction = 'TASK_RELEASE' | 'PUT_IN_PROCESS';

export function notificationReleaseActionOf(config: SapApiConfig): string | undefined {
  try {
    const body: unknown = JSON.parse(config.bodyTemplate || '{}');
    if (!body || typeof body !== 'object' || Array.isArray(body)) return undefined;
    const action = Object.entries(body).find(([key]) => key.toUpperCase() === 'ACTION')?.[1];
    return String(action ?? '').trim().toUpperCase();
  } catch { return undefined; }
}

/** Release-only selection: never change global selection rules for other SAP callers. */
export function getNotificationReleaseConfigs(
  action: NotificationReleaseAction,
  configs: SapApiConfig[] = loadSapConfigs().map(resolveConfig),
  system = getActiveSapSystem(),
): SapApiConfig[] {
  const environment = system.trim().toUpperCase();
  const matches = configs.filter(config => config.status === 'Active'
    && config.method.toUpperCase() === 'PUT'
    && /notification/i.test(`${config.name} ${config.endpointPath}`)
    && (!environment || !config.system?.trim() || config.system.trim().toUpperCase() === environment)
    // Put in Process never uses a card named for Reset/Set Deletion/Postpone/Complete.
    && (action !== 'PUT_IN_PROCESS' || !/reset|delet|postpone|complet/i.test(config.name)));
  const dedicated = matches.filter(config => notificationReleaseActionOf(config) === action);
  if (action === 'TASK_RELEASE') {
    const releaseOnly = dedicated.filter(config => !/task[\s_-]*complet/i.test(config.name));
    if (releaseOnly.length) return releaseOnly;
  }
  if (dedicated.length) return dedicated;
  // Task actions: never borrow the other task action's card; prefer the card named for this action.
  const isTaskComplete = (c: SapApiConfig) => /task[\s_-]*complet/i.test(c.name);
  const isTaskRelease = (c: SapApiConfig) => /task[\s_-]*release/i.test(c.name);
  const generic = matches.filter(config => notificationReleaseActionOf(config) === ''
    && (action !== 'TASK_RELEASE' || !isTaskComplete(config)));
  if (action === 'TASK_RELEASE') {
    const named = generic.filter(isTaskRelease);
    if (named.length) return named;
  }
  const changes = generic.filter(config => /change notification/i.test(config.name));
  return changes.length ? changes : generic;
}

export function chooseNotificationReleaseConfig(candidates: SapApiConfig[], selectedId?: string): SapApiConfig | undefined {
  if (selectedId) {
    const chosen = candidates.find(config => config.id === selectedId);
    if (!chosen) throw new Error('The selected Release API is no longer available for this action and SAP system. Close and reopen the dialog. No request was sent.');
    return chosen;
  }
  if (candidates.length > 1) throw new Error('Multiple Release APIs are available. Select the API in the confirmation dialog. No request was sent.');
  return candidates[0];
}
import { getActiveConfigs, type SapApiConfig } from '@/lib/sapConfig';

/** Active Notification PUT APIs whose body template declares exactly this ACTION. */
export function getNotificationActionCandidates(action: string, configs: SapApiConfig[] = getActiveConfigs('PUT')): SapApiConfig[] {
  return configs.filter(config => {
    if (config.status !== 'Active' || config.method.toUpperCase() !== 'PUT' || !/notification/i.test(`${config.name} ${config.endpointPath}`)) return false;
    try {
      const body = JSON.parse(config.bodyTemplate || '{}');
      const value = body && typeof body === 'object' ? Object.entries(body).find(([k]) => k.toLowerCase() === 'action')?.[1] : undefined;
      return String(value ?? '').trim().toUpperCase() === action;
    } catch { return false; }
  });
}

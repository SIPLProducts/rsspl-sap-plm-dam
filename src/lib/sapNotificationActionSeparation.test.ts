import { describe, it, expect } from 'vitest';
import { selectNotificationResetDeletionFlagConfig } from './sapNotificationResetDeletionFlag';
import { getNotificationReleaseConfigs } from './sapNotificationReleaseConfig';
const cfg = (id: string, name: string, action: string) => ({ id, name, method: 'PUT', status: 'Active', endpointPath: '/dam/notification/notification', bodyTemplate: JSON.stringify({ ACTION: action, QMNUM: '' }) }) as any;
describe('Release vs Reset separation', () => {
  it('Reset ignores a Release card with a copied Reset body', () => {
    const r = cfg('r', 'Reset deletion Flag for Notification', 'RESET_DELETE_FLAG');
    expect(selectNotificationResetDeletionFlagConfig([r, cfg('x', 'Notification Release', 'RESET_DELETE_FLAG')])?.id).toBe('r');
  });
  it('Release ignores a Reset-named card', () => {
    const list = getNotificationReleaseConfigs('PUT_IN_PROCESS', [cfg('p', 'Notification Release', 'PUT_IN_PROCESS'), cfg('r', 'Reset deletion Flag', 'PUT_IN_PROCESS')], '');
    expect(list.map(c => c.id)).toEqual(['p']);
  });
});

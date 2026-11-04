import { describe, it, expect } from 'vitest';
import { selectNotificationResetDeletionFlagConfig } from '@/lib/sapNotificationResetDeletionFlag';
import { getNotificationActionCandidates } from '@/lib/notificationActionCandidates';
import type { SapApiConfig } from '@/lib/sapConfig';

const cfg = (id: string) => ({ id, name: 'Reset deletion Flag for Notification', endpointPath: '/dam/notification/notification', method: 'PUT', status: 'Active', bodyTemplate: '{"ACTION":"RESET_DELETE_FLAG","QMNUM":"1"}' }) as unknown as SapApiConfig;

describe('Reset Deletion Flag API choice', () => {
  it('picks the only candidate automatically', () => { expect(selectNotificationResetDeletionFlagConfig([cfg('a')])?.id).toBe('a'); });
  it('requires a choice when two are active', () => {
    expect(() => selectNotificationResetDeletionFlagConfig([cfg('a'), cfg('b')])).toThrow(/Multiple/);
    expect(selectNotificationResetDeletionFlagConfig([cfg('a'), cfg('b')], 'b')?.id).toBe('b');
    expect(getNotificationActionCandidates('RESET_DELETE_FLAG', [cfg('a'), cfg('b')])).toHaveLength(2);
  });
  it('rejects a stale choice', () => { expect(() => selectNotificationResetDeletionFlagConfig([cfg('a'), cfg('b')], 'z')).toThrow(/no longer active/); });
});

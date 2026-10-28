import { describe, it, expect } from 'vitest';
import { getNotificationTaskReleaseConfigs } from '@/lib/sapNotificationTaskRelease';
import { selectNotificationTaskCompleteConfig } from '@/lib/sapNotificationTaskComplete';
const card = (id: string, name: string) => ({ id, name, method: 'PUT', status: 'Active', endpointPath: '/dam/notification/notification', bodyTemplate: '{}' } as any);
const cards = [card('c', 'Task_Complete'), card('r', 'Task Release')];
describe('task action API selection', () => {
  it('Release Task uses only the Task Release card', () => {
    expect(getNotificationTaskReleaseConfigs(cards).map(c => c.id)).toEqual(['r']);
  });
  it('Complete Task uses only the Task_Complete card', () => {
    expect(selectNotificationTaskCompleteConfig(cards)?.id).toBe('c');
  });
});

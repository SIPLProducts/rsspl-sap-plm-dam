import { describe, expect, it, vi } from 'vitest';
import { getNotificationTaskReleaseConfigs } from '@/lib/sapNotificationTaskRelease';
import { selectNotificationTaskCompleteConfig } from '@/lib/sapNotificationTaskComplete';
import type { SapApiConfig } from '@/lib/sapConfig';

vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: vi.fn(), getActiveConfigs: () => [], getActiveSapSystem: () => '', loadSapConfigs: () => [], resolveConfig: (c: unknown) => c }));
const base = { method: 'PUT', status: 'Active', baseUrl: '', endpointPath: '/dam/notification/notification', username: '', password: '', authType: '', sapClient: '300', timeout: '100', connectionMode: '', connectionModeUrl: '', connectionModePassword: '' };
const release = { ...base, id: 'r', name: 'Task Release', bodyTemplate: '{"ACTION":"TASK_RELEASE"}' } as SapApiConfig;
const completeMiscopied = { ...base, id: 'c', name: 'Task_Complete', bodyTemplate: '{"ACTION":"TASK_RELEASE"}' } as SapApiConfig;

describe('task actions with a miscopied Task_Complete template', () => {
  it('Release Task gets only the Task Release card (no choice)', () => {
    expect(getNotificationTaskReleaseConfigs([release, completeMiscopied]).map(c => c.id)).toEqual(['r']);
  });
  it('Complete Task gets only the Task_Complete card', () => {
    expect(selectNotificationTaskCompleteConfig([release, completeMiscopied])?.id).toBe('c');
  });
});

import { describe, expect, it, vi } from 'vitest';
import { getNotificationReleaseConfigs, chooseNotificationReleaseConfig } from '@/lib/sapNotificationReleaseConfig';
import { callReleaseNotificationTask } from '@/lib/sapNotificationTaskRelease';
import { callPutNotificationInProcess } from '@/lib/sapNotificationPutInProcess';
import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

vi.mock('@/lib/sapConfig', () => ({
  getActiveSapSystem: () => 'QAS', loadSapConfigs: () => [], resolveConfig: (config: unknown) => config, callSapViaProxy: vi.fn(),
}));
const api = (id: string, action: string, system = ''): SapApiConfig => ({
  id, name: `Notification ${id}`, system, status: 'Active', method: 'PUT', endpointPath: `/notification/${id}`,
  bodyTemplate: JSON.stringify({ ACTION: action }), baseUrl: '', authType: '', username: '', password: '',
  connectionMode: '', connectionModeUrl: '', connectionModePassword: '', sapClient: '', timeout: '',
});

describe('Separate Release API choices', () => {
  it('isolates candidates by exact action even when both APIs share a URL', () => {
    const task = api('task', 'TASK_RELEASE');
    const notification = { ...api('notification', 'PUT_IN_PROCESS'), endpointPath: task.endpointPath };
    expect(getNotificationReleaseConfigs('TASK_RELEASE', [notification, task])).toEqual([task]);
    expect(getNotificationReleaseConfigs('PUT_IN_PROCESS', [task, notification])).toEqual([notification]);
  });
  it('allows explicit duplicate selection without mutating templates and rejects a wrong/stale choice', () => {
    const configs = [api('first', 'TASK_RELEASE'), api('second', 'TASK_RELEASE')];
    const original = JSON.stringify(configs);
    const candidates = getNotificationReleaseConfigs('TASK_RELEASE', configs);
    expect(() => chooseNotificationReleaseConfig(candidates)).toThrow('Select the API');
    expect(chooseNotificationReleaseConfig(candidates, 'second')).toBe(configs[1]);
    expect(() => chooseNotificationReleaseConfig(candidates, 'removed')).toThrow('No request was sent');
    expect(JSON.stringify(configs)).toBe(original);
  });
  it('allows current-system and shared APIs but never falls back to another environment', () => {
    const shared = api('shared', 'TASK_RELEASE');
    const selected = api('selected', 'TASK_RELEASE', 'qas');
    const other = api('other', 'TASK_RELEASE', 'PRD');
    expect(getNotificationReleaseConfigs('TASK_RELEASE', [shared, selected, other])).toEqual([shared, selected]);
    expect(getNotificationReleaseConfigs('TASK_RELEASE', [other])).toEqual([]);
    expect(getNotificationReleaseConfigs('TASK_RELEASE', [{ ...selected, status: 'Inactive' }])).toEqual([]);
  });
  it('retains the generic Change fallback, excluding malformed templates and dedicated other actions', () => {
    const change = { ...api('change', ''), name: 'Change Notification', bodyTemplate: '{"CHANGE":{}}' };
    expect(getNotificationReleaseConfigs('TASK_RELEASE', [api('record', 'PUT_IN_PROCESS'), change])).toEqual([change]);
    expect(getNotificationReleaseConfigs('PUT_IN_PROCESS', [api('task', 'TASK_RELEASE')])).toEqual([]);
    expect(getNotificationReleaseConfigs('TASK_RELEASE', [{ ...change, bodyTemplate: 'bad json' }])).toEqual([]);
  });
  it('rejects cross-action transport usage before fetching a token or writing', async () => {
    await expect(callReleaseNotificationTask(api('record', 'PUT_IN_PROCESS'), '123', '2', '1')).rejects.toThrow('does not support Task Release');
    await expect(callPutNotificationInProcess(api('task', 'TASK_RELEASE'), '123')).rejects.toThrow('does not support Notification Release');
    expect(callSapViaProxy).not.toHaveBeenCalled();
  });
});
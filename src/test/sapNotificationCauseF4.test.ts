import { describe, expect, it } from 'vitest';
import {
  buildNotificationCauseF4Payload,
  findNotificationCauseF4Config,
  normalizeNotificationCauseF4Response,
} from '@/lib/sapNotificationCauseF4';
import type { SapApiConfig } from '@/lib/sapConfig';

describe('Notification Cause F4', () => {
  it('overlays the configured body template and preserves unrelated configured values', () => {
    const payload = buildNotificationCauseF4Payload({
      bodyRootKey: '',
      bodyTemplate: JSON.stringify({ action: '', FETCH_TYPE: '', FIELD: '', qmart: '', SAP_ONLY: 'keep' }),
    }, ' M1 ');
    expect(payload).toEqual({ action: 'FETCH', FETCH_TYPE: 'F4', FIELD: 'CAUSE', qmart: 'M1', SAP_ONLY: 'keep' });
  });

  it('adds required lookup keys when an older template does not contain them', () => {
    expect(buildNotificationCauseF4Payload({ bodyRootKey: '', bodyTemplate: '{}' }, 'M1')).toEqual({
      ACTION: 'FETCH', FETCH_TYPE: 'F4', FIELD: 'CAUSE', QMART: 'M1',
    });
  });

  it('normalizes groups, codes, text, and target fields case-insensitively', () => {
    const result = normalizeNotificationCauseF4Response({
      status: 'TRUE', message: 'F4 data fetched successfully.',
      targetFields: { groupField: 'CAUSE_CODEGRP', codeField: 'CAUSE_CODE', codeTextField: 'CAUSE_CODE_TEXT' },
      groups: [{ codeGroup: 'COMPRESR', codeGroupText: 'Compressor Causes', codes: [
        { code: '0001', codeText: 'Excessive Dust Ingress' },
        { code: '0001', codeText: 'Duplicate' },
      ] }],
    });
    expect(result.targetFields).toEqual({ groupField: 'CAUSE_CODEGRP', codeField: 'CAUSE_CODE', codeTextField: 'CAUSE_CODE_TEXT' });
    expect(result.groups).toEqual([{ value: 'COMPRESR', text: 'Compressor Causes', codes: [{ code: '0001', text: 'Excessive Dust Ingress' }] }]);
  });

  it('uses safe target defaults and surfaces invalid/error responses', () => {
    expect(normalizeNotificationCauseF4Response({ status: 'TRUE', groups: [] }).targetFields).toEqual({
      groupField: 'CAUSE_CODEGRP', codeField: 'CAUSE_CODE', codeTextField: 'CAUSE_CODE_TEXT',
    });
    expect(() => normalizeNotificationCauseF4Response('{bad')).toThrow('invalid JSON');
    expect(() => normalizeNotificationCauseF4Response({ STATUS: 'FALSE', MESSAGE: 'No catalog profile.' })).toThrow('No catalog profile.');
  });

  it('prefers a dedicated configured Cause F4 endpoint', () => {
    const config = (name: string, bodyTemplate = '{}'): SapApiConfig => ({
      name, bodyTemplate, endpointPath: '/dam/notification/notification', method: 'POST', status: 'Active',
    } as SapApiConfig);
    const configs = [config('Create Notification'), config('Notification Cause F4')];
    expect(findNotificationCauseF4Config(configs)?.name).toBe('Notification Cause F4');
  });
});
describe('Notification Task F4', () => {
  it('builds TASK payload and normalizes the live TASK response', async () => {
    const { buildNotificationCauseF4Payload, normalizeNotificationCauseF4Response, findNotificationCauseF4Config } = await import('@/lib/sapNotificationCauseF4');
    const payload = buildNotificationCauseF4Payload({ bodyTemplate: '{"ACTION":"","QMART":""}', bodyRootKey: '' } as never, 'M1', 'TASK') as Record<string, unknown>;
    expect(payload).toMatchObject({ ACTION: 'FETCH', FETCH_TYPE: 'F4', FIELD: 'TASK', QMART: 'M1' });
    const fs = await import('fs');
    const body = fs.readFileSync('/mnt/user-uploads/status_message_field_pasted-2.json', 'utf8');
    const result = normalizeNotificationCauseF4Response(body, 'TASK');
    expect(result.targetFields).toEqual({ groupField: 'TASK_CODEGRP', codeField: 'TASK_CODE', codeTextField: 'TASK_CODE_TEXT' });
    expect(result.groups[0].value).toBe('$$OSS001');
    expect(result.groups[0].codes[0]).toEqual({ code: '$$01', text: 'Additional info for SAP' });
    expect(normalizeNotificationCauseF4Response('{"groups":[]}', 'TASK').targetFields.codeField).toBe('TASK_CODE');
    const configs = [
      { name: 'Create Notification', endpointPath: '/x', bodyTemplate: '{}' },
      { name: 'Notification Task F4', endpointPath: '/x', bodyTemplate: '{}' },
    ] as never;
    expect(findNotificationCauseF4Config(configs, 'TASK')?.name).toBe('Notification Task F4');
  });
});

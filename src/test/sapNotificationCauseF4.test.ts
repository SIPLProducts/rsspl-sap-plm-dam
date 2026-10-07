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
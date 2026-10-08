import { describe, expect, it } from 'vitest';
import response from './fixtures-notification-activity-f4.json';
import { buildNotificationCauseF4Payload, findNotificationCauseF4Config, normalizeNotificationCauseF4Response, notificationF4Targets, updateNotificationF4Row, validateNotificationActivityContract } from '@/lib/sapNotificationCauseF4';
import { buildCreateNotificationPayload } from '@/lib/sapNotificationCreate';
import { buildChangeNotificationPayload } from '@/lib/sapNotificationChange';
import type { SapApiConfig } from '@/lib/sapConfig';

describe('Notification Activity F4', () => {
  const lookup = normalizeNotificationCauseF4Response(response, 'ACTIVITY');
  it('preserves configured request keys and uses the entered type', () => {
    expect(buildNotificationCauseF4Payload({ bodyRootKey: 'REQUEST', bodyTemplate: JSON.stringify({ REQUEST: { action: '', qmart: '', SAP_ONLY: 'keep' } }) }, ' Z9 ', 'ACTIVITY')).toEqual({ REQUEST: { action: 'FETCH', qmart: 'Z9', SAP_ONLY: 'keep', FETCH_TYPE: 'F4', FIELD: 'ACTIVITY' } });
    expect(findNotificationCauseF4Config([{ name: 'Create Notification' }, { name: 'Notification Activity F4' }] as SapApiConfig[], 'ACTIVITY')?.name).toBe('Notification Activity F4');
  });
  it('uses API target fields and dependent group codes, preserving other values', () => {
    expect(lookup.targetFields).toEqual(notificationF4Targets('ACTIVITY'));
    const row = { act_codegrp: '', act_code: '', act_code_text: '', ITEM_SORT_NO: '8', ACTTEXT: 'User text' };
    const group = lookup.groups[0];
    const code = group.codes[0];
    const selected = updateNotificationF4Row(updateNotificationF4Row(row, lookup, 'group', group.value), lookup, 'code', code.code);
    expect(selected).toEqual({ ...row, act_codegrp: group.value, act_code: code.code, act_code_text: code.text });
    expect(updateNotificationF4Row(selected, lookup, 'group', lookup.groups[1].value)).toEqual({ ...row, act_codegrp: lookup.groups[1].value });
    expect(updateNotificationF4Row({ ...selected, act_codegrp: lookup.groups[1].value }, lookup, 'code', code.code).act_code_text).toBe('');
  });
  it('honors alternate response metadata and reports Activity errors', () => {
    const custom = normalizeNotificationCauseF4Response({ ...response, targetFields: { groupField: 'GROUP', codeField: 'CODE', codeTextField: 'TEXT' } }, 'ACTIVITY');
    const group = custom.groups[0];
    const selected = updateNotificationF4Row({ GROUP: group.value, CODE: '', TEXT: '' }, custom, 'code', group.codes[0].code);
    expect(selected.TEXT).toBe(group.codes[0].text);
    expect(normalizeNotificationCauseF4Response({ groups: [] }, 'ACTIVITY').targetFields).toEqual(notificationF4Targets('ACTIVITY'));
    expect(() => normalizeNotificationCauseF4Response('{bad', 'ACTIVITY')).toThrow('Activity F4 API returned invalid JSON');
    expect(() => normalizeNotificationCauseF4Response({ status: 'FALSE', message: 'No Activity catalog' }, 'ACTIVITY')).toThrow('No Activity catalog');
  });
  it('retains selected values and hidden row metadata in Create and Change', () => {
    const row = { act_codegrp: '', act_code: '', act_code_text: '', ITEM_SORT_NO: '', ACTTEXT: '', SAP_ONLY: 'keep' };
    const selected = updateNotificationF4Row(updateNotificationF4Row({ ...row, SAP_ONLY: '' }, lookup, 'group', lookup.groups[0].value), lookup, 'code', lookup.groups[0].codes[0].code);
    const { SAP_ONLY: hidden, ...edits } = selected;
    expect(hidden).toBe('');
    const template = { ACTIVITY: [row], OTHER: 'unchanged' };
    const create = { bodyRootKey: 'REQUEST', bodyTemplate: JSON.stringify({ REQUEST: template }) };
    const change = { bodyRootKey: '', bodyTemplate: JSON.stringify({ CHANGE: template }) };
    expect(validateNotificationActivityContract(create, [edits])).toBe('');
    expect(validateNotificationActivityContract(change, [edits])).toBe('');
    expect(buildCreateNotificationPayload(create, { ACTIVITY: [edits] })).toEqual({ REQUEST: { ...template, ACTIVITY: [{ ...edits, SAP_ONLY: 'keep' }] } });
    expect(buildChangeNotificationPayload(change, { CHANGE: { ACTIVITY: [edits] } })).toEqual({ CHANGE: { ...template, ACTIVITY: [{ ...edits, SAP_ONLY: 'keep' }] } });
  });
  it('blocks missing Activity save keys without changing the contract', () => {
    const row = { ACT_CODEGRP: 'entered', ACT_CODE: 'selected', ACT_CODE_TEXT: 'live' };
    expect(validateNotificationActivityContract({ bodyTemplate: '{}', bodyRootKey: '' }, [])).toBe('');
    expect(validateNotificationActivityContract({ bodyTemplate: '{}', bodyRootKey: '' }, [row])).toContain('ACTIVITY row template');
    expect(validateNotificationActivityContract({ bodyTemplate: '{"ACTIVITY":[{"ACT_CODEGRP":""}]}', bodyRootKey: '' }, [row])).toContain('ACT_CODE, ACT_CODE_TEXT');
  });
});
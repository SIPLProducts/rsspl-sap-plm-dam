import { describe, expect, it } from 'vitest';
import fixture from './fixtures-notification-object-part-f4.json';
import { buildNotificationCauseF4Payload, findNotificationCauseF4Config, normalizeNotificationCauseF4Response, notificationF4Targets, updateNotificationF4Row, validateNotificationObjectPartContract } from '@/lib/sapNotificationCauseF4';
import { buildCreateNotificationPayload } from '@/lib/sapNotificationCreate';
import { buildChangeNotificationPayload } from '@/lib/sapNotificationChange';
import type { SapApiConfig } from '@/lib/sapConfig';

const lookup = normalizeNotificationCauseF4Response(fixture, 'OBJECT_PART');
const blank = { otgrp: '', oteil: '', item_code_text: '', FEGRP: 'damage-group', FECOD: 'damage-code', HIDDEN: 'keep' };

describe('Notification Object Part F4', () => {
  it('overlays the configured lookup request without embedding URL or Notification Type', () => {
    expect(buildNotificationCauseF4Payload({ bodyRootKey: 'REQUEST', bodyTemplate: JSON.stringify({ REQUEST: { action: '', qmart: '', HIDDEN: 'keep' } }) }, ' Z9 ', 'OBJECT_PART')).toEqual({ REQUEST: { action: 'FETCH', qmart: 'Z9', HIDDEN: 'keep', FETCH_TYPE: 'F4', FIELD: 'OBJECT_PART' } });
    const configs = [{ name: 'Create Notification', endpointPath: '/x' }, { name: 'Notification OBJECT_PART F4', endpointPath: '/x' }] as SapApiConfig[];
    expect(findNotificationCauseF4Config(configs, 'OBJECT_PART')?.name).toBe('Notification OBJECT_PART F4');
  });

  it('uses live target fields, dependent codes, and text while leaving Damage untouched', () => {
    expect(lookup.targetFields).toEqual({ groupField: 'OTGRP', codeField: 'OTEIL', codeTextField: 'ITEM_CODE_TEXT' });
    const group = lookup.groups[0];
    const code = group.codes[0];
    const selected = updateNotificationF4Row(updateNotificationF4Row(blank, lookup, 'group', group.value), lookup, 'code', code.code);
    expect(selected).toEqual({ ...blank, otgrp: group.value, oteil: code.code, item_code_text: code.text });
    expect(updateNotificationF4Row(selected, lookup, 'group', lookup.groups[1].value)).toEqual({ ...blank, otgrp: lookup.groups[1].value });
    expect(updateNotificationF4Row({ ...selected, otgrp: '' }, lookup, 'code', code.code).item_code_text).toBe('');
    expect(notificationF4Targets('OBJECT_PART')).toEqual(lookup.targetFields);
  });

  it('honors alternate metadata and synchronizes hydrated case aliases', () => {
    const alternate = normalizeNotificationCauseF4Response({ ...fixture, targetFields: { groupField: 'CUSTOM_GROUP', codeField: 'CUSTOM_CODE', codeTextField: 'CUSTOM_TEXT' } }, 'OBJECT_PART');
    const group = lookup.groups[0];
    const code = group.codes[0];
    expect(updateNotificationF4Row({ custom_group: group.value, custom_code: '', custom_text: '' }, alternate, 'code', code.code).custom_text).toBe(code.text);
    const aliases = { ...blank, OTGRP: 'old', OTEIL: 'old', ITEM_CODE_TEXT: 'old' };
    const changed = updateNotificationF4Row(aliases, lookup, 'group', group.value);
    expect(changed).toMatchObject({ otgrp: group.value, OTGRP: group.value, oteil: '', OTEIL: '', item_code_text: '', ITEM_CODE_TEXT: '' });
    expect(() => normalizeNotificationCauseF4Response({ STATUS: 'FALSE', MESSAGE: 'SAP error' }, 'OBJECT_PART')).toThrow('SAP error');
    expect(() => normalizeNotificationCauseF4Response('{bad', 'OBJECT_PART')).toThrow('invalid JSON');
  });

  it('preserves complete configured Create/Change Items and clears old codes', () => {
    const group = lookup.groups[0];
    const code = group.codes[0];
    const selected = updateNotificationF4Row(updateNotificationF4Row(blank, lookup, 'group', group.value), lookup, 'code', code.code);
    const cleared = updateNotificationF4Row(selected, lookup, 'group', lookup.groups[1].value);
    const create = { bodyRootKey: 'REQUEST', bodyTemplate: JSON.stringify({ REQUEST: { ITEMS: [blank], HIDDEN_HEADER: 'keep' } }) };
    const change = { bodyRootKey: '', bodyTemplate: JSON.stringify({ CHANGE: { ITEMS: [blank], HIDDEN_HEADER: 'keep' } }) };
    expect(buildCreateNotificationPayload(create, { ITEMS: [selected, cleared] })).toEqual({ REQUEST: { ITEMS: [selected, cleared], HIDDEN_HEADER: 'keep' } });
    expect(buildChangeNotificationPayload(change, { CHANGE: { ITEMS: [selected, cleared] } })).toEqual({ CHANGE: { ITEMS: [selected, cleared], HIDDEN_HEADER: 'keep' } });
    expect(validateNotificationObjectPartContract(create, [selected])).toBe('');
    expect(validateNotificationObjectPartContract(change, [selected])).toBe('');
  });

  it('blocks unsupported selected values without blocking empty Object Parts', () => {
    const config = { bodyRootKey: '', bodyTemplate: '{}' };
    expect(validateNotificationObjectPartContract(config, [blank])).toBe('');
    expect(validateNotificationObjectPartContract(config, [{ ...blank, otgrp: 'entered' }])).toContain('ITEMS row template');
    expect(validateNotificationObjectPartContract({ ...config, bodyTemplate: '{"ITEMS":[{"OTGRP":"","OTEIL":""}]}' }, [{ ...blank, otgrp: 'entered' }])).toBe('');
    expect(validateNotificationObjectPartContract({ ...config, bodyTemplate: '{"CHANGE":{"ITEMS":[{"QLFDPOS":"","OTGRP":"","FEGRP":"","FECOD":""}]}}' }, [{ ...blank, otgrp: 'entered' }])).toContain('OTEIL');
  });
  it.each(['', 'Free text / 123 & notes', 'Motor'])('preserves manual Item Text %j through selection and the existing Create payload key', text => {
    const template = { OTGRP: '', OTEIL: '', ITEM_CODE_TEXT: '', FETXT: '' };
    const item = { ...template, FETXT: text };
    const grouped = updateNotificationF4Row(item, lookup, 'group', lookup.groups[0].value);
    const selected = updateNotificationF4Row(grouped, lookup, 'code', lookup.groups[0].codes[0].code);
    expect(selected.FETXT).toBe(text);
    expect(selected.ITEM_CODE_TEXT).toBe(lookup.groups[0].codes[0].text);
    const config = { bodyRootKey: '', bodyTemplate: JSON.stringify({ ITEMS: [template] }) };
    expect(buildCreateNotificationPayload(config, { ITEMS: [selected] })).toEqual({ ITEMS: [selected] });
    const changed = updateNotificationF4Row(selected, lookup, 'group', lookup.groups[1].value);
    expect(changed.FETXT).toBe(text);
    expect(changed.ITEM_CODE_TEXT).toBe('');
  });
  it.each(['ITEM_CODE_TEXT', 'CUSTOM_TEXT'])('preserves edited and cleared descriptions through the configured Create key %s', textKey => {
    const targets = { groupField: 'OTGRP', codeField: 'OTEIL', codeTextField: textKey };
    const customLookup = { ...lookup, targetFields: targets };
    const template = { OTGRP: '', OTEIL: '', [textKey]: '', FETXT: 'Independent item text' };
    const group = lookup.groups[0];
    const selected = updateNotificationF4Row({ ...template, OTGRP: group.value }, customLookup, 'code', group.codes[0].code);
    expect(selected[textKey]).toBe(group.codes[0].text);
    const edited = { ...selected, [textKey]: 'User description' };
    const config = { bodyRootKey: '', bodyTemplate: JSON.stringify({ ITEMS: [template] }) };
    expect(buildCreateNotificationPayload(config, { ITEMS: [edited] })).toEqual({ ITEMS: [edited] });
    const cleared = updateNotificationF4Row(edited, customLookup, 'group', lookup.groups[1].value);
    expect(cleared[textKey]).toBe('');
    expect(cleared.FETXT).toBe('Independent item text');
    expect(buildCreateNotificationPayload(config, { ITEMS: [cleared] })).toEqual({ ITEMS: [cleared] });
  });
});
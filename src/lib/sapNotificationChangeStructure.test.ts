import { describe, it, expect } from 'vitest';
import sample from './__fixtures__/notificationChangeSample.json';
import { shapeChangeNotificationPayload, CHANGE_NOTIFICATION_STRUCTURE, blankChangeTemplateShape, buildChangeNotificationPayload, withScreenValues } from './sapNotificationChange';

describe('Change Notification payload structure', () => {
  it('keeps the required sample structure exactly', () => {
    expect(shapeChangeNotificationPayload(sample)).toEqual({ CHANGE: {
      ...sample.CHANGE, qmnam: '', inspk: '', datan: '',
      ITEMS: sample.CHANGE.ITEMS.map(row => ({ ...row, FETXT: '' })),
    } });
  });
  it('drops keys outside the structure and formats values', () => {
    const out = shapeChangeNotificationPayload({ CHANGE: { QMNUM: '615', TPLNR: 'X', STRMN: '2026-10-04', DESSTTIME: '10:30:00', ACTIVITY: [{ ITEM_SORT_NO: '2', ACT_CODE: 'A' }] } }).CHANGE as any;
    expect(Object.keys(out)).toEqual([...CHANGE_NOTIFICATION_STRUCTURE.header, 'ITEMS', 'TASK', 'CAUSE', 'ACTIVITY']);
    expect(out.QMNUM).toBe('000000000615');
    expect(out.STRMN).toBe('20261004');
    expect(out.DESSTTIME).toBe('103000');
    expect(out.ACTIVITY[0]).toMatchObject({ ACT_SORT_NO: '0002', ITEM_SORT_NO: '' });
  });
  it.each(['ITEM_CODE_TEXT', 'item_code_text', 'CUSTOM_TEXT'])('keeps only the explicitly configured description key %s, including clears', key => {
    const configured = { ITEMS: [{ [key]: 'Template sample', OTGRP: '', OTEIL: '' }] };
    const target = key.toUpperCase();
    for (const text of ['Edited description', '']) {
      const out = shapeChangeNotificationPayload({ CHANGE: { ITEMS: [{ QLFDPOS: '2', OTGRP: 'G', OTEIL: 'C', [target]: text, FETXT: 'Independent', UNRELATED: 'omit' }] } }, configured, target).CHANGE as any;
      expect(out.ITEMS).toEqual([{ QLFDPOS: '0002', DAMAGE_ITEM_SORT: '2', OTGRP: 'G', OTEIL: 'C', FEGRP: '', FECOD: '', FETXT: 'Independent', [key]: text }]);
    }
  });
  it('does not extend the default or unsupported Change item contract', () => {
    const built = { CHANGE: { ITEMS: [{ ITEM_CODE_TEXT: 'Response only', CUSTOM_TEXT: 'Other' }] } };
    for (const configured of [{}, { ITEMS: [{ OTGRP: '', OTEIL: '' }] }, { ITEMS: [{ CUSTOM_TEXT: '' }] }]) {
      const out = shapeChangeNotificationPayload(built, configured).CHANGE as any;
      expect(out.ITEMS[0]).not.toHaveProperty('ITEM_CODE_TEXT');
      expect(out.ITEMS[0]).not.toHaveProperty('CUSTOM_TEXT');
    }
  });
  it.each(['ITEM_CODE_TEXT', 'item_code_text', 'CUSTOM_TEXT'])('carries edits and clears through the actual Change overlay for %s without stale aliases', key => {
    const configured = { ITEMS: [{ [key]: 'Old template sample', OTGRP: '', OTEIL: '' }] };
    const config = { bodyTemplate: JSON.stringify(blankChangeTemplateShape({ CHANGE: configured })), bodyRootKey: '' };
    for (const text of ['Edited description', '']) {
      const item = withScreenValues({ [key]: 'Old response', [key.toUpperCase()]: 'Stale alias', OTGRP: 'G', OTEIL: 'C' }, { [key.toUpperCase()]: text });
      const built = buildChangeNotificationPayload(config, { CHANGE: { ITEMS: [item] } });
      const out = shapeChangeNotificationPayload(built, configured, key.toUpperCase()).CHANGE as any;
      expect(out.ITEMS[0][key]).toBe(text);
      expect(out.ITEMS[0].OTGRP).toBe('G');
      expect(out.ITEMS[0].OTEIL).toBe('C');
    }
  });
});

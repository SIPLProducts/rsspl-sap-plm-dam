import { describe, expect, it } from 'vitest';
import { notificationArraySchema } from '@/lib/notificationArraySchema';
import { buildChangeNotificationPayload } from '@/lib/sapNotificationChange';

describe('Notification row schema recovery', () => {
  it('retains populated contract casing and blanks all new row values', () => {
    const payload = { cause: [{ item_sort_no: '20', causetext: 'Existing', META: 'keep' }] };
    const before = JSON.stringify(payload);
    const schema = notificationArraySchema(payload, 'CAUSE', [{ sapParameter: 'CHANGE.CAUSE[].CAUSETEXT', uiFieldName: 'Cause Text' }]);
    expect(schema.columns.map(c => [c.key, c.writable])).toEqual([['item_sort_no', true], ['causetext', true], ['META', true]]);
    expect(schema.columns[1].label).toBe('Cause Text');
    expect(schema.blankRow).toEqual({ item_sort_no: '', causetext: '', META: '' });
    expect(JSON.stringify(payload)).toBe(before);
  });
  it.each([{}, { CAUSE: [] }, { CAUSE: [{}] }])('recovers missing fields without inventing writable bindings: %j', payload => {
    const schema = notificationArraySchema(payload, 'CAUSE', [{ sapParameter: 'CHANGE.CAUSE[].CAUSETEXT', uiFieldName: 'Cause Text' }],
      [{ CAUSETEXT: 'Live', ITEM_SORT_NO: '10' }], { CAUSE: [{ CAUSE_CODE: '' }] });
    expect(schema.columns.map(c => c.key)).toEqual(['CAUSETEXT', 'ITEM_SORT_NO', 'CAUSE_CODE']);
    expect(schema.columns.every(c => !c.writable)).toBe(true);
    expect(schema.blankRow).toEqual({});
  });
  it('finds later template fields for display but keeps first-row write semantics', () => {
    const schema = notificationArraySchema({ TASK: [{}, { TASK_TEXT: '' }] }, 'TASK');
    expect(schema.columns).toEqual([{ key: 'TASK_TEXT', label: 'TASK_TEXT', writable: false }]);
  });
  it('keeps unsupportable row fields out of the unchanged Change contract', () => {
    const config = { bodyTemplate: JSON.stringify({ CHANGE: { QMNUM: '', QMTXT: '' } }) };
    expect(buildChangeNotificationPayload(config, { CHANGE: { QMNUM: '456', CAUSE: [{ CAUSETEXT: 'must not be lost' }] } }))
      .toEqual({ CHANGE: { QMNUM: '456', QMTXT: '' } });
  });
});
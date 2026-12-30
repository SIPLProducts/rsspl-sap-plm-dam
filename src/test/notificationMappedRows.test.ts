import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { prepareNotificationTasks } from '@/lib/notificationSortNumbers';
import { buildCreateNotificationPayload, shapeCreateNotificationPayload, callCreateNotification } from '@/lib/sapNotificationCreate';
import { buildChangeNotificationPayload, shapeChangeNotificationPayload, callChangeNotification, blankChangeTemplateShape } from '@/lib/sapNotificationChange';
import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';
import { buildNotificationTaskReleasePayload } from '@/lib/sapNotificationTaskRelease';
import { buildNotificationTaskCompletePayload } from '@/lib/sapNotificationTaskComplete';

vi.mock('@/lib/sapConfig', async original => ({ ...await original<typeof import('@/lib/sapConfig')>(), callSapViaProxy: vi.fn() }));
const legacy = { ACTION: 'CREATE', QMART: '', QMTXT: '', ITEMS: [{ QLFDPOS: '', OTGRP: '', OTEIL: '' }], TASK: [{ TASK_CODEGRP: '', TASK_CODE: '' }] };
const configFor = (mode: string, template = legacy) => ({ id: 'mapped', name: `${mode} Notification`, status: 'Active', method: mode === 'Create' ? 'POST' : 'PUT',
  bodyRootKey: '', bodyTemplate: JSON.stringify(mode === 'Create' ? template : { CHANGE: template }), endpointPath: '/dam/notification/notification' }) as SapApiConfig;
const project = (mode: string, rows: Record<string, unknown>, template = legacy) => {
  const config = configFor(mode, template);
  if (mode === 'Create') return shapeCreateNotificationPayload({ ...rows, ...buildCreateNotificationPayload(config, rows) }, template);
  const shapeConfig = { ...config, bodyTemplate: JSON.stringify(blankChangeTemplateShape({ CHANGE: template })) };
  return shapeChangeNotificationPayload(buildChangeNotificationPayload(shapeConfig, { CHANGE: rows }), template).CHANGE as Record<string, unknown>;
};
beforeEach(() => {
  vi.clearAllMocks(); localStorage.setItem('sap_session', JSON.stringify({ user: 'MAPPED_TEST' }));
  vi.mocked(callSapViaProxy).mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify({ STATUS: 'TRUE', MESSAGE: 'Notification 456 saved', NOTIFICATION_NUMBER: '456' }) });
});
afterEach(() => localStorage.removeItem('sap_session'));

describe('Notification new task defaults', () => {
  it('assigns four item numbers and Task Sort Number 1 without mutating form rows', () => {
    const rows = Array.from({ length: 4 }, (_, i) => ({ ITEM_SORT_NO: '', TASK_SORT_NO: '', TASK_CODE: String(i + 1) }));
    expect(prepareNotificationTasks(rows).map(row => [row.ITEM_SORT_NO, row.TASK_SORT_NO])).toEqual([['1', '1'], ['2', '1'], ['3', '1'], ['4', '1']]);
    expect(rows.every(row => row.ITEM_SORT_NO === '' && row.TASK_SORT_NO === '')).toBe(true);
  });
  it('preserves saved pairs, including zero or missing item values, and allocates above existing item numbers', () => {
    const saved = [{ ITEM_SORT_NO: '0004', TASK_SORT_NO: '0007' }, { ITEM_SORT_NO: '0000', TASK_SORT_NO: '0001' }, { ITEM_SORT_NO: '', TASK_SORT_NO: '0003' }];
    const rows = prepareNotificationTasks([...saved, { ITEM_SORT_NO: '', TASK_SORT_NO: '', TASK_CODE: 'A' }]);
    expect(rows.slice(0, 3)).toEqual(saved); expect(rows[3]).toMatchObject({ ITEM_SORT_NO: '5', TASK_SORT_NO: '1' });
  });
  it('handles mixed case, omitted keys, explicit new item numbers and blank rows', () => {
    expect(prepareNotificationTasks([{ item_sort_no: '', task_sort_no: '', task_code: 'A' }])).toEqual([{ item_sort_no: '1', task_sort_no: '1', task_code: 'A' }]);
    expect(prepareNotificationTasks([{ TASK_CODE: 'A' }])).toEqual([{ TASK_CODE: 'A', ITEM_SORT_NO: '1', TASK_SORT_NO: '1' }]);
    expect(prepareNotificationTasks([{ ITEM_SORT_NO: '9', TASK_SORT_NO: '', TASK_CODE: 'A' }])[0]).toMatchObject({ ITEM_SORT_NO: '9', TASK_SORT_NO: '1' });
    expect(prepareNotificationTasks([{ ITEM_SORT_NO: '', TASK_SORT_NO: '', TASK_CODE: '' }])).toEqual([{ ITEM_SORT_NO: '', TASK_SORT_NO: '', TASK_CODE: '' }]);
  });
  it('keeps surviving saved identities after removal and preserves action payload pairs', () => {
    const saved = [{ ITEM_SORT_NO: '0004', TASK_SORT_NO: '0007' }, { ITEM_SORT_NO: '0008', TASK_SORT_NO: '0001' }];
    const rows = prepareNotificationTasks([saved[1], { ITEM_SORT_NO: '', TASK_SORT_NO: '', TASK_CODE: 'A' }]);
    expect(rows.map(row => [row.ITEM_SORT_NO, row.TASK_SORT_NO])).toEqual([['0008', '0001'], ['9', '1']]);
    expect(buildNotificationTaskReleasePayload('456', rows[0].TASK_SORT_NO, rows[0].ITEM_SORT_NO, 'MAPPED_TEST').TASKS).toEqual([{ ITEM_SORT_NO: '0008', TASK_SORT_NO: '0001' }]);
    expect(buildNotificationTaskCompletePayload('456', rows[0].TASK_SORT_NO, rows[0].ITEM_SORT_NO, 'MAPPED_TEST').TASKS).toEqual([{ ITEM_SORT_NO: '0008', TASK_SORT_NO: '0001' }]);
  });
});

describe.each(['Create', 'Change'])('%s final Notification row mappings', mode => {
  it('sends all four distinct texts and the correct task pair through older templates and final transport', async () => {
    const values = { ACTION: 'CREATE', QMART: 'R1', QMTXT: 'Test', QMNUM: '456', ITEMS: Array.from({ length: 4 }, (_, i) => ({ QLFDPOS: String(i + 1), FETXT: `Item ${i + 1}`, OTGRP: 'G' })),
      TASK: prepareNotificationTasks(Array.from({ length: 4 }, (_, i) => ({ ITEM_SORT_NO: '', TASK_SORT_NO: '', TASK_CODE: String(i + 1) }))) };
    const shaped = project(mode, values);
    if (mode === 'Create') await callCreateNotification(configFor(mode), shaped, { prebuilt: true });
    else await callChangeNotification(configFor(mode), { CHANGE: shaped });
    const args = vi.mocked(callSapViaProxy).mock.calls.filter(([config]) => config.method === (mode === 'Create' ? 'POST' : 'PUT'));
    expect(args).toHaveLength(1);
    const sent = args[0][1] as Record<string, unknown>;
    const body = (mode === 'Change' ? sent.CHANGE : sent) as { ITEMS: Record<string, unknown>[]; TASK: Record<string, unknown>[] };
    expect(body.ITEMS.map(row => row.FETXT)).toEqual(['Item 1', 'Item 2', 'Item 3', 'Item 4']);
    expect(body.TASK.map(row => [row.ITEM_SORT_NO, row.TASK_SORT_NO])).toEqual([['0001', '0001'], ['0002', '0001'], ['0003', '0001'], ['0004', '0001']]);
  });
  it.each(['Entered text', ''])('keeps the current Item Text %j and removes stale case variants', text => {
    const template = { ...legacy, ITEMS: [{ ...legacy.ITEMS[0], fetxt: 'Template sample' }] };
    const values = { ITEMS: [{ QLFDPOS: '1', fetxt: 'Stale response', FETXT: text, OTGRP: 'G', ITEM_CODE_TEXT: 'Object description' }] };
    const out = project(mode, values, template) as { ITEMS: Record<string, unknown>[] };
    expect(out.ITEMS[0].FETXT).toBe(text);
    expect(out.ITEMS[0].OTGRP).toBe('G');
    expect(JSON.stringify(out)).not.toContain('Template sample'); expect(JSON.stringify(out)).not.toContain('Stale response');
  });
  it('accepts lowercase screen keys without taking text from another row', () => {
    const out = project(mode, { ITEMS: [{ qlfdpos: '1', fetxt: 'First' }, { qlfdpos: '2', fetxt: '' }] }) as { ITEMS: Record<string, unknown>[] };
    expect(out.ITEMS.map(row => row.FETXT)).toEqual(['First', '']);
  });
});
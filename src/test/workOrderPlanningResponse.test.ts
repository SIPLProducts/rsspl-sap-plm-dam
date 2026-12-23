import { describe, expect, it } from 'vitest';
import { pickByAliases, workOrderSapSections } from '@/components/work-orders/workOrderPresentation';

const planning = {
  MNTPLAN: '200000000043', MAINTITEM: '50', CALL_NO: 13,
  PRODUCTION_FINISH_DATE: '2027-01-01', LAST_ORD: '240000000035',
  TASK_LIST_TYPE: 'A', TASK_LISTGRP: '93', GROUP_COUNTER: '01',
};
const slots = workOrderSapSections.filter(section => section.tab === 'planning').flatMap(section => section.slots);
const read = (label: string, response: Record<string, unknown>) => pickByAliases(response, slots.find(slot => slot.label === label)!.aliases);

describe('Work Order Planning response bindings', () => {
  it.each([
    ['MaintenancePlan', '200000000043'], ['MaintItem', '50'], ['Call Number', 13],
    ['Completion Date', '2027-01-01'], ['Order Reference', '240000000035'],
    ['Task List Type', 'A'], ['Task List Group', '93'], ['Group Counter', '01'],
  ])('reads %s from the supplied nested response', (label, expected) => {
    expect(read(String(label), { PLANNING: planning })).toBe(expected);
  });
  it.each([['MaintenancePlan', 'WARPL'], ['MaintItem', 'WAPOS'], ['Call Number', 'ABNUM'], ['Completion Date', 'COMPL_DATE']])('retains legacy %s bindings', (label, key) => {
    expect(read(label, { PLANNING: { [key]: 'legacy' } })).toBe('legacy');
  });
  it('preserves zero, case-insensitive keys and missing Previous Call', () => {
    expect(read('Call Number', { planning: { call_no: 0 } })).toBe(0);
    expect(read('Previous Call', { PLANNING: planning })).toBeUndefined();
    expect(read('MaintenancePlan', {})).toBeUndefined();
  });
});
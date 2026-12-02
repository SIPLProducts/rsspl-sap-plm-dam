import { describe, it, expect } from 'vitest';
import { WORK_ORDER_CONTROL_KEYS, controlKeyOptions } from './workOrderControlKeys';
describe('Work Order Control Key options', () => {
  it('offers exactly PM01 and PM03', () => expect([...WORK_ORDER_CONTROL_KEYS]).toEqual(['PM01', 'PM03']));
  it('keeps an unknown SAP value visible', () => expect(controlKeyOptions('PM02')).toEqual(['PM01', 'PM03', 'PM02']));
});

import { describe, expect, it } from 'vitest';
import { workOrderDraftType } from '@/components/work-orders/WorkOrderDraftInput';

describe('Work Order unit draft inputs', () => {
  it('treats the Duration unit column as free text', () => {
    expect(workOrderDraftType('Duration unit 1')).toBe('text');
  });
  it('treats the Work unit column as free text', () => {
    expect(workOrderDraftType('Work unit 1')).toBe('text');
  });
  it('keeps duration and cost columns numeric', () => {
    expect(workOrderDraftType('Normal duration 1')).toBe('number');
    expect(workOrderDraftType('Dur. 1')).toBe('number');
    expect(workOrderDraftType('Estimated cost')).toBe('number');
  });
});

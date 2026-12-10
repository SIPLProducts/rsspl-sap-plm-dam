import { describe, it, expect } from 'vitest';
import { readOnlyOperationCell } from '@/pages/CreateWorkOrder';
import { OPERATION_COLUMNS as OPS_LAYOUT } from '@/components/work-orders/workOrderOperationColumns';
const aliases = OPS_LAYOUT.find(c => c.label === 'Actual Work')!.aliases as string[];
describe('Actual Work', () => {
  it('shows WORK_ACTUAL', () => expect(readOnlyOperationCell({ WORK_ACTUAL: '2.5' }, aliases)).toBe('2.5'));
  it('falls back to ISMNW', () => expect(readOnlyOperationCell({ ISMNW: '9' }, aliases)).toBe('9'));
});

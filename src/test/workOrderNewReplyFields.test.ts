import { describe, it, expect } from 'vitest';
import { COMPONENT_COLUMNS } from '@/components/work-orders/workOrderComponentColumns';
import { pickByAliases } from '@/components/work-orders/workOrderPresentation';

describe('new Work Order reply fields', () => {
  it('Components show MOVE_TYPE read-only', () => {
    const col = COMPONENT_COLUMNS.find(c => c.label === 'Movement Type')!;
    expect(col.readOnly).toBe(true);
    expect(pickByAliases({ MOVE_TYPE: '261' }, col.aliases)).toBe('261');
  });
});

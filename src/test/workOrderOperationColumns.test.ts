import { describe, it, expect } from 'vitest';
import { arrangeOperationColumns } from '@/components/work-orders/workOrderOperationColumns';

const f = (key: string) => ({ key, label: `OPERATIONS[].${key}`, path: `OPERATIONS[].${key}`, section: 'operations' as const, dataType: 'string', required: false });

describe('arrangeOperationColumns', () => {
  it('orders mapped fields in SAP layout, leaves unmapped SAP columns without a field, appends extras', () => {
    const cols = arrangeOperationColumns([f('WORKHOURS'), f('ACTIVITY'), f('LTXA1'), f('EXTRA')]);
    expect(cols[0]).toMatchObject({ label: 'Operation No. (VORNR) *', field: { key: 'ACTIVITY' } });
    expect(cols.find(c => c.label === 'Operation Description (LTXA1) *')?.field?.key).toBe('LTXA1');
    expect(cols.find(c => c.label === 'Actual Work (ARBEI)')?.field?.key).toBe('WORKHOURS');
    expect(cols.find(c => c.label === 'Plant (WERKS) *')?.field).toBeUndefined();
    expect(cols).toHaveLength(11);
    expect(cols.map(c => c.label)).not.toContain('EXTRA');
  });
});

describe('hidden operation columns', () => {
  it('drops StTextK and hides VSTTXT, RUECK, OFMNW', () => {
    const labels = arrangeOperationColumns([f('ACTIVITY'), f('VSTTXT'), f('RUECK'), f('OFMNW'), f('KTSCH')]).map(c => c.label);
    expect(labels).not.toContain('StTextK');
    ['VSTTXT', 'RUECK', 'OFMNW', 'KTSCH'].forEach(k => expect(labels).not.toContain(k));
  });
});

import { describe, it, expect } from 'vitest';
import { arrangeOperationColumns } from '@/components/work-orders/workOrderOperationColumns';

const f = (key: string) => ({ key, label: `OPERATIONS[].${key}`, path: `OPERATIONS[].${key}`, section: 'operations' as const, dataType: 'string', required: false });

describe('arrangeOperationColumns', () => {
  it('orders mapped fields in SAP layout, leaves unmapped SAP columns without a field, appends extras', () => {
    const cols = arrangeOperationColumns([f('WORKHOURS'), f('ACTIVITY'), f('LTXA1'), f('EXTRA')]);
    expect(cols[0]).toMatchObject({ label: 'OpAc', field: { key: 'ACTIVITY' } });
    expect(cols.find(c => c.label === 'Operation short text')?.field?.key).toBe('LTXA1');
    expect(cols.find(c => c.label === 'Work')?.field?.key).toBe('WORKHOURS');
    expect(cols.find(c => c.label === 'SOp')?.field).toBeUndefined();
    expect(cols[cols.length - 1]).toMatchObject({ label: 'EXTRA' });
  });
});

describe('hidden operation columns', () => {
  it('drops StTextK and hides VSTTXT, RUECK, OFMNW', () => {
    const labels = arrangeOperationColumns([f('ACTIVITY'), f('VSTTXT'), f('RUECK'), f('OFMNW'), f('KTSCH')]).map(c => c.label);
    expect(labels).not.toContain('StTextK');
    ['VSTTXT', 'RUECK', 'OFMNW', 'KTSCH'].forEach(k => expect(labels).not.toContain(k));
  });
});

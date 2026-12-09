import { describe, it, expect } from 'vitest';
import { arrangeOperationColumns } from '@/components/work-orders/workOrderOperationColumns';

const f = (key: string) => ({ key, label: `OPERATIONS[].${key}`, path: `OPERATIONS[].${key}`, section: 'operations' as const, dataType: 'string', required: false });

describe('arrangeOperationColumns', () => {
  it('orders mapped fields in SAP layout, leaves unmapped SAP columns without a field, appends extras', () => {
    const cols = arrangeOperationColumns([f('WORKHOURS'), f('ACTIVITY'), f('LTXA1'), f('EXTRA')]);
    expect(cols[0]).toMatchObject({ label: 'Operation No. *', field: { key: 'ACTIVITY' } });
    expect(cols.find(c => c.label === 'Operation Description *')?.field?.key).toBe('LTXA1');
    expect(cols.find(c => c.label === 'Work')?.field?.key).toBe('WORKHOURS');
    expect(cols.find(c => c.label === 'Plant *')?.field).toBeUndefined();
    expect(cols).toHaveLength(15);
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

import { OPERATION_COLUMNS as OPS_LAYOUT } from '@/components/work-orders/workOrderOperationColumns';
import { describe as d2, it as i2, expect as e2 } from 'vitest';
d2('Operations tab layout', () => {
  i2('shows exactly the 13 requested columns in order', () => {
    e2(OPS_LAYOUT.filter(c => !c.pm03Only).map(c => c.label)).toEqual(['Operation No. *', 'Work Center *', 'Plant *', 'Control Key *', 'Operation Description *', 'Actual Work', 'Work', 'Work Unit', 'No. of Capacities', 'Duration', 'Duration Unit', 'Calculation Key', 'Confirmation Number']);
  });
});

d2('PM03-only operation columns', () => {
  i2('adds Purchase Requisition and Requisition Item only as PM03 columns', () => {
    e2(OPS_LAYOUT.filter(c => c.pm03Only).map(c => c.aliases[0])).toEqual(['BANFN', 'BNFPO']);
  });
});

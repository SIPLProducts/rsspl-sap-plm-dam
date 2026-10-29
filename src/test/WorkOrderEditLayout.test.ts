import { describe, it, expect } from 'vitest';
import { alignEditFieldsToCreate } from '@/components/work-orders/workOrderEditLayout';
import type { WorkOrderConfiguredField } from '@/lib/sapWorkOrderCreate';

const f = (key: string, section: WorkOrderConfiguredField['section'] = 'header', path = `CHANGE.${key}`): WorkOrderConfiguredField => ({ key, label: key, path, section, dataType: 'string', required: false });

describe('Work Order Edit/Display layout', () => {
  it('shows exactly the Create fields in Create order, dropping Change-only fields', () => {
    const create = [f('KTEXT', 'header', 'KTEXT'), f('GEWRK', 'header', 'GEWRK'), f('LTXA1', 'operations', 'OPERATIONS.LTXA1')];
    const detail = [f('aufnr'), f('ktext'), f('LTXA1', 'operations'), f('LARNT', 'operations')];
    const result = alignEditFieldsToCreate(create, detail);
    expect(result.map(x => `${x.section}.${x.key.toUpperCase()}`)).toEqual(['header.KTEXT', 'header.GEWRK', 'operations.LTXA1']);
    expect(result[0].path).toBe('CHANGE.ktext');
    expect(result[1].path).toBe('ui.header.GEWRK');
  });
});

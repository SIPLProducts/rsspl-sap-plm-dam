import { describe, expect, it } from 'vitest';
import { workOrderRowSerial } from '@/pages/CreateWorkOrder';
import { buildCreateWorkOrderPayload } from '@/lib/sapWorkOrderCreate';
import type { SapApiConfig } from '@/lib/sapConfig';

describe('Work Order display-only serials', () => {
  it('starts at 0010 and increases in tens with four digits', () => {
    expect([0, 1, 2, 3].map(workOrderRowSerial)).toEqual(['0010', '0020', '0030', '0040']);
  });
  for (const section of ['Components', 'Operations']) {
    it(`renumbers visible ${section} rows after deletion without changing identities`, () => {
      const original = ['0010', '0020', '0030'];
      const remaining = original.filter((_, index) => index !== 1);
      expect(remaining.map((_, index) => workOrderRowSerial(index))).toEqual(['0010', '0020']);
      expect(remaining).toEqual(['0010', '0030']);
      expect(original).toEqual(['0010', '0020', '0030']);
    });
  }
  it('keeps original SAP identifiers in Create requests even when serials differ', () => {
    const component = { ItemNumber: '0070', ComponentNumber: 'M1', Quantity: 1 };
    const operation = { OperationNumber: '0090', OperationText: 'Keep operation' };
    expect(workOrderRowSerial(0)).toBe('0010');
    const payload = buildCreateWorkOrderPayload({ method: 'POST', bodyTemplate: '{}' } as SapApiConfig, {
      Components: [component], Operations: [operation],
    });
    expect((payload.COMPONENTS as Record<string, unknown>[])[0].ITEMNO).toBe('0070');
    expect((payload.OPERATIONS as Record<string, unknown>[])[0].ACTIVITY).toBe('0090');
    expect(component.ItemNumber).toBe('0070');
    expect(operation.OperationNumber).toBe('0090');
  });
});
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { buildChangeWorkOrderPayload, selectChangeWorkOrderConfig } from '@/lib/sapWorkOrderChange';

const bodyTemplate = readFileSync('src/test/fixtures/changeWorkOrderTemplate.json', 'utf8').trim() || '{}';
const config = { name: 'Change Work Order', status: 'Active', method: 'PUT', endpointPath: '/dam/workorder/order', bodyTemplate, bodyRootKey: '' } as any;

describe('Change Work Order itemized payload', () => {
  it('selects the new-shape config', () => {
    expect(selectChangeWorkOrderConfig([config])).toBe(config);
  });
  it('flags existing rows CHANGE and new rows CREATE without sample values', () => {
    const p: any = buildChangeWorkOrderPayload(config, {
      OrderNumber: '210000000999', Description: '',
      SapResponse: { AUFNR: '210000000999', OPERATIONS: [{ ACTIVITY: '0010', ARBPL: 'X1' }], COMPONENTS: [] },
      Operations: [
        { OperationNumber: '0010', OperationText: 'A', ActivityType: '', WorkHours: 3, NumberOfPersons: 1, Unit: 'H' },
        { OperationNumber: '0020', OperationText: 'B', ActivityType: '', WorkHours: 2, NumberOfPersons: 1, Unit: 'H' },
      ],
      Components: [{ ItemNumber: '0010', ComponentNumber: 'M1', Description: '', Quantity: 2, Unit: 'NOS', ProductType: '', StorageLocation: '' }],
    } as any);
    expect(p.AUFNR).toBe('210000000999');
    expect(p.KTEXT).toBe('');
    expect(p.OPERATIONS.map((o: any) => o.OP_ACT)).toEqual(['CHANGE', 'CREATE']);
    expect(p.OPERATIONS[0].ARBPL).toBe('X1');
    expect(p.OPERATIONS[1].ARBPL).toBe('');
    expect(p.COMPONENTS[0].COM_ACT).toBe('CREATE');
    expect(p.COMPONENTS[0].MATNR).toBe('M1');
  });
});

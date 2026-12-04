import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { buildCreateWorkOrderPayload } from '@/lib/sapWorkOrderCreate';

const config = { bodyTemplate: readFileSync('src/test/fixtures/changeWorkOrderServicesTemplate.json', 'utf8'), bodyRootKey: '' } as any;
const op = { OperationNumber: '0010', OperationText: 'A', ActivityType: '', WorkHours: 8, NumberOfPersons: 1, Unit: 'H' };
const blank = { ItemNumber: '0010', ComponentNumber: '', Description: '', Quantity: 0, Unit: '', ProductType: '', StorageLocation: '' };
const build = (Components: unknown[]) => buildCreateWorkOrderPayload(config, { Operations: [op], Components } as any) as any;

describe('Create Work Order components', () => {
  it('omits COMPONENTS when the tab has no rows', () => { expect('COMPONENTS' in build([])).toBe(false); });
  it('omits COMPONENTS when every row is blank', () => { expect('COMPONENTS' in build([blank, blank])).toBe(false); });
  it('still sends a filled component', () => {
    const p = build([{ ...blank, ComponentNumber: '500000450', Quantity: 1 }]);
    expect(p.COMPONENTS).toHaveLength(1);
    expect(p.COMPONENTS[0]).toMatchObject({ MATNR: '500000450', MENGE: 1, COM_ACT: 'CREATE' });
  });
});

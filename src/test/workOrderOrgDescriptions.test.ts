import { describe, it, expect } from 'vitest';
import { workOrderSapSections, pickByAliases } from '@/components/work-orders/workOrderPresentation';
const org = workOrderSapSections.find(s => s.key === 'sap-organization')!;
const reply = { ORG_DATA: { BUKRS: '3116', BUKRS_DESC: 'Company A', KOKRS: '1000', KOKRS_DESC: 'CO Area', RESPCCTR: '3750302013', RESPCCTR_DESC: 'Cost Ctr', PRCTR: '3116074001', PRCTR_DESC: 'Profit Ctr', OBJECTCLASS: 'OC', OBJCLS_DESC: 'Overhead', PROCESS_GROUP: 0, MAIN_PLANT: '3750', MAIN_PLT_DESC: 'Main plant' } };
const text = (label: string) => String(pickByAliases(reply, org.slots.find(s => s.label === label)!.textAliases!));
describe('Organization descriptions', () => {
  it.each([['Company Code', 'Company A'], ['Controlling Area', 'CO Area'], ['Responsible CCtr', 'Cost Ctr'], ['Profit Center', 'Profit Ctr'], ['Object Class', 'Overhead'], ['Main Plant', 'Main plant']])('%s', (l, v) => expect(text(l)).toBe(v));
});

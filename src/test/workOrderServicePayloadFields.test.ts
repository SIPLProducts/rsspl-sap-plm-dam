import { describe, expect, it } from 'vitest';
import { buildCreateWorkOrderPayload } from '@/lib/sapWorkOrderCreate';
import { buildChangeWorkOrderPayload } from '@/lib/sapWorkOrderChange';
import { withServiceLineNumbers } from '@/lib/workOrderServiceFields';
import { parseServices } from '@/components/work-orders/OperationExternalDialog';

const template = { AUFNR: '', KTEXT: '', OPERATIONS: [{ ACTIVITY: '', OP_ACT: '', LTXA1: '' }], COMPONENTS: [], SERVICES: [{ SER_ACT: '', ACTIVITY: '', SERVICE_NO: '', QUANTITY: '', GROSS_PRICE: '', CURRENCY: '', NET_VALUE: '', GL_ACCOUNT: '' }] };
const config = { bodyTemplate: JSON.stringify(template), bodyRootKey: '' };
const operations = [{ OperationNumber: '0010' }, { OperationNumber: '0020' }];
const line = { LINE: '30', SRVPOS: '5102626', MENGE: '10', BRTWR: '100', WAERS: 'INR', NETWR: '1000', SAKTO: '420000005', TAXTARIFFCODE: '996601' };
const live = { ACTIVITY: '0020', SRV_LINE: '30', SERVICE_NO: '5102626', QUANTITY: '10', GROSS_PRICE: '100', CURRENCY: 'INR', NET_VALUE: '1000', GL_ACCOUNT: '420000005', TAX_TARIF: '996601' };
function change(rows: Record<string, unknown>[] | undefined, lives = [live], ops = operations) {
  return buildChangeWorkOrderPayload(config, { OrderNumber: '42', Description: 'Edited', Operations: ops, Components: [], SapResponse: { AUFNR: '42', SERVICES: lives }, OperationExternals: [{}, rows === undefined ? {} : { SERVICES: JSON.stringify(rows) }] } as any) as any;
}
describe('Work Order Services authorized write fields', () => {
  it('Create maps both fields on operation 0020 even with an older template and preserves all other service fields', () => {
    const p = buildCreateWorkOrderPayload(config, { Operations: operations, Components: [], OperationExternals: [{}, { SERVICES: JSON.stringify([line]) }] } as any) as any;
    expect(p.SERVICES).toEqual([{ SER_ACT: 'CREATE', ACTIVITY: '0020', SERVICE_NO: '5102626', QUANTITY: '10', GROSS_PRICE: '100', CURRENCY: 'INR', NET_VALUE: '1000', GL_ACCOUNT: '420000005', SRV_LINE: '30', TAX_TARIF: '996601' }]);
  });
  it('Change retains every other field and leaves an unchanged line unflagged', () => {
    expect(change([line]).SERVICES).toEqual([{ ...live, SER_ACT: '' }]);
  });
  it('Change flags a tax-only edit', () => {
    expect(change([{ ...line, TAXTARIFFCODE: '996602' }]).SERVICES).toEqual([{ ...live, TAX_TARIF: '996602', SER_ACT: 'CHANGE' }]);
  });
  it('Change sends an explicit tax clear rather than restoring the live value', () => {
    expect(change([{ ...line, TAXTARIFFCODE: '' }]).SERVICES[0]).toMatchObject({ TAX_TARIF: '', SER_ACT: 'CHANGE', SRV_LINE: '30' });
  });
  it('Change retains live tax when the draft lacks that field', () => {
    const { TAXTARIFFCODE, ...draft } = line;
    expect(change([draft]).SERVICES[0]).toMatchObject({ TAX_TARIF: '996601', SER_ACT: '' });
  });
  it('distinguishes identical service numbers by their saved lines', () => {
    const other = { ...live, SRV_LINE: '10', TAX_TARIF: 'old' };
    expect(change([line, { ...line, LINE: '10', TAXTARIFFCODE: 'old' }], [other, live]).SERVICES.map((r: any) => [r.SRV_LINE, r.TAX_TARIF, r.SER_ACT])).toEqual([['30', '996601', ''], ['10', 'old', '']]);
  });
  it('allocates missing new row numbers without colliding or changing saved lines', () => {
    expect(withServiceLineNumbers([{ LINE: '20' }, {}, { SRV_LINE: '10' }, {}]).map(r => r.LINE)).toEqual(['20', '30', '10', '40']);
    expect(change([{ ...line, LINE: '' }], []).SERVICES[0]).toMatchObject({ SRV_LINE: '10', SER_ACT: 'CREATE', TAX_TARIF: '996601' });
  });
  it('supports SAP field aliases and preserves the number loaded in the dialog', () => {
    expect(parseServices(undefined, {}, [live])[0]).toMatchObject({ LINE: '30', TAXTARIFFCODE: '996601' });
    const p = buildCreateWorkOrderPayload(config, { Operations: operations, OperationExternals: [{}, { SERVICES: JSON.stringify([{ ...line, LINE: undefined, TAXTARIFFCODE: undefined, SRV_LINE: '40', TAX_TARIF: '996600' }]) }] } as any) as any;
    expect(p.SERVICES[0]).toMatchObject({ SRV_LINE: '40', TAX_TARIF: '996600' });
  });
  it('retains untouched services when saving an unrelated header change', () => {
    const p = change(undefined);
    expect(p.SERVICES).toEqual([{ ...live, SER_ACT: '' }]);
    expect(p.KTEXT).toBe('Edited');
  });
  it('deletes only an explicitly removed service, retaining its saved identity', () => {
    expect(change([]).SERVICES).toEqual([{ ...live, SER_ACT: 'DELETE' }]);
    expect(change([{}]).SERVICES).toEqual([{ ...live, SER_ACT: 'DELETE' }]);
  });
  it('deletes services when their operation is removed', () => {
    expect(change(undefined, [live], [operations[0]]).SERVICES).toEqual([{ ...live, SER_ACT: 'DELETE' }]);
  });
  it('never adds a service section to an unsupported Change template', () => {
    const { SERVICES, ...without } = template;
    expect(buildChangeWorkOrderPayload({ ...config, bodyTemplate: JSON.stringify(without) }, { Operations: operations } as any)).not.toHaveProperty('SERVICES');
  });
});

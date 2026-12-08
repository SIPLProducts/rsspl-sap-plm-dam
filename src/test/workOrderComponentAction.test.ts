import { describe, it, expect } from 'vitest';
import { buildChangeWorkOrderPayload } from '@/lib/sapWorkOrderChange';

const tpl = { AUFNR: '', OPERATIONS: [{ OP_ACT: '', ACTIVITY: '', LTXA1: '' }], COMPONENTS: [{ COM_ACT: '', ITEMNO: '', ACTIVITY: '', MATNR: '', MENGE: 0 }], SERVICES: [] };
const live = { AUFNR: '210000000346', OPERATIONS: [{ ACTIVITY: '0010', LTXA1: 'Op' }], COMPONENTS: [{ ITEMNO: '0010', ACTIVITY: '0010', MATNR: '500000450', MENGE: 1 }, { ITEMNO: '0030', ACTIVITY: '0010', MATNR: '9', MENGE: 1 }] };

describe('Change Work Order component actions', () => {
  it('new line CREATE, unchanged blank, removed DELETE', () => {
    const working = { ...live, COMPONENTS: [live.COMPONENTS[0], { ITEMNO: '0020', ACTIVITY: '0010', MATNR: '500000450', MENGE: 2 }] };
    const payload = buildChangeWorkOrderPayload({ method: 'PUT', bodyTemplate: JSON.stringify(tpl) } as never, {
      OrderNumber: '210000000346', ConfiguredPayload: working, SapResponse: live, Edits: {},
      Operations: [{ OperationNumber: '0010', OperationText: 'Op' }],
      Components: [{ ItemNumber: '0010', ComponentNumber: '500000450', Quantity: 1 }, { ItemNumber: '0020', ComponentNumber: '500000450', Quantity: 2 }],
    } as never) as Record<string, unknown>;
    const comps = payload.COMPONENTS as Record<string, unknown>[];
    const act = (n: string) => comps.find(c => String(c.ITEMNO).replace(/^0+/, '') === n)?.COM_ACT;
    expect(act('10')).toBe('');
    expect(act('20')).toBe('CREATE');
    expect(act('30')).toBe('DELETE');
  });
});

import { describe, it, expect } from 'vitest';
import { normalizeFunctionalLocationF4Options } from '@/lib/sapFunctionalLocationF4';

describe('F4 help reply (code/text shape) - EQUNR', () => {
  it('reads padded equipment codes from the shared f4help reply', () => {
    const body = JSON.stringify([{ tplkz: [{ code: 'A', text: 'Structure A' }], equnr: [{ code: '100000000         ', text: 'RDF CRANE1' }, { code: '100000004         ', text: 'test' }] }]);
    expect(normalizeFunctionalLocationF4Options(body, 'equnr')).toEqual([{ value: '100000000', text: 'RDF CRANE1' }, { value: '100000004', text: 'test' }]);
  });
});

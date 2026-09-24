import { describe, expect, it } from 'vitest';
import { normalizeFunctionalLocationF4Options } from '@/lib/sapFunctionalLocationF4';

describe('Functional Location F4 response', () => {
  const suppliedResponse = JSON.stringify([
    {
      tplkz: [{ value: 'A', text: 'Structure A', editm: 'XXXX-XXX-AA-NN' }],
      eqart: [
        { value: 'AC', text: 'AC Unit' },
        { value: 'AHU', text: 'Air Handling Unit' },
      ],
    },
  ]);

  it('extracts EQART values and descriptions in SAP order', () => {
    expect(normalizeFunctionalLocationF4Options(suppliedResponse)).toEqual([
      { value: 'AC', text: 'AC Unit' },
      { value: 'AHU', text: 'Air Handling Unit' },
    ]);
  });

  it('accepts case-insensitive field and option keys', () => {
    const body = JSON.stringify([{ EQART: [{ VALUE: 'PUMP', TEXT: 'Pump' }] }]);
    expect(normalizeFunctionalLocationF4Options(body)).toEqual([{ value: 'PUMP', text: 'Pump' }]);
  });

  it('accepts standard wrapped response formats', () => {
    const body = JSON.stringify({ d: { results: [{ eqart: [{ value: 'FAN', text: 'Fan' }] }] } });
    expect(normalizeFunctionalLocationF4Options(body)).toEqual([{ value: 'FAN', text: 'Fan' }]);
  });

  it('filters malformed options without adding fallback data', () => {
    const body = JSON.stringify([{ eqart: [null, {}, { value: '', text: 'Blank' }, { value: 'AC' }] }]);
    expect(normalizeFunctionalLocationF4Options(body)).toEqual([{ value: 'AC', text: '' }]);
    expect(normalizeFunctionalLocationF4Options(JSON.stringify([{ fltyp: [] }]))).toEqual([]);
  });

  it('rejects invalid JSON', () => {
    expect(() => normalizeFunctionalLocationF4Options('{invalid')).toThrow('invalid JSON');
  });
});
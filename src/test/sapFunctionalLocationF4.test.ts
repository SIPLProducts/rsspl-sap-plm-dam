import { describe, expect, it } from 'vitest';
import { normalizeFunctionalLocationF4Options } from '@/lib/sapFunctionalLocationF4';

describe('Functional Location F4 response', () => {
  const suppliedResponse = JSON.stringify([
    {
      tplkz: [{ value: 'A', text: 'Structure A', editm: 'XXXX-XXX-AA-NN' }],
      iwerk: [
        { value: '0001', text: 'Werk 0001' },
        { value: '3000', text: 'HO-Re Sustainability Limited' },
      ],
      swerk: [
        { value: '0001', text: 'Werk 0001' },
        { value: '3000', text: 'HO-Re Sustainability Limited' },
      ],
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

  it('extracts IWERK values and descriptions in SAP order', () => {
    expect(normalizeFunctionalLocationF4Options(suppliedResponse, 'iwerk')).toEqual([
      { value: '0001', text: 'Werk 0001' },
      { value: '3000', text: 'HO-Re Sustainability Limited' },
    ]);
  });

  it('accepts case-insensitive IWERK and option keys', () => {
    const body = JSON.stringify([{ IWERK: [{ VALUE: '3750', TEXT: 'Plant 3750' }] }]);
    expect(normalizeFunctionalLocationF4Options(body, 'iwerk')).toEqual([
      { value: '3750', text: 'Plant 3750' },
    ]);
  });

  it('extracts SWERK values and descriptions in SAP order', () => {
    expect(normalizeFunctionalLocationF4Options(suppliedResponse, 'swerk')).toEqual([
      { value: '0001', text: 'Werk 0001' },
      { value: '3000', text: 'HO-Re Sustainability Limited' },
    ]);
  });

  it('accepts case-insensitive SWERK and option keys', () => {
    const body = JSON.stringify([{ SWERK: [{ VALUE: '3750', TEXT: 'Plant 3750' }] }]);
    expect(normalizeFunctionalLocationF4Options(body, 'swerk')).toEqual([
      { value: '3750', text: 'Plant 3750' },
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
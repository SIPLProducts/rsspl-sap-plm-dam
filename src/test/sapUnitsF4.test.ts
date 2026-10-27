import { describe, it, expect } from 'vitest';
import { normalizeFunctionalLocationF4Options } from '@/lib/sapFunctionalLocationF4';
describe('Units F4', () => {
  it('reads unit code/text options', () => {
    const body = JSON.stringify({ units: [{ code: '10', text: 'D' }, { code: 'JHR', text: 'YR' }] });
    expect(normalizeFunctionalLocationF4Options(body, 'units')).toEqual([{ value: '10', text: 'D' }, { value: 'JHR', text: 'YR' }]);
  });
});

import { describe, it, expect } from 'vitest';
import { normalizeFunctionalLocationF4Options } from '@/lib/sapFunctionalLocationF4';
describe('Effect F4', () => {
  it('reads effect code/text options', () => {
    const body = JSON.stringify({ effect: [{ code: '1', text: 'No effect on Production' }, { code: '2', text: 'Effect on Production' }] });
    expect(normalizeFunctionalLocationF4Options(body, 'effect')).toEqual([{ value: '1', text: 'No effect on Production' }, { value: '2', text: 'Effect on Production' }]);
  });
});

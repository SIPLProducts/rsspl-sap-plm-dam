import { describe, it, expect } from 'vitest';
import { normalizeWorkOrderF4Options } from './sapWorkOrderF4';
const body = JSON.stringify({ matkl: [{ value: '', label: '' }, { value: '8101', label: 'INV-Biologics' }] });
describe('Material Group F4', () => {
  it('reads matkl values and skips the blank row', () => {
    expect(normalizeWorkOrderF4Options(body, 'matkl')).toEqual([{ value: '8101', text: 'INV-Biologics' }]);
  });
});

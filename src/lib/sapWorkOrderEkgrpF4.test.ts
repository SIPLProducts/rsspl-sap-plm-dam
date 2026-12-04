import { describe, it, expect } from 'vitest';
import { normalizeWorkOrderF4Options } from './sapWorkOrderF4';
const body = JSON.stringify({ ekorg: [{ value: '3000', label: 'REEL' }], ekgrp: [{ value: '001', label: 'Einkäufer 1' }, { value: '002', label: 'Einkäufer 2' }] });
describe('Purchasing Group F4', () => {
  it('reads ekgrp values from the SAP reply', () => {
    expect(normalizeWorkOrderF4Options(body, 'ekgrp')).toEqual([{ value: '001', text: 'Einkäufer 1' }, { value: '002', text: 'Einkäufer 2' }]);
  });
  it('does not mix in Purchasing Organization values', () => {
    expect(normalizeWorkOrderF4Options(body, 'ekgrp').map(o => o.value)).not.toContain('3000');
  });
});

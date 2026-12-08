import { describe, it, expect } from 'vitest';
import { RL_MATERIAL_TYPES } from '@/components/shared/RlItemFields';
describe('Requisition Letter Material Type', () => {
  it('offers exactly Defective, Repaired, New sent upper-case', () => {
    expect(RL_MATERIAL_TYPES.map(t => [t.label, t.value])).toEqual([['Defective', 'DEFECTIVE'], ['Repaired', 'REPAIRED'], ['New', 'NEW']]);
  });
});

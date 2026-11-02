import { describe, it, expect } from 'vitest';
import { getMaterial, SAP_MATERIALS } from '@/lib/sapMaterialMaster';
describe('material master', () => {
  it('loads all materials', () => expect(SAP_MATERIALS.length).toBe(2085));
  it('fills description and unit from code', () => expect(getMaterial(' 100000017 ')).toEqual({ code: '100000017', desc: 'Steel Re-bar TMT 10 mm Gr. Fe 500', uom: 'TO' }));
  it('unknown code returns nothing', () => expect(getMaterial('zzz')).toBeUndefined());
});
import { getMaterials, getPlantMaterial } from '@/lib/sapMaterialMaster';
describe('materials by plant', () => {
  it('plant 3750 lists its 2085 materials', () => expect(getMaterials('3750').length).toBe(2085));
  it('other plant lists none', () => expect(getMaterials('3741')).toEqual([]));
  it('no auto-fill for a code outside the plant', () => expect(getPlantMaterial('100000017', '3741')).toBeUndefined());
  it('auto-fills within the plant', () => expect(getPlantMaterial('100000017', '3750')?.uom).toBe('TO'));
});

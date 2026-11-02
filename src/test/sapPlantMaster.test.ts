import { describe, it, expect } from 'vitest';
import { getPlantName, SAP_PLANTS } from '@/lib/sapPlantMaster';
describe('plant master', () => {
  it('maps 3750', () => expect(getPlantName('3750')).toBe('Hyd. MSW Energy Sol. Pvt. Ltd'));
  it('unknown is blank', () => expect(getPlantName('9999x')).toBe(''));
  it('has all plants', () => expect(SAP_PLANTS.length).toBe(485));
});

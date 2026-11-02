import { describe, it, expect } from 'vitest';
import { getMaintenanceOrders, getMaintenanceOrderDesc } from '@/lib/sapMaintenanceOrderMaster';
describe('maintenance order master', () => {
  it('lists 354 orders for plant 3750', () => expect(getMaintenanceOrders('3750')).toHaveLength(354));
  it('describes order 1005300', () => expect(getMaintenanceOrderDesc('3750', '1005300')).toBe('REPLACE PUMP DE BEARING'));
  it('has no orders for other plants', () => expect(getMaintenanceOrders('3000')).toEqual([]));
});

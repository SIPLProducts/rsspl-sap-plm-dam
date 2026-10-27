import { describe, it, expect } from 'vitest';
import { checkSlipEligibility, paginateItems, validateReservationInput, type Reservation } from '@/lib/materialSlip';

const res = (mts: string[]): Reservation => ({
  reservationNo: '1', plant: 'P', plantName: 'N', date: 'd', maintenanceOrder: 'O',
  items: mts.map(m => ({ materialCode: 'M', materialDescription: 'D', uom: 'EA', requiredQty: '1', movementType: m })),
});

describe('material slip rules', () => {
  it('261 allows issue slip only', () => {
    expect(checkSlipEligibility('issue', res(['261'])).ok).toBe(true);
    expect(checkSlipEligibility('return', res(['261'])).ok).toBe(false);
  });
  it('262 allows return slip only', () => {
    expect(checkSlipEligibility('return', res(['262'])).ok).toBe(true);
    expect(checkSlipEligibility('issue', res(['262'])).ok).toBe(false);
  });
  it('rejects mixed, unsupported and empty', () => {
    expect(checkSlipEligibility('issue', res(['261', '262'])).ok).toBe(false);
    expect(checkSlipEligibility('issue', res(['201'])).ok).toBe(false);
    expect(checkSlipEligibility('issue', res([])).ok).toBe(false);
  });
  it('validates reservation input', () => {
    expect(validateReservationInput('  ')).not.toBeNull();
    expect(validateReservationInput('12a')).not.toBeNull();
    expect(validateReservationInput('1001')).toBeNull();
  });
  it('paginates all rows: 15 first page then 20', () => {
    const pages = paginateItems(Array.from({ length: 40 }, (_, i) => i));
    expect(pages.map(p => p.length)).toEqual([15, 20, 5]);
  });
});

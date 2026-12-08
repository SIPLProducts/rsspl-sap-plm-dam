import { describe, it, expect } from 'vitest';
import { listRgpRecords, findRgpRecord } from '@/lib/sapRgpChange';
const body = [
  { rlNo: '1000000024', gpType: 'RGP', plant: '3750', plantName: 'Hyd', department: 'ELEC', passDate: '2026-12-08', status: 'PENDING', returnDate: '0000-00-00',
    items: [{ itemNo: 1, matCode: '100000104', matDesc: '', uom: 'NOS', qty: 10.0, equipmentNo: '100000004', materialType: 'DEFECTIVE' }] },
  { rlNo: '3000000004', gpType: 'NRGP', plant: '3750', status: 'REJECTED', items: [] },
];
describe('RL Display camelCase replies', () => {
  it('lists records by type', () => {
    expect(listRgpRecords(body, 'RGP').map(r => r.rlNo)).toEqual(['1000000024']);
    expect(listRgpRecords(body, 'NRGP').map(r => r.rlNo)).toEqual(['3000000004']);
  });
  it('maps header and item fields', () => {
    const r = findRgpRecord(body, '1000000024', 'RGP')!;
    expect(r.plantName).toBe('Hyd');
    expect(r.passDate).toBe('2026-12-08');
    expect(r.rows[0]).toMatchObject({ itemNo: '1', code: '100000104', qty: '10', equipmentNo: '100000004', materialType: 'DEFECTIVE' });
  });
});

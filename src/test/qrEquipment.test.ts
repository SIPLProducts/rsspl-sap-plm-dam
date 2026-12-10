import { describe, it, expect } from 'vitest';
import { parseQrEquipment } from '@/lib/qrEquipment';
describe('parseQrEquipment', () => {
  it('reads equipment, location and plant', () => expect(parseQrEquipment('{"eq":"EQ-1","fl":"FL-1","plant":"1000"}')).toEqual({ eq: 'EQ-1', fl: 'FL-1', plant: '1000' }));
  it('rejects non-JSON text', () => expect(parseQrEquipment('hello')).toBeNull());
});

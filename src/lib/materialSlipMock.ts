// DEVELOPMENT/DEMO ONLY — mock reservation data. Not SAP data. Replace with the SAP-backed service.
import type { Reservation, ReservationLookupService } from './materialSlip';

const item = (n: number, mt: string) => ({
  materialCode: `DEMO-MAT-${String(n).padStart(4, '0')}`,
  materialDescription: `Demo material ${n}`,
  uom: n % 2 ? 'EA' : 'KG',
  requiredQty: String(n + 1),
  movementType: mt,
});

const base = { plant: 'DEMO', plantName: 'Demo Plant (mock)', date: '2026-10-27', maintenanceOrder: 'DEMO-ORDER-1' };

const MOCK: Record<string, Reservation> = {
  '1001': { ...base, reservationNo: '1001', items: [1, 2, 3].map(n => item(n, '261')) },
  '1002': { ...base, reservationNo: '1002', items: [1, 2].map(n => item(n, '262')) },
  '1003': { ...base, reservationNo: '1003', items: Array.from({ length: 40 }, (_, i) => item(i + 1, '261')) },
  '1004': { ...base, reservationNo: '1004', items: [item(1, '261'), item(2, '262')] },
  '1005': { ...base, reservationNo: '1005', items: [] },
  '1006': { ...base, reservationNo: '1006', items: [item(1, '201')] },
  '1007': { ...base, reservationNo: '1007', items: Array.from({ length: 22 }, (_, i) => item(i + 1, '262')) },
};

export const MOCK_RESERVATION_HINTS = '1001 (261), 1002 (262), 1003 (261, 40 rows), 1007 (262, 22 rows), 1004 (mixed), 1005 (no items), 1006 (unsupported), 9999 (SAP unavailable)';

export const mockReservationService: ReservationLookupService = {
  source: 'mock',
  async lookup(no) {
    await new Promise(r => setTimeout(r, 400));
    if (no === '9999') return { ok: false, reason: 'unavailable', message: 'The reservation service could not be reached. Try again later.' };
    const r = MOCK[no];
    if (!r) return { ok: false, reason: 'not_found', message: `Reservation ${no} was not found.` };
    return { ok: true, reservation: structuredClone(r), source: 'mock' };
  },
};

/** Active implementation. Point this at the SAP-backed service when the API is provided. */
export const reservationService: ReservationLookupService = mockReservationService;

// Material Issue / Return Slip (T-Code ZPMMRN) — data contract, validation and lookup layer.
// Screens depend only on `ReservationLookupService`; swap the mock for the SAP-backed service later.

export type SlipKind = 'issue' | 'return';

export const SLIP_MOVEMENT_TYPE: Record<SlipKind, string> = { issue: '261', return: '262' };

export interface ReservationItem {
  /** RESB-MATNR */ materialCode: string;
  /** MAKT-MAKTX (empty when not retrievable) */ materialDescription: string;
  /** RESB-MEINS */ uom: string;
  /** RESB-BDMNG — kept as the SAP string to preserve exact value */ requiredQty: string;
  /** RESB-BWART */ movementType: string;
}

export interface Reservation {
  /** RKPF-RSNUM */ reservationNo: string;
  /** RESB-WERKS */ plant: string;
  /** T001W-NAME1 */ plantName: string;
  /** RESB-BDTER */ date: string;
  /** RKPF-AUFNR */ maintenanceOrder: string;
  items: ReservationItem[];
}

export type LookupResult =
  | { ok: true; reservation: Reservation; source: 'mock' | 'sap' }
  | { ok: false; reason: 'not_found' | 'unavailable' | 'error'; message: string };

export interface ReservationLookupService {
  readonly source: 'mock' | 'sap';
  lookup(reservationNo: string): Promise<LookupResult>;
}

export const normalizeReservationNo = (raw: string) => raw.trim();

export const validateReservationInput = (raw: string): string | null => {
  const v = normalizeReservationNo(raw);
  if (!v) return 'Enter a Reservation Number.';
  if (!/^\d{1,10}$/.test(v)) return 'Reservation Number must contain digits only (up to 10).';
  return null;
};

export type SlipCheck = { ok: true; warnings: string[] } | { ok: false; message: string };

/** Central movement-type rule: 261 → Issue Slip, 262 → Return Slip. */
export const checkSlipEligibility = (kind: SlipKind, r: Reservation): SlipCheck => {
  if (!r.items.length) return { ok: false, message: `No material items were found for reservation ${r.reservationNo}.` };
  const types = Array.from(new Set(r.items.map(i => i.movementType.trim())));
  if (types.length > 1) return { ok: false, message: `Reservation ${r.reservationNo} contains items with different movement types (${types.join(', ')}). It cannot be printed as a single slip.` };
  const [mt] = types;
  if (mt !== '261' && mt !== '262') return { ok: false, message: `Movement type ${mt || '(blank)'} is not supported. Only 261 (Issue) and 262 (Return) can be printed.` };
  if (mt !== SLIP_MOVEMENT_TYPE[kind]) {
    const other = mt === '261' ? 'Material Issue Slip' : 'Material Return Slip';
    return { ok: false, message: `Reservation ${r.reservationNo} has movement type ${mt}. Use the ${other} screen instead.` };
  }
  const warnings: string[] = [];
  if (!r.plant) warnings.push('Plant is missing in the reservation data.');
  if (!r.maintenanceOrder) warnings.push('Maintenance Order number is missing in the reservation data.');
  if (r.items.some(i => !i.materialDescription)) warnings.push('Some material descriptions could not be retrieved.');
  return { ok: true, warnings };
};

export const ROWS_FIRST_PAGE = 15;
export const ROWS_PER_PAGE = 20;

/** Split items into printed pages; first page holds 15 rows like the Excel template. */
export const paginateItems = <T,>(items: T[]): T[][] => {
  if (items.length <= ROWS_FIRST_PAGE) return [items];
  const pages: T[][] = [items.slice(0, ROWS_FIRST_PAGE)];
  for (let i = ROWS_FIRST_PAGE; i < items.length; i += ROWS_PER_PAGE) pages.push(items.slice(i, i + ROWS_PER_PAGE));
  return pages;
};

export interface InspectionValue {
  number: string;
  measuredValue: string;
  originalValue: string;
  valuation: string;
  unit: string;
  description: string;
  lowerLimit?: string;
  upperLimit?: string;
}
/** Presentation-only valuation using the bounds returned by SAP's SPLIT response. */
export function inspectionToleranceResult(value: InspectionValue): boolean | null {
  const numeric = (input?: string) => {
    if (!input?.trim() || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(input.trim())) return null;
    const number = Number(input.trim());
    return Number.isFinite(number) ? number : null;
  };
  const measured = numeric(value.measuredValue);
  const lower = numeric(value.lowerLimit);
  const upper = numeric(value.upperLimit);
  if (lower === 0 && upper === 0) return null;
  if (measured === null || (lower === null && upper === null) || (lower !== null && upper !== null && lower > upper)) return null;
  return (lower === null || measured >= lower) && (upper === null || measured <= upper);
}
export interface InspectionCharacteristic {
  number: string;
  characteristics: string;
  specifications: string;
  inspect: string;
  inspected?: string;
  values: InspectionValue[];
}
export interface CalibrationLot {
  plant: string;
  inspectionLot: string;
  lotCreatedDate: string;
  orderNo: string;
  orderDescription: string;
  equipmentNo: string;
  equipmentDescription: string;
  testEquipment: string;
  lotStatus: string;
  completionDate: string;
  udCode: string;
  valuation: string;
  characteristics: InspectionCharacteristic[];
}
export const recordingColumns = [
  ['plant', 'Plant'], ['inspectionLot', 'Inspection Lot'], ['lotCreatedDate', 'Lot Created Date'],
  ['orderNo', 'Order No'], ['orderDescription', 'Order Description'], ['equipmentNo', 'Equipment No'],
  ['equipmentDescription', 'Equipment Description'], ['testEquipment', 'Test Equipment'], ['lotStatus', 'Lot Status'],
] as const;
export const decisionColumns = [
  ['plant', 'Plant'], ['inspectionLot', 'Inspection Lot'], ['lotStatus', 'Status'],
  ['orderNo', 'Order No'], ['equipmentNo', 'Equipment No'], ['equipmentDescription', 'Equipment Description'],
] as const;
export function filterCalibrationLots(rows: CalibrationLot[], query: string): CalibrationLot[] {
  const text = query.trim().toLowerCase();
  return text ? rows.filter(row => recordingColumns.some(([key]) => row[key].toLowerCase().includes(text))) : rows;
}
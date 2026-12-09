export interface InspectionValue {
  number: string;
  measuredValue: string;
  originalValue: string;
  valuation: string;
  unit: string;
  description: string;
}
export interface InspectionCharacteristic {
  number: string;
  characteristics: string;
  specifications: string;
  inspect: string;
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
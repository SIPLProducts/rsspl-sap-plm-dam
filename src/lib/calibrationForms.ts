/** Six calibration certificate layouts from the supplied Calibration print-form sheets. */
export type CalibrationType = 'pressure-gauge' | 'temperature-gauge' | 'pressure-transmitter' | 'temperature-transmitter' | 'level-transmitter' | 'flow-transmitter';

export const CALIBRATION_ORDER_TYPE = 'ZM04';
export const CAL_COMPANY = 'HYDERABAD MSW ENERGY SOLUTIONS PVT LTD';
export const CAL_ADDRESS = 'M/s: HMESPL 2x660TPD WTE PLANT,SERVEY NO: 173,JAWAHAR NAGAR DUMP YARD SITE,KAPRA(MD),MEDCHAL(DT),T.S-500087';
export const CAL_ACCURACY = 'As Per manual';
export const CAL_ENV = { temperature: '25±8', humidity: '30 to80' };
export const CAL_REMARKS = [
  '1. The Certificate Refers Only To The Particular Item Submitted For Calibration.',
  '2. Results reported Are Valid At The Time Of And Under The Stated Conditions Of Measurement.',
];

export interface CalibrationForm {
  type: CalibrationType;
  label: string;
  transmitter: boolean;
  rows: number;
  masterRows: number;
  /** Reading table column headers (gauge: Input / Required / Observed / Error). */
  columns: string[];
}

const gauge = (type: CalibrationType, label: string, unit: string, input: string): CalibrationForm => ({
  type, label, transmitter: false, rows: 7, masterRows: 1,
  columns: [`${input} ${unit}`, `Required Value ${unit}`, `Observed Value ${unit}`, `Error ${unit} ±`],
});
const transmitter = (type: CalibrationType, label: string, input: string): CalibrationForm => ({
  type, label, transmitter: true, rows: 5, masterRows: 2,
  columns: ['INPUT VALUE %', input, 'REQUIRED VALUE (MA)', 'OBSERVED VALUE (MA)', 'ERROR (MA) ±'],
});

export const CALIBRATION_FORMS: CalibrationForm[] = [
  gauge('pressure-gauge', 'Pressure Gauge', 'Kg/cm2', 'Input Pressure'),
  gauge('temperature-gauge', 'Temperature Gauge', 'Deg.', 'Input Temperature'),
  transmitter('pressure-transmitter', 'Pressure Transmitter', 'INPUT PRESSURE mmH2O'),
  transmitter('temperature-transmitter', 'Temperature Transmitter', 'INPUT TEMPERATURE °C'),
  transmitter('level-transmitter', 'Level Transmitter', 'INPUT PRESSURE mmH2O'),
  transmitter('flow-transmitter', 'Flow Transmitter', 'INPUT PRESSURE mmH2O'),
];

export const calibrationForm = (type: CalibrationType) => CALIBRATION_FORMS.find(f => f.type === type)!;

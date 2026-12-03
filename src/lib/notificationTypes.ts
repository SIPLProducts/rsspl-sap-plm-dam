import type { SapF4Option } from '@/lib/sapFunctionalLocationF4';

/** Fixed Notification Type (QMART) options; not fetched from SAP. */
export const NOTIFICATION_TYPE_OPTIONS: SapF4Option[] = [
  { value: 'R1', text: 'Corrective Notification' },
  { value: 'R2', text: 'Breakdown Notification' },
  { value: 'R3', text: 'Preventive Notification' },
  { value: 'R4', text: 'Calibration Notification' },
  { value: 'R5', text: 'Planned Shutdown Notification' },
  { value: 'R6', text: 'Condition Based Notification' },
];

import { CALIBRATION_ORDER_TYPE } from '@/lib/calibrationForms';
import type { SapWorkOrder } from '@/lib/sapWorkOrders';

/** Presentation-only subset of the existing live Work Order read. */
export const calibrationOrders = (rows: SapWorkOrder[]) =>
  rows.filter(row => row.OrderType.trim().toUpperCase() === CALIBRATION_ORDER_TYPE);

export const countCalibrationGroups = (rows: SapWorkOrder[], key: 'Status' | 'PlanningPlant' | 'WorkCenter') => {
  const counts = new Map<string, number>();
  rows.forEach(row => {
    const name = row[key] || 'Unspecified';
    counts.set(name, (counts.get(name) || 0) + 1);
  });
  return Array.from(counts, ([name, count]) => ({ name, count }));
};
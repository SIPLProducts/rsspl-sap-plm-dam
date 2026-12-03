import { describe, expect, it } from 'vitest';
import { calibrationOrders, countCalibrationGroups } from '@/components/calibration/calibrationDashboardData';
import { normalizeWorkOrderRows } from '@/lib/sapWorkOrders';

describe('calibration dashboard data', () => {
  const rows = normalizeWorkOrderRows(JSON.stringify([
    { AUFNR: '240000000016', AUART: 'ZM04', IWERK: '3750', STATUS: 'REL' },
    { AUFNR: '240000000018', AUART: 'ZM04', IWERK: '3750', STATUS: 'CNF' },
    { AUFNR: '210000000001', AUART: 'ZM01', IWERK: '3750', STATUS: 'CRTD' },
  ]));
  it('includes only ZM04 calibration orders without changing the source', () => {
    expect(calibrationOrders(rows).map(row => row.OrderNumber)).toEqual(['240000000016', '240000000018']);
    expect(rows).toHaveLength(3);
  });
  it('counts only the supplied filtered live orders', () => {
    expect(countCalibrationGroups(calibrationOrders(rows), 'PlanningPlant')).toEqual([{ name: '3750', count: 2 }]);
    expect(countCalibrationGroups(calibrationOrders(rows).filter(row => row.Status === 'CNF'), 'Status')).toEqual([{ name: 'CNF', count: 1 }]);
    expect(countCalibrationGroups([], 'Status')).toEqual([]);
  });
});
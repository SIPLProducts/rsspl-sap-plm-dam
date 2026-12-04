import { describe, it, expect } from 'vitest';
import { workOrderSapSections, pickByAliases } from '@/components/work-orders/workOrderPresentation';

const sap = {
  STRMLFNDATE: '2026-12-01', STRMLFNTIME: '08:30:00', ENDMLFNDATE: '2026-12-02', ENDMLFNTIME: '09:00:00',
  BREAKDOWN: 'X', DOWNTIME: 24, UNIT: 'H', D_CODEGRP: 'DG1', D_CODE: 'D01', DCODE_DESCRIPTION: 'Bearing damage',
  CAUSE_CODEGRP: 'CG1', CAUSE_CODE: 'C01', CAUSE_DESCRIPTION: 'Wear', NOTIF_DATE: '2026-09-26', NOTIFTIME: '07:51:35',
  DESSTDATE: '2026-09-26', DESENDDATE: '2026-09-27', REPORTEDBY: 'VINAY',
  EQUNR_DESCRIPTION: 'Motor 1', TPLNR_DESCRIPTION: 'IDF line',
};
const slot = (section: string, label: string) => workOrderSapSections.find(s => s.key === section)!.slots.find(s => s.label === label)!;
const val = (section: string, label: string) => pickByAliases(sap, slot(section, label).aliases);

describe('Work Order header shows SAP reply fields', () => {
  it('malfunction data', () => {
    expect(val('sap-malfunction', 'Malf.Start')).toBe('2026-12-01');
    expect(val('sap-malfunction', 'MalfEnd')).toBe('2026-12-02');
    expect(val('sap-malfunction', 'Breakdown')).toBe('X');
    expect(val('sap-malfunction', 'Breakdown dur.')).toBe(24);
    expect(val('sap-malfunction', 'Unit')).toBe('H');
  });
  it('damage and cause', () => {
    expect(val('sap-damage', 'Damage code')).toBe('D01');
    expect(val('sap-damage', 'Text')).toBe('Bearing damage');
    expect(val('sap-damage', 'Cause code')).toBe('C01');
    expect(val('sap-damage', 'Cause text')).toBe('Wear');
  });
  it('notification dates and object texts', () => {
    expect(val('sap-notif-dates', 'Notif. date')).toBe('2026-09-26');
    expect(val('sap-notif-dates', 'Reported by')).toBe('VINAY');
    expect(val('sap-reference', 'Equipment Description')).toBe('Motor 1');
    expect(val('sap-reference', 'Functional Location Description')).toBe('IDF line');
  });
});

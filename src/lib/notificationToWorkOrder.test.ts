import { describe, it, expect } from 'vitest';
import { applyNotificationMalfunctionPrefill, isNotificationConversionField, applyWorkOrderPrefill, workOrderPrefillFromNotification } from './notificationToWorkOrder';
describe('notification to work order prefill', () => {
  it('carries notification number and equipment, keeps template where blank', () => {
    const p = workOrderPrefillFromNotification({ NotificationNumber: '10000123', Equipment: '900042', Description: '' });
    const form = applyWorkOrderPrefill({ NotificationNumber: '', Equipment: '', Description: 'tmpl', OrderType: 'PM01' }, p);
    expect(form).toEqual({ NotificationNumber: '10000123', Equipment: '900042', Description: 'tmpl', OrderType: 'PM01' });
  });
  it('carries Maint Act from the retained SAP response into Maintenance Activity Type', () => {
    const p = workOrderPrefillFromNotification({ NotificationNumber: '1', SapResponse: { notification: { MAINT_ACT: '004' } } });
    expect(p.MaintenanceActivityType).toBe('004');
    expect(applyWorkOrderPrefill({ MaintenanceActivityType: '' }, p).MaintenanceActivityType).toBe('004');
  });
  it('keeps the configured Maintenance Activity Type when Maint Act is blank', () => {
    const p = workOrderPrefillFromNotification({ NotificationNumber: '1', SapResponse: { maintAct: ' ' } });
    expect(applyWorkOrderPrefill({ MaintenanceActivityType: '001' }, p).MaintenanceActivityType).toBe('001');
  });
  it('carries the notification Order Type into Create', () => {
    const p = workOrderPrefillFromNotification({ NotificationNumber: '1', OrderType: 'ZM06' } as never);
    expect(applyWorkOrderPrefill({ OrderType: '' }, p).OrderType).toBe('ZM06');
  });
});

const source = { Breakdown: false, Strmlfndate: '20261231', Endmlfndate: '0000-00-00', Strmlfntime: '140827', Endmlfntime: '00:00:00', Downtime: 0, Unit: 'H' };
const expectedMalfunction = { MSAUS: '', AUSVN: '2026-12-31', AUSBS: '', AUZTV: '14:08:27', AUZTB: '00:00:00', AUSZT: '0', MAUEH: 'H' };
it.each([source, { notification: source }])('extracts all hidden source scalars without mutating SAP rows', SapResponse => {
  const before = JSON.stringify(SapResponse);
  expect(workOrderPrefillFromNotification({ SapResponse }).Malfunction).toEqual(expectedMalfunction);
  expect(JSON.stringify(SapResponse)).toBe(before);
});
it('keeps missing data absent and explicit blanks/false/zero ahead of wrapper defaults', () => {
  expect(workOrderPrefillFromNotification({ SapResponse: { QMNUM: '1' } }).Malfunction).toEqual({});
  expect(workOrderPrefillFromNotification({ SapResponse: { Downtime: 9, notification: { Downtime: 0, Breakdown: false, Unit: null } } }).Malfunction).toEqual({ AUSZT: '0', MSAUS: '', MAUEH: '' });
  expect(workOrderPrefillFromNotification({ SapResponse: { Breakdown: 'X', Strmlfndate: '2027-01-01' } }).Malfunction).toEqual({ MSAUS: 'X', AUSVN: '2027-01-01' });
});
it('fills configured aliases without adding screen-only Unit or any new payload keys', () => {
  const template = { STRMLFNDATE: 'old', MSAUS: 'X', DOWNTIME: 9, custom: 'retained' };
  expect(applyNotificationMalfunctionPrefill(template, expectedMalfunction)).toEqual({ STRMLFNDATE: '2026-12-31', MSAUS: '', DOWNTIME: '0', custom: 'retained' });
  expect(template.STRMLFNDATE).toBe('old');
  expect(applyNotificationMalfunctionPrefill({ MAUEH: '' }, expectedMalfunction)).toEqual({ MAUEH: 'H' });
});
it.each(Object.keys(source))('hides only the requested source column %s including nested aliases', key => {
  expect(isNotificationConversionField(key)).toBe(true);
  expect(isNotificationConversionField(`notification.${key}`)).toBe(true);
  expect(isNotificationConversionField('QMTXT', 'Short Text')).toBe(false);
  expect(isNotificationConversionField('malfunctionEquipment')).toBe(false);
});
it('does not reuse another notification’s values', () => {
  const first = workOrderPrefillFromNotification({ SapResponse: source });
  const second = workOrderPrefillFromNotification({ SapResponse: { Unit: 'MIN', Downtime: 12 } });
  expect(second.Malfunction).toEqual({ MAUEH: 'MIN', AUSZT: '12' });
  expect(first.Malfunction).toEqual(expectedMalfunction);
});

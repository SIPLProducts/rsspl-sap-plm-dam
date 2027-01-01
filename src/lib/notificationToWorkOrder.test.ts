import { describe, it, expect } from 'vitest';
import { applyWorkOrderPrefill, workOrderPrefillFromNotification } from './notificationToWorkOrder';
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

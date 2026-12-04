import { describe, it, expect } from 'vitest';
import { applyWorkOrderPrefill, workOrderPrefillFromNotification } from './notificationToWorkOrder';
describe('notification to work order prefill', () => {
  it('carries notification number and equipment, keeps template where blank', () => {
    const p = workOrderPrefillFromNotification({ NotificationNumber: '10000123', Equipment: '900042', Description: '' });
    const form = applyWorkOrderPrefill({ NotificationNumber: '', Equipment: '', Description: 'tmpl', OrderType: 'PM01' }, p);
    expect(form).toEqual({ NotificationNumber: '10000123', Equipment: '900042', Description: 'tmpl', OrderType: 'PM01' });
  });
  it('carries the notification Order Type into Create', () => {
    const p = workOrderPrefillFromNotification({ NotificationNumber: '1', OrderType: 'ZM06' } as never);
    expect(applyWorkOrderPrefill({ OrderType: '' }, p).OrderType).toBe('ZM06');
  });
});

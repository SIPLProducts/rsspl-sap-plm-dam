import { describe, it, expect } from 'vitest';
import { hasWorkOrder } from './notificationHasWorkOrder';
describe('hasWorkOrder', () => {
  it('disables when an order number exists', () => expect(hasWorkOrder({ OrderNumber: '260000000005' })).toBe(true));
  it('enables when order number is blank', () => expect(hasWorkOrder({ OrderNumber: '  ' })).toBe(false));
  it('enables when order number is missing', () => expect(hasWorkOrder({})).toBe(false));
});

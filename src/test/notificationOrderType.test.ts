import { describe, it, expect } from 'vitest';
import { notificationOrderTypeValue } from '@/lib/notificationOrderType';
describe('notification order type', () => {
  it('reads orderid from the fetch reply', () => {
    expect(notificationOrderTypeValue({ orderid: 'ZM06', equnr: '1' })).toBe('ZM06');
    expect(notificationOrderTypeValue({ ORDERID: 'ZM01' })).toBe('ZM01');
    expect(notificationOrderTypeValue({ orderid: '' })).toBe('');
  });
});

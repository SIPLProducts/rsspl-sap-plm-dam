import { it, expect } from 'vitest';
import { notificationHeaderValues } from '@/lib/notificationHeader';
it('reads Company Code from live BUKRS', () => {
  expect(notificationHeaderValues({ bukrs: '3750' }).companyCode).toBe('3750');
});

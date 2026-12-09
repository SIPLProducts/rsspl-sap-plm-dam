import { describe, it, expect } from 'vitest';
import { EXTERNAL_FIELD_ALIASES } from '@/components/work-orders/OperationExternalDialog';
import { pickByAliases } from '@/components/work-orders/workOrderPresentation';
describe('External Cost Element', () => {
  it('reads GL_ACCOUNT', () => {
    expect(String(pickByAliases({ GL_ACCOUNT: '400100' }, EXTERNAL_FIELD_ALIASES.SAKTO))).toBe('400100');
  });
});

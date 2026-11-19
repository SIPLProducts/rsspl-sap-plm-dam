import { describe, it, expect } from 'vitest';
import { isSingleLineOrderConfirmationBody } from './sapOrderConfirmation';

describe('isSingleLineOrderConfirmationBody', () => {
  it('leaves MASS_CREATE bodies untouched', () => {
    expect(isSingleLineOrderConfirmationBody({ ACTION: 'MASS_CREATE', ORDER: '210000000315', CONFIRMATIONS: [{ OPERATION: '0010' }] })).toBe(false);
  });
  it('leaves bodies with row lists untouched', () => {
    expect(isSingleLineOrderConfirmationBody({ ORDER: '1', CONFIRMATIONS: [] })).toBe(false);
  });
  it('still treats flat single-line bodies as single-line', () => {
    expect(isSingleLineOrderConfirmationBody({ ORDER: '210000000315', OPERATION: '0010', ACT_WORK: '2' })).toBe(true);
  });
});

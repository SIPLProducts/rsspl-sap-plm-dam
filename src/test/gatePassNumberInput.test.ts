import { describe, expect, it } from 'vitest';
import { documentNumberInput } from '@/lib/gatePassNumberInput';

describe('Gate Pass and Requisition Letter number entry', () => {
  it.each(['Returnable Gate Pass', 'Non-Returnable Gate Pass', 'Returnable Requisition Letter', 'Non-Returnable Requisition Letter'])('%s limits typed and pasted numbers to 10 digits', () => {
    expect(documentNumberInput('12345678901')).toBe('1234567890');
    expect(documentNumberInput('12345678901234567890')).toBe('1234567890');
    expect(documentNumberInput('1000000005')).toBe('1000000005');
  });
  it('retains leading zeros, shorter entry and clearing', () => {
    expect(documentNumberInput('0000000005')).toBe('0000000005');
    expect(documentNumberInput('123')).toBe('123');
    expect(documentNumberInput('')).toBe('');
  });
  it('accepts digits only', () => {
    expect(documentNumberInput('ab12-34 56789012')).toBe('1234567890');
  });
});
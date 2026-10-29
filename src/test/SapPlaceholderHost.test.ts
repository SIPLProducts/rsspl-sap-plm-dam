import { describe, it, expect } from 'vitest';
import { isPlaceholderSapBaseUrl } from '@/lib/sapConfig';

describe('sample SAP host', () => {
  it('treats https://sap-server:8000 as a placeholder', () => {
    expect(isPlaceholderSapBaseUrl('https://sap-server:8000')).toBe(true);
  });
  it('keeps the real SAP host', () => {
    expect(isPlaceholderSapBaseUrl('http://10.150.1.21:8103')).toBe(false);
  });
});

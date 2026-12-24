import { describe, expect, it } from 'vitest';
import { blankVisibleRowValues, initializeCreateComponentNumbers, nextComponentItemNumber } from '@/pages/CreateWorkOrder';
import { buildCreateWorkOrderPayload } from '@/lib/sapWorkOrderCreate';
import type { SapApiConfig } from '@/lib/sapConfig';

describe('Create Component item numbers', () => {
  it('numbers the first template item after string defaults have been cleared', () => {
    const payload = blankVisibleRowValues({ COMPONENTS: [{ ITEMNO: '', MATNR: '', MENGE: 0 }] });
    expect(payload.COMPONENTS).toEqual([{ ITEMNO: '0010', MATNR: '', MENGE: '' }]);
  });
  it('numbers every blank template row identically on initial load and configuration refresh', () => {
    const template = { COMPONENTS: [{ ITEMNO: '' }, { ITEMNO: '' }, { ITEMNO: '' }] };
    expect(blankVisibleRowValues(template).COMPONENTS).toEqual([{ ITEMNO: '0010' }, { ITEMNO: '0020' }, { ITEMNO: '0030' }]);
    expect(blankVisibleRowValues(template).COMPONENTS).toEqual([{ ITEMNO: '0010' }, { ITEMNO: '0020' }, { ITEMNO: '0030' }]);
    expect(template.COMPONENTS[0].ITEMNO).toBe('');
  });
  it('retains supplied identities and hidden metadata', () => {
    const payload = { COMPONENTS: [{ ITEMNO: '0070', SAP_ONLY: 'keep' }] };
    expect(initializeCreateComponentNumbers(payload)).toEqual(payload);
  });
  it('retains configured item-key casing', () => {
    expect(initializeCreateComponentNumbers({ components: [{ itemno: '' }] })).toEqual({ components: [{ itemno: '0010' }] });
  });
  it('allocates sequential numbers from the first Add', () => {
    expect(nextComponentItemNumber([])).toBe('0010');
    expect(nextComponentItemNumber(['0010'])).toBe('0020');
    expect(nextComponentItemNumber(['0010', '0020', '0030'])).toBe('0040');
  });
  it('does not duplicate a surviving item after deleting an earlier row', () => {
    expect(nextComponentItemNumber(['0010', '0030'])).toBe('0040');
    expect(nextComponentItemNumber(['0030'])).toBe('0040');
  });
  it('uses existing edited item numbers rather than row count', () => {
    expect(nextComponentItemNumber(['0090', '0020'])).toBe('0100');
  });
  it('sends the displayed item numbers through the existing Create mapping', () => {
    const configured = blankVisibleRowValues({ COMPONENTS: [{ ITEMNO: '' }, { ITEMNO: '' }] });
    const rows = configured.COMPONENTS as Record<string, unknown>[];
    const payload = buildCreateWorkOrderPayload({ method: 'POST', bodyTemplate: '{}' } as SapApiConfig, {
      ConfiguredPayload: configured,
      Components: rows.map(row => ({ ItemNumber: String(row.ITEMNO), ComponentNumber: 'M1', Quantity: 1 })),
    });
    expect((payload.COMPONENTS as Record<string, unknown>[]).map(row => row.ITEMNO)).toEqual(['0010', '0020']);
  });
});
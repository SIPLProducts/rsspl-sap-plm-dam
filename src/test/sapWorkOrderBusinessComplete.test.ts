import { describe, expect, it } from 'vitest';
import type { SapApiConfig } from '@/lib/sapConfig';
import {
  buildWorkOrderBusinessCompletePayload,
  getSapWorkOrderBusinessCompleteBusinessResult,
  selectWorkOrderBusinessCompleteConfig,
} from '@/lib/sapWorkOrderBusinessComplete';

const config = (overrides: Partial<SapApiConfig>): SapApiConfig => ({
  id: '1', name: 'Work Order Business Completion', system: 'DEV', status: 'Active', method: 'POST',
  endpointPath: '/dam/workorder/order', bodyTemplate: '', ...overrides,
} as SapApiConfig);

describe('selectWorkOrderBusinessCompleteConfig', () => {
  const business = config({ id: 'bus', bodyTemplate: '{"BUSINESSCOMPLETED":{"AUFNR":""}}' });
  const release = config({ id: 'rel', bodyTemplate: '{"release":{"aufnr":""}}' });
  const equipment = config({ id: 'eq', bodyTemplate: '{"AUTO":{"EQUNR":""}}' });
  const controlKey = config({ id: 'ck', bodyTemplate: '{"KEY":{"ARBPL":""}}' });

  it('picks the active POST order config whose template has a BUSINESSCOMPLETED root key', () => {
    expect(selectWorkOrderBusinessCompleteConfig([equipment, controlKey, release, business], 'DEV')?.id).toBe('bus');
  });

  it('ignores release/AUTO/KEY configs, inactive configs, other methods and other systems', () => {
    expect(selectWorkOrderBusinessCompleteConfig([equipment, controlKey, release], 'DEV')).toBeUndefined();
    expect(selectWorkOrderBusinessCompleteConfig([config({ bodyTemplate: '{"BUSINESSCOMPLETED":{"AUFNR":""}}', status: 'Inactive' })], 'DEV')).toBeUndefined();
    expect(selectWorkOrderBusinessCompleteConfig([config({ bodyTemplate: '{"BUSINESSCOMPLETED":{"AUFNR":""}}', method: 'PUT' })], 'DEV')).toBeUndefined();
    expect(selectWorkOrderBusinessCompleteConfig([config({ bodyTemplate: '{"BUSINESSCOMPLETED":{"AUFNR":""}}', system: 'PRD' })], 'DEV')).toBeUndefined();
  });
});

describe('buildWorkOrderBusinessCompletePayload', () => {
  it('overlays the dynamic order number onto the configured template key, preserving casing', () => {
    const cfg = config({ bodyTemplate: '{"BUSINESSCOMPLETED":{"AUFNR":"000000"}}' });
    expect(buildWorkOrderBusinessCompletePayload(cfg, ' 210000000201 ')).toEqual({ BUSINESSCOMPLETED: { AUFNR: '210000000201' } });
  });

  it('matches the BUSINESSCOMPLETED and AUFNR keys case-insensitively', () => {
    const cfg = config({ bodyTemplate: '{"businesscompleted":{"aufnr":""}}' });
    expect(buildWorkOrderBusinessCompletePayload(cfg, '42')).toEqual({ businesscompleted: { aufnr: '42' } });
  });

  it('rejects a missing order number or a template without BUSINESSCOMPLETED.AUFNR', () => {
    const cfg = config({ bodyTemplate: '{"BUSINESSCOMPLETED":{"AUFNR":""}}' });
    expect(() => buildWorkOrderBusinessCompletePayload(cfg, ' ')).toThrow('Select a Work Order');
    expect(() => buildWorkOrderBusinessCompletePayload(config({ bodyTemplate: '{"release":{"aufnr":""}}' }), '42')).toThrow('BUSINESSCOMPLETED.AUFNR');
  });
});

describe('getSapWorkOrderBusinessCompleteBusinessResult', () => {
  it('treats STATUS TRUE / NUMBER 200 as success with the verbatim MSGTXT', () => {
    const result = getSapWorkOrderBusinessCompleteBusinessResult(JSON.stringify([
      { MSGTXT: 'Order number 210000000201 Business Complete successfully', NUMBER: '200', STATUS: 'TRUE', STATUS1: '' },
    ]));
    expect(result.success).toBe(true);
    expect(result.failed).toBe(false);
    expect(result.message).toBe('Order number 210000000201 Business Complete successfully');
  });

  it('treats STATUS FALSE or a non-200 number as failure and keeps the SAP message', () => {
    const result = getSapWorkOrderBusinessCompleteBusinessResult([{ MSGTXT: 'Order 42 is locked', NUMBER: '500', STATUS: 'FALSE' }]);
    expect(result.success).toBe(false);
    expect(result.failed).toBe(true);
    expect(result.message).toBe('Order 42 is locked');
  });

  it('never invents success for an empty response', () => {
    const result = getSapWorkOrderBusinessCompleteBusinessResult('');
    expect(result.success).toBe(false);
    expect(result.message).toBe('');
  });

  it('unwraps a proxy envelope body', () => {
    const result = getSapWorkOrderBusinessCompleteBusinessResult({ body: JSON.stringify([{ MSGTXT: 'Business Complete successfully', NUMBER: '200', STATUS: 'TRUE' }]) });
    expect(result.success).toBe(true);
    expect(result.message).toBe('Business Complete successfully');
  });
});

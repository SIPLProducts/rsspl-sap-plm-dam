import { describe, expect, it } from 'vitest';
import type { SapApiConfig } from '@/lib/sapConfig';
import {
  buildWorkOrderCancelBusinessCompletePayload,
  getSapWorkOrderCancelBusinessCompleteBusinessResult,
  selectWorkOrderCancelBusinessCompleteConfig,
} from '@/lib/sapWorkOrderCancelBusinessComplete';

const config = (overrides: Partial<SapApiConfig>): SapApiConfig => ({
  id: '1', name: 'Work Order Cancel Business Completion', system: 'DEV', status: 'Active', method: 'PUT',
  endpointPath: '/dam/workorder/order', bodyTemplate: '', ...overrides,
} as SapApiConfig);

describe('selectWorkOrderCancelBusinessCompleteConfig', () => {
  const cancel = config({ id: 'cancel', bodyTemplate: '{"CANCELBUSINESSCOMPLETED":{"AUFNR":""}}' });
  const techComplete = config({ id: 'teco', bodyTemplate: '{"TECHCOMPLETED":{"AUFNR":""}}' });
  const change = config({ id: 'change', bodyTemplate: '{"CHANGE":{"AUFNR":""}}' });
  const businessPost = config({ id: 'bus', method: 'POST', bodyTemplate: '{"BUSINESSCOMPLETED":{"AUFNR":""}}' });

  it('picks the active PUT order config whose template has a CANCELBUSINESSCOMPLETED root key', () => {
    expect(selectWorkOrderCancelBusinessCompleteConfig([change, techComplete, businessPost, cancel], 'DEV')?.id).toBe('cancel');
  });

  it('ignores CHANGE/TECHCOMPLETED configs, POST configs, inactive configs and other systems', () => {
    expect(selectWorkOrderCancelBusinessCompleteConfig([change, techComplete, businessPost], 'DEV')).toBeUndefined();
    expect(selectWorkOrderCancelBusinessCompleteConfig([config({ bodyTemplate: '{"CANCELBUSINESSCOMPLETED":{"AUFNR":""}}', status: 'Inactive' })], 'DEV')).toBeUndefined();
    expect(selectWorkOrderCancelBusinessCompleteConfig([config({ bodyTemplate: '{"CANCELBUSINESSCOMPLETED":{"AUFNR":""}}', method: 'POST' })], 'DEV')).toBeUndefined();
    expect(selectWorkOrderCancelBusinessCompleteConfig([config({ bodyTemplate: '{"CANCELBUSINESSCOMPLETED":{"AUFNR":""}}', system: 'PRD' })], 'DEV')).toBeUndefined();
  });
});

describe('buildWorkOrderCancelBusinessCompletePayload', () => {
  it('overlays the dynamic order number onto the configured template key, preserving casing', () => {
    const cfg = config({ bodyTemplate: '{"CANCELBUSINESSCOMPLETED":{"AUFNR":"000000"}}' });
    expect(buildWorkOrderCancelBusinessCompletePayload(cfg, ' 210000000201 ')).toEqual({ CANCELBUSINESSCOMPLETED: { AUFNR: '210000000201' } });
  });

  it('matches the CANCELBUSINESSCOMPLETED and AUFNR keys case-insensitively', () => {
    const cfg = config({ bodyTemplate: '{"cancelbusinesscompleted":{"aufnr":""}}' });
    expect(buildWorkOrderCancelBusinessCompletePayload(cfg, '42')).toEqual({ cancelbusinesscompleted: { aufnr: '42' } });
  });

  it('rejects a missing order number or a template without CANCELBUSINESSCOMPLETED.AUFNR', () => {
    const cfg = config({ bodyTemplate: '{"CANCELBUSINESSCOMPLETED":{"AUFNR":""}}' });
    expect(() => buildWorkOrderCancelBusinessCompletePayload(cfg, ' ')).toThrow('Select a Work Order');
    expect(() => buildWorkOrderCancelBusinessCompletePayload(config({ bodyTemplate: '{"TECHCOMPLETED":{"AUFNR":""}}' }), '42')).toThrow('CANCELBUSINESSCOMPLETED.AUFNR');
  });
});

describe('getSapWorkOrderCancelBusinessCompleteBusinessResult', () => {
  it('treats STATUS TRUE / NUMBER 200 as success with the verbatim MSGTXT', () => {
    const result = getSapWorkOrderCancelBusinessCompleteBusinessResult(JSON.stringify([
      { MSGTXT: 'Order number 210000000201 Business Complete cancelled successfully', NUMBER: '200', STATUS: 'TRUE', STATUS1: 'CANCE' },
    ]));
    expect(result.success).toBe(true);
    expect(result.failed).toBe(false);
    expect(result.message).toBe('Order number 210000000201 Business Complete cancelled successfully');
  });

  it('treats STATUS FALSE or a non-200 number as failure and keeps the SAP message', () => {
    const result = getSapWorkOrderCancelBusinessCompleteBusinessResult([{ MSGTXT: 'Order 42 is locked', NUMBER: '500', STATUS: 'FALSE' }]);
    expect(result.success).toBe(false);
    expect(result.failed).toBe(true);
    expect(result.message).toBe('Order 42 is locked');
  });

  it('never invents success for an empty response', () => {
    const result = getSapWorkOrderCancelBusinessCompleteBusinessResult('');
    expect(result.success).toBe(false);
    expect(result.message).toBe('');
  });

  it('unwraps a proxy envelope body', () => {
    const result = getSapWorkOrderCancelBusinessCompleteBusinessResult({ body: JSON.stringify([{ MSGTXT: 'Business Complete cancelled successfully', NUMBER: '200', STATUS: 'TRUE' }]) });
    expect(result.success).toBe(true);
    expect(result.message).toBe('Business Complete cancelled successfully');
  });
});

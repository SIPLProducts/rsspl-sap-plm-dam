import { describe, expect, it } from 'vitest';
import type { SapApiConfig } from '@/lib/sapConfig';
import {
  buildWorkOrderTechCompletePayload,
  getSapWorkOrderTechCompleteBusinessResult,
  selectWorkOrderTechCompleteConfig,
} from '@/lib/sapWorkOrderTechComplete';

const config = (overrides: Partial<SapApiConfig>): SapApiConfig => ({
  id: '1', name: 'Work Order Technical Completion', system: 'DEV', status: 'Active', method: 'PUT',
  endpointPath: '/dam/workorder/order', bodyTemplate: '', ...overrides,
} as SapApiConfig);

describe('selectWorkOrderTechCompleteConfig', () => {
  const techComplete = config({ id: 'teco', bodyTemplate: '{"TECHCOMPLETED":{"AUFNR":""}}' });
  const change = config({ id: 'chg', name: 'Work Order Change', bodyTemplate: '{"CHANGE":{"AUFNR":""}}' });
  const release = config({ id: 'rel', method: 'POST', bodyTemplate: '{"release":{"aufnr":""}}' });

  it('picks the active PUT order config whose template has a TECHCOMPLETED root key', () => {
    expect(selectWorkOrderTechCompleteConfig([change, release, techComplete], 'DEV')?.id).toBe('teco');
  });

  it('ignores CHANGE/POST configs, inactive configs, other methods and other systems', () => {
    expect(selectWorkOrderTechCompleteConfig([change, release], 'DEV')).toBeUndefined();
    expect(selectWorkOrderTechCompleteConfig([config({ bodyTemplate: '{"TECHCOMPLETED":{"AUFNR":""}}', status: 'Inactive' })], 'DEV')).toBeUndefined();
    expect(selectWorkOrderTechCompleteConfig([config({ bodyTemplate: '{"TECHCOMPLETED":{"AUFNR":""}}', method: 'POST' })], 'DEV')).toBeUndefined();
    expect(selectWorkOrderTechCompleteConfig([config({ bodyTemplate: '{"TECHCOMPLETED":{"AUFNR":""}}', system: 'PRD' })], 'DEV')).toBeUndefined();
  });
});

describe('buildWorkOrderTechCompletePayload', () => {
  it('overlays the dynamic order number onto the configured template key, preserving casing', () => {
    const cfg = config({ bodyTemplate: '{"TECHCOMPLETED":{"AUFNR":"000000"}}' });
    expect(buildWorkOrderTechCompletePayload(cfg, ' 210000000201 ')).toEqual({ TECHCOMPLETED: { AUFNR: '210000000201' } });
  });

  it('matches the TECHCOMPLETED and AUFNR keys case-insensitively', () => {
    const cfg = config({ bodyTemplate: '{"techcompleted":{"aufnr":""}}' });
    expect(buildWorkOrderTechCompletePayload(cfg, '42')).toEqual({ techcompleted: { aufnr: '42' } });
  });

  it('rejects a missing order number or a template without TECHCOMPLETED.AUFNR', () => {
    const cfg = config({ bodyTemplate: '{"TECHCOMPLETED":{"AUFNR":""}}' });
    expect(() => buildWorkOrderTechCompletePayload(cfg, ' ')).toThrow('Select a Work Order');
    expect(() => buildWorkOrderTechCompletePayload(config({ bodyTemplate: '{"CHANGE":{"AUFNR":""}}' }), '42')).toThrow('TECHCOMPLETED.AUFNR');
  });
});

describe('getSapWorkOrderTechCompleteBusinessResult', () => {
  it('treats STATUS TRUE / NUMBER 200 as success with the verbatim MSGTXT', () => {
    const result = getSapWorkOrderTechCompleteBusinessResult(JSON.stringify([
      { MSGTXT: 'Order number 210000000201 TECHINCALLY COMPLETED', NUMBER: '200', STATUS: 'TRUE', STATUS1: 'TECO' },
    ]));
    expect(result.success).toBe(true);
    expect(result.failed).toBe(false);
    expect(result.message).toBe('Order number 210000000201 TECHINCALLY COMPLETED');
  });

  it('treats STATUS FALSE or a non-200 number as failure and keeps the SAP message', () => {
    const result = getSapWorkOrderTechCompleteBusinessResult([{ MSGTXT: 'Order 42 is locked', NUMBER: '500', STATUS: 'FALSE' }]);
    expect(result.success).toBe(false);
    expect(result.failed).toBe(true);
    expect(result.message).toBe('Order 42 is locked');
  });

  it('never invents success for an empty response', () => {
    const result = getSapWorkOrderTechCompleteBusinessResult('');
    expect(result.success).toBe(false);
    expect(result.message).toBe('');
  });

  it('unwraps a proxy envelope body', () => {
    const result = getSapWorkOrderTechCompleteBusinessResult({ body: JSON.stringify([{ MSGTXT: 'Technically completed', NUMBER: '200', STATUS: 'TRUE' }]) });
    expect(result.success).toBe(true);
    expect(result.message).toBe('Technically completed');
  });
});

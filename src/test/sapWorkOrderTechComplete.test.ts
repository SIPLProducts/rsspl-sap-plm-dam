import { describe, expect, it } from 'vitest';
import type { SapApiConfig } from '@/lib/sapConfig';
import {
  buildWorkOrderTechCompletePayload,
  getSapWorkOrderTechCompleteBusinessResult,
  selectWorkOrderTechCompleteConfig,
  type WorkOrderTechCompleteInput,
} from '@/lib/sapWorkOrderTechComplete';

const config = (overrides: Partial<SapApiConfig>): SapApiConfig => ({
  id: '1', name: 'Work Order Technical Completion', system: 'DEV', status: 'Active', method: 'PUT',
  endpointPath: '/dam/workorder/order', bodyTemplate: '', ...overrides,
} as SapApiConfig);

const input = (overrides: Partial<WorkOrderTechCompleteInput> = {}): WorkOrderTechCompleteInput => ({
  orderNumber: '210000000201',
  notificationNumber: '110000000009',
  reference: { refDate: '20261215', refTime: '144207' },
  ...overrides,
});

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
  it('sends the selected identifiers and confirmed reference values instead of template samples', () => {
    const cfg = config({ bodyTemplate: '{"TECHCOMPLETED":{"AUFNR":"000000","TECO_REF_DATE":"","TECO_REF_TIME":"","QMNUM":"110000000009"},"CLIENT":"300"}' });
    expect(buildWorkOrderTechCompletePayload(cfg, input({ orderNumber: ' 210000000201 ', notificationNumber: ' 110000000010 ' }))).toEqual({
      TECHCOMPLETED: { AUFNR: '210000000201', TECO_REF_DATE: '20261215', TECO_REF_TIME: '144207', QMNUM: '110000000010' },
      CLIENT: '300',
    });
  });

  it('adds required fields missing from an older configured template', () => {
    const cfg = config({ bodyTemplate: '{"TECHCOMPLETED":{"AUFNR":""}}' });
    expect(buildWorkOrderTechCompletePayload(cfg, input())).toEqual({
      TECHCOMPLETED: { AUFNR: '210000000201', TECO_REF_DATE: '20261215', TECO_REF_TIME: '144207', QMNUM: '110000000009' },
    });
  });

  it('matches all configured keys case-insensitively and preserves their casing', () => {
    const cfg = config({ bodyTemplate: '{"techcompleted":{"aufnr":"","teco_ref_date":"","teco_ref_time":"","qmnum":""}}' });
    expect(buildWorkOrderTechCompletePayload(cfg, input())).toEqual({
      techcompleted: { aufnr: '210000000201', teco_ref_date: '20261215', teco_ref_time: '144207', qmnum: '110000000009' },
    });
  });

  it('rejects missing identifiers or invalid reference values before a request can be built', () => {
    const cfg = config({ bodyTemplate: '{"TECHCOMPLETED":{"AUFNR":""}}' });
    expect(() => buildWorkOrderTechCompletePayload(cfg, input({ orderNumber: ' ' }))).toThrow('Select a Work Order');
    expect(() => buildWorkOrderTechCompletePayload(cfg, input({ notificationNumber: ' ' }))).toThrow('no Notification Number');
    expect(() => buildWorkOrderTechCompletePayload(cfg, input({ reference: { refDate: '2026-12-15', refTime: '144207' } }))).toThrow('valid Reference Date');
    expect(() => buildWorkOrderTechCompletePayload(cfg, input({ reference: { refDate: '20261215', refTime: '25:00:00' } }))).toThrow('valid Reference Date');
    expect(() => buildWorkOrderTechCompletePayload(config({ bodyTemplate: '{"CHANGE":{"AUFNR":""}}' }), input())).toThrow('TECHCOMPLETED.AUFNR');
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

import { describe, expect, it } from 'vitest';
import type { SapApiConfig } from '@/lib/sapConfig';
import {
  buildWorkOrderReleasePayload,
  getSapWorkOrderReleaseBusinessResult,
  selectWorkOrderReleaseConfig,
} from '@/lib/sapWorkOrderRelease';

const config = (overrides: Partial<SapApiConfig>): SapApiConfig => ({
  id: '1', name: 'Work Order Release', system: 'DEV', status: 'Active', method: 'POST',
  endpointPath: '/dam/workorder/order', bodyTemplate: '', ...overrides,
} as SapApiConfig);

describe('selectWorkOrderReleaseConfig', () => {
  const release = config({ id: 'rel', bodyTemplate: '{"release":{"aufnr":""}}' });
  const equipment = config({ id: 'eq', name: 'Equipment Fetch In Work Order', bodyTemplate: '{"AUTO":{"EQUNR":""}}' });
  const controlKey = config({ id: 'ck', bodyTemplate: '{"KEY":{"ARBPL":""}}' });

  it('picks the active POST order config whose template has a release root key', () => {
    expect(selectWorkOrderReleaseConfig([equipment, controlKey, release], 'DEV')?.id).toBe('rel');
  });

  it('ignores AUTO/KEY lookups, inactive configs, other methods and other systems', () => {
    expect(selectWorkOrderReleaseConfig([equipment, controlKey], 'DEV')).toBeUndefined();
    expect(selectWorkOrderReleaseConfig([config({ bodyTemplate: '{"release":{"aufnr":""}}', status: 'Inactive' })], 'DEV')).toBeUndefined();
    expect(selectWorkOrderReleaseConfig([config({ bodyTemplate: '{"release":{"aufnr":""}}', method: 'PUT' })], 'DEV')).toBeUndefined();
    expect(selectWorkOrderReleaseConfig([config({ bodyTemplate: '{"release":{"aufnr":""}}', system: 'PRD' })], 'DEV')).toBeUndefined();
  });
});

describe('buildWorkOrderReleasePayload', () => {
  it('overlays the dynamic order number onto the configured template key, preserving casing', () => {
    const cfg = config({ bodyTemplate: '{"release":{"aufnr":"000000"}}' });
    expect(buildWorkOrderReleasePayload(cfg, ' 230000000002 ')).toEqual({ release: { aufnr: '230000000002' } });
  });

  it('matches the release and aufnr keys case-insensitively', () => {
    const cfg = config({ bodyTemplate: '{"RELEASE":{"AUFNR":""}}' });
    expect(buildWorkOrderReleasePayload(cfg, '42')).toEqual({ RELEASE: { AUFNR: '42' } });
  });

  it('rejects a missing order number or a template without release.aufnr', () => {
    const cfg = config({ bodyTemplate: '{"release":{"aufnr":""}}' });
    expect(() => buildWorkOrderReleasePayload(cfg, ' ')).toThrow('Select a Work Order');
    expect(() => buildWorkOrderReleasePayload(config({ bodyTemplate: '{"AUTO":{"EQUNR":""}}' }), '42')).toThrow('release.aufnr');
  });
});

describe('getSapWorkOrderReleaseBusinessResult', () => {
  it('treats STATUS TRUE / NUMBER 200 as success with the verbatim MSGTXT', () => {
    const result = getSapWorkOrderReleaseBusinessResult(JSON.stringify([
      { MSGTXT: 'Order number 230000000002 Already released', NUMBER: '200', STATUS: 'TRUE', STATUS1: '' },
    ]));
    expect(result.success).toBe(true);
    expect(result.failed).toBe(false);
    expect(result.message).toBe('Order number 230000000002 Already released');
  });

  it('treats STATUS FALSE or a non-200 number as failure and keeps the SAP message', () => {
    const result = getSapWorkOrderReleaseBusinessResult([{ MSGTXT: 'Order 42 is locked', NUMBER: '500', STATUS: 'FALSE' }]);
    expect(result.success).toBe(false);
    expect(result.failed).toBe(true);
    expect(result.message).toBe('Order 42 is locked');
  });

  it('never invents success for an empty response', () => {
    const result = getSapWorkOrderReleaseBusinessResult('');
    expect(result.success).toBe(false);
    expect(result.message).toBe('');
  });

  it('unwraps a proxy envelope body', () => {
    const result = getSapWorkOrderReleaseBusinessResult({ body: JSON.stringify([{ MSGTXT: 'Released', NUMBER: '200', STATUS: 'TRUE' }]) });
    expect(result.success).toBe(true);
    expect(result.message).toBe('Released');
  });
});

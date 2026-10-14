import { describe, expect, it } from 'vitest';
import { buildWorkOrderControlKeyPayload, normalizeWorkOrderControlKeyResponse, selectWorkOrderControlKeyConfig } from '@/lib/sapWorkOrderControlKeyFetch';
import type { SapApiConfig } from '@/lib/sapConfig';
const config = { id: 'ck', name: 'Control Key Get In Work Order', method: 'POST', status: 'Active', system: '', bodyTemplate: '{"KEY":{"ARBPL":"sample"}}' } as SapApiConfig;
describe('Work Order Control Key lookup', () => {
  it('overlays only the entered Work Center', () => {
    expect(buildWorkOrderControlKeyPayload(config, ' 3750OP ')).toEqual({ KEY: { ARBPL: '3750OP' } });
    expect(buildWorkOrderControlKeyPayload({ ...config, bodyTemplate: '{"key":{"arbpl":"x","META":"k"}}' }, 'A')).toEqual({ key: { arbpl: 'A', META: 'k' } });
    expect(() => buildWorkOrderControlKeyPayload(config, '')).toThrow('Enter');
    expect(() => buildWorkOrderControlKeyPayload({ ...config, bodyTemplate: '{}' }, 'A')).toThrow('KEY.ARBPL');
  });
  it('normalizes responses and rejects errors', () => {
    expect(normalizeWorkOrderControlKeyResponse('[{"STEUS":"PM01"}]')).toEqual({ STEUS: 'PM01' });
    for (const body of ['', '[]', '[{"STATUS":"FALSE","MSGTXT":"bad"}]']) expect(() => normalizeWorkOrderControlKeyResponse(body)).toThrow();
  });
  it('isolates selection', () => {
    const others = [{ ...config, name: 'Equipment Fetch In Work Order' }, { ...config, method: 'GET' }, { ...config, system: 'QAS' }];
    expect(selectWorkOrderControlKeyConfig([config, ...others], 'DEV')).toBe(config);
    expect(() => selectWorkOrderControlKeyConfig(others, 'DEV')).toThrow('No active');
  });
});

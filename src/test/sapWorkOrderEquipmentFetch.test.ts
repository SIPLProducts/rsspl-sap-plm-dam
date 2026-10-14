import { describe, expect, it } from 'vitest';
import { buildWorkOrderEquipmentFetchPayload, normalizeWorkOrderEquipmentResponse, selectWorkOrderEquipmentConfig } from '@/lib/sapWorkOrderEquipmentFetch';
import type { SapApiConfig } from '@/lib/sapConfig';
const config = { id: 'equipment', name: 'Equipment Fetch In Work Order', method: 'POST', status: 'Active', system: '', bodyTemplate: '{"AUTO":{"EQUNR":"sample"}}' } as SapApiConfig;
describe('Work Order Equipment lookup', () => {
  it('overlays only the entered Equipment while retaining casing and metadata', () => {
    expect(buildWorkOrderEquipmentFetchPayload(config, ' 12345 ')).toEqual({ AUTO: { EQUNR: '12345' } });
    expect(buildWorkOrderEquipmentFetchPayload({ ...config, bodyTemplate: '{"auto":{"equnr":"sample","META":"keep"}}' }, '9')).toEqual({ auto: { equnr: '9', META: 'keep' } });
    expect(JSON.parse(config.bodyTemplate).AUTO.EQUNR).toBe('sample');
  });
  it('rejects blank or unsupported request templates', () => {
    expect(() => buildWorkOrderEquipmentFetchPayload(config, '')).toThrow('Enter');
    expect(() => buildWorkOrderEquipmentFetchPayload({ ...config, bodyTemplate: '{}' }, '9')).toThrow('AUTO.EQUNR');
  });
  it('normalizes returned fields without filling absent values', () => {
    expect(normalizeWorkOrderEquipmentResponse('[{"TPLNR":"FL","ARBPL":"WC","INGRP":"PG","IWERK":"PL","VAWRK":"WP"}]')).toEqual({ TPLNR: 'FL', ARBPL: 'WC', INGRP: 'PG', IWERK: 'PL', VAWRK: 'WP' });
    expect(normalizeWorkOrderEquipmentResponse({ d: { results: [{ tplnr: 'FL' }] } })).toEqual({ TPLNR: 'FL' });
  });
  it('rejects errors and missing data', () => {
    for (const body of ['', 'not json', '[]', '[{"STATUS":"FALSE","MSGTXT":"Invalid equipment"}]']) expect(() => normalizeWorkOrderEquipmentResponse(body)).toThrow();
  });
  it('isolates selection from other APIs and systems', () => {
    const others = [{ ...config, name: 'Equipment Fetch In Notification' }, { ...config, name: 'Create Work Order' }, { ...config, method: 'GET' }, { ...config, system: 'QAS' }];
    expect(selectWorkOrderEquipmentConfig([config, ...others], 'DEV')).toBe(config);
    expect(() => selectWorkOrderEquipmentConfig(others, 'DEV')).toThrow('No active');
    expect(() => selectWorkOrderEquipmentConfig([config, { ...config, id: 'duplicate' }], 'DEV')).toThrow('Multiple');
  });
});
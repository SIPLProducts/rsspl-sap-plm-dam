import { describe, it, expect } from 'vitest';
import { normalizeWorkOrderF4Options, findWorkOrderF4Config } from './sapWorkOrderF4';
import type { SapApiConfig } from './sapConfig';

describe('Work Order F4', () => {
  it('reads ilart value/label rows from the SAP reply', () => {
    const body = JSON.stringify({ ilart: [{ value: '001', label: 'Corrective Maintenance' }, { value: '002', label: 'Preventive Maintenance' }, { value: '001', label: 'dup' }] });
    expect(normalizeWorkOrderF4Options(body, 'ilart')).toEqual([{ value: '001', text: 'Corrective Maintenance' }, { value: '002', text: 'Preventive Maintenance' }]);
  });
  it('finds the API by address, not by name', () => {
    const cfg = { name: 'Anything', status: 'Active', method: 'GET', endpointPath: '/dam/f4_help_funct/f4?sap-client=300' } as SapApiConfig;
    expect(findWorkOrderF4Config([{ ...cfg, method: 'POST' }, cfg])).toBe(cfg);
  });
});

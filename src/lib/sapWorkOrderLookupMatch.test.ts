import { describe, expect, it } from 'vitest';
import { isWorkOrderLookupApi } from './sapWorkOrderLookup';

describe('isWorkOrderLookupApi', () => {
  it('recognises the GET /dam/workorder/order API named "Work Order Ftech"', () => {
    expect(isWorkOrderLookupApi({ name: 'Work Order Ftech', endpointPath: '/dam/workorder/order?sap-client=300', method: 'GET' })).toBe(true);
  });

  it('excludes Create and Change Work Order APIs', () => {
    expect(isWorkOrderLookupApi({ name: 'Create Work Order', endpointPath: '/dam/workorder/order?sap-client=300', method: 'GET' })).toBe(false);
    expect(isWorkOrderLookupApi({ name: 'Change Work Order', endpointPath: '/dam/workorder/order?sap-client=300', method: 'GET' })).toBe(false);
  });

  it('excludes write APIs sharing the same address (Release POST, Technical Completion PUT)', () => {
    expect(isWorkOrderLookupApi({ name: 'Work Order Release', endpointPath: '/dam/workorder/order?sap-client=300', method: 'POST' })).toBe(false);
    expect(isWorkOrderLookupApi({ name: 'Technical Completion', endpointPath: '/dam/workorder/order?sap-client=300', method: 'PUT' })).toBe(false);
  });
});

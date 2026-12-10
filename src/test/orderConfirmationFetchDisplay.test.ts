import { describe, it, expect } from 'vitest';
import { buildFetchDisplayOverview } from '@/lib/orderConfirmationDisplay';
import { buildFetchDisplayPayload, pickFetchDisplayConfig, pickMassFetchConfig } from '@/lib/sapOrderConfirmation';

const body = { action: 'FETCH_DISPLAY', order: '210000000340', orderDescription: 'Maintenance Test123', confirmations: [
  { operation: '0010', description: 'ISOLATE AND REPLACE BEARING2', work: 240.0, earliestStartDate: '2026-11-28', postingDate: '0000-00-00', confirmationNo: '' },
  { operation: '', confirmationNo: '136298', confirmationCounter: '1', finalConfirmation: 'X', reversed: '', postingDate: '2026-12-01', workCenter: '3750EL', actualWork: 240.0, unit: 'H', recordType: 'I40', work: 0 },
  { operation: '', confirmationNo: '136298', confirmationCounter: '1', reversed: 'X', cancellationCounter: 1, postingDate: '2026-12-01' },
] };

describe('FETCH_DISPLAY', () => {
  it('groups confirmations under their operation', () => {
    const o = buildFetchDisplayOverview(body)!;
    expect(o.orderText).toBe('Maintenance Test123');
    expect(o.operations).toHaveLength(1);
    expect(o.operations[0].work).toBe('240.0');
    expect(o.operations[0].lines).toHaveLength(2);
    expect(o.operations[0].lines[0]).toMatchObject({ rueck: '136298', rmzhl: '1', workCenter: '3750EL', type: 'I40', finalConf: true, clearRes: false, work: '' });
    expect(o.operations[0].lines[1].clearRes).toBe(true);
  });
  it('sends the required payload', () => {
    expect(buildFetchDisplayPayload({ bodyTemplate: '{"ACTION":"FETCH_DISPLAY","ORDER":"1","CANCEL":""}' } as any, ' 210000000340 '))
      .toEqual({ ACTION: 'FETCH_DISPLAY', ORDER: '210000000340', CANCEL: '' });
  });
  it('picks the PUT config and Mass Fetch never takes it', () => {
    const c = { status: 'Active', method: 'PUT', endpointPath: '/dam/iw41/confirmation?sap-client=300', name: 'Display Order Confirmation', bodyTemplate: '{"ACTION":"FETCH_DISPLAY"}' } as any;
    expect(pickFetchDisplayConfig([c])).toBe(c);
    expect(pickMassFetchConfig([c])).toBeUndefined();
  });
});

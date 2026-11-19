import { describe, it, expect, vi } from 'vitest';
import { callSapViaProxy } from './sapConfig';

describe('Mass Confirmation test send', () => {
  it('forwards ACTION, ORDER and CONFIRMATIONS unchanged', async () => {
    const sent: any[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_u: string, init: any) => {
      sent.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ status: 200, headers: { 'x-csrf-token': 't' }, body: '[]' }), { status: 200 });
    }));
    const body = { ACTION: 'MASS_CREATE', ORDER: '210000000315', CONFIRMATIONS: [{ OPERATION: '0010', CONFIRMATION_INPUT: { ACTUAL_WORK: '2.000' } }] };
    await callSapViaProxy({ id: 'x', name: 'Mass Confirmations (Create) In Order Confirmation', baseUrl: 'http://h', endpointPath: '/dam/iw41/confirmation', method: 'POST', status: 'Active' } as any, body);
    const write = sent.find(p => p.method === 'POST');
    expect(write.body).toEqual(body);
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SapApiConfig } from '@/lib/sapConfig';
import { buildRlDisplayPayload, fetchRgpRecord, fetchRgpRecords } from '@/lib/sapRgpChange';
import { REQUISITION_LETTER_CONFIGS } from '@/lib/sapRequisitionLetterConfigs';

const mocks = vi.hoisted(() => ({ session: vi.fn(), send: vi.fn() }));
vi.mock('@/lib/sapLogin', () => ({ getSapSession: mocks.session }));
vi.mock('@/lib/sapConfig', () => ({
  callSapViaProxy: mocks.send, loadSapConfigs: () => [],
  resolveConfig: (config: SapApiConfig) => ({ ...config, username: 'CONNECTION_USER' }),
}));

const config = { id: 'rl-display', method: 'GET', endpointPath: '/dam_form_apis/req_letter/rgp?sap-client=300', bodyTemplate: '{"WEB_USER":"sample"}' } as SapApiConfig;
beforeEach(() => {
  vi.clearAllMocks();
  mocks.session.mockReturnValue({ user: '2001' });
  mocks.send.mockResolvedValue({ status: 200, body: JSON.stringify([
    { RL_NO: '1000000022', GP_TYPE: 'RGP', STATUS: 'PENDING', ITEMS: [] },
    { RL_NO: '3000000004', GP_TYPE: 'NRGP', STATUS: 'REJECTED', ITEMS: [] },
  ]) });
});

describe('Requisition Letter user-scoped GET', () => {
  it('sends exactly WEB_USER=2001 from the current session, not template samples', () => {
    expect(buildRlDisplayPayload(config)).toEqual({ WEB_USER: '2001' });
  });
  it('supports existing bodyless settings and reads the current user each time', () => {
    expect(buildRlDisplayPayload({ ...config, bodyTemplate: '' })).toEqual({ WEB_USER: '2001' });
    mocks.session.mockReturnValue({ user: '2002' });
    expect(buildRlDisplayPayload(config)).toEqual({ WEB_USER: '2002' });
  });
  it('without a SAP session uses the connection user, same as Create', () => {
    mocks.session.mockReturnValue(null);
    expect(buildRlDisplayPayload({ ...config, bodyTemplate: '{"WEB_USER":"2001"}' })).toEqual({ WEB_USER: 'CONNECTION_USER' });
    expect(buildRlDisplayPayload({ ...config, bodyTemplate: '' })).toEqual({ WEB_USER: 'CONNECTION_USER' });
  });
  it.each(['RGP', 'NRGP'] as const)('forwards the JSON GET body for %s lists and exact-record reads', async type => {
    const number = type === 'RGP' ? '1000000022' : '3000000004';
    expect((await fetchRgpRecords(config, type)).map(r => r.rlNo)).toEqual([number]);
    expect((await fetchRgpRecord(config, number, type))?.rlNo).toBe(number);
    expect(mocks.send).toHaveBeenCalledTimes(2);
    for (const args of mocks.send.mock.calls) expect(args).toEqual([config, { WEB_USER: '2001' }, { fetchCsrfOnRead: false }]);
  });
  it('seeds the supplied GET request body', () => {
    const display = REQUISITION_LETTER_CONFIGS.find(c => c.name === 'RL Display');
    expect(JSON.parse(display?.bodyTemplate || '{}')).toEqual({ WEB_USER: '2001' });
  });
});
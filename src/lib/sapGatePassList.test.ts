import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildGatePassListBody, fetchGatePassList, findGatePassListConfig, gatePassHistory, parseGatePassList } from './sapGatePassList';
import { parseGatePassReply } from './sapGatePass';
import type { SapApiConfig } from './sapConfig';

const mocks = vi.hoisted(() => ({ call: vi.fn(), user: vi.fn(() => '2002') }));
vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: mocks.call, getActiveSapSystem: () => 'QAS', loadSapConfigs: () => [], resolveConfig: (c: unknown) => c }));
vi.mock('@/lib/sapLogin', () => ({ getSapSession: () => ({ user: mocks.user() }) }));
const config = { id: 'read', name: 'Gate Pass RGP Display', method: 'POST', endpointPath: '/dam_form_apis/rgp/gatepass', status: 'Active', username: 'OTHER' } as SapApiConfig;
const sample = {
  rlNo: '1000000020', gpNo: '4000000004', gpType: 'RGP', gpStatus: 'REJECTED', gpLevel: 3,
  plant: '3750', plantName: 'Hyd. MSW Energy Sol. Pvt. Ltd', department: 'ELECTRICAL DEPARTMENT', passDate: '2026-12-03',
  mntnceOrder: '210000000001', purchaseOrder: '4000000000', purpose: 'Repair', sendAddress: '', returnDate: '0000-00-00',
  vehicleNo: 'TS12AB1234', reqName: 'Creator', reqDate: '2026-12-03', hodName: 'HOD', hodDate: '2026-12-03', hodRemarks: '', status: 'APPROVED',
  items: [{ itemNo: 1, matCode: '000000000100000219', matDesc: 'Beam ISMB MS 200X100 mm IS:2062', uom: 'TO', qty: 100000, remarks: '' }],
  approvals: { storeIncharge: { name: 'Store Incharge', status: 'APPROVED' }, plantScmHead: { name: 'Plant SCM Head', status: 'APPROVED' }, plantHead: { name: 'Plant Head', status: 'REJECTED' } },
};
beforeEach(() => { vi.clearAllMocks(); });
describe('user-scoped Gate Pass GET', () => {
  it('sends exactly USERID=2002 and no action or number', () => {
    expect(buildGatePassListBody('2002')).toEqual({ USERID: '2002' });
  });
  it('maps the supplied nested list record without confusing HOD and Gate Pass status', () => {
    const records = parseGatePassList([sample], 'RGP');
    expect(records).toHaveLength(1);
    const record = records[0];
    expect(record.header).toMatchObject({ gpNo: '4000000004', rlNo: '1000000020', gpStatus: 'REJECTED', status: 'APPROVED', gpLevel: '3', order: '210000000001', returnDate: '' });
    expect(record.items[0]).toMatchObject({ itemNo: '1', code: '000000000100000219', qty: '100000', desc: 'Beam ISMB MS 200X100 mm IS:2062' });
    expect(gatePassHistory(record)).toEqual({
      'store-incharge': { decision: 'approved', name: 'Store Incharge', date: '' },
      'plant-scm-head': { decision: 'approved', name: 'Plant SCM Head', date: '' },
      'plant-head': { decision: 'rejected', name: 'Plant Head', date: '' },
    });
  });
  it('keeps RGP and NRGP replies isolated and excludes missing types', () => {
    const list = [sample, { ...sample, gpNo: '5000000001', gpType: 'NRGP' }, { ...sample, gpType: '' }];
    expect(parseGatePassList(list, 'RGP').map(r => r.header.gpNo)).toEqual(['4000000004']);
    expect(parseGatePassList(list, 'NRGP').map(r => r.header.gpNo)).toEqual(['5000000001']);
  });
  it('honors REVOKED and WAITING as pending even when the overall status differs', () => {
    const [record] = parseGatePassList([{ ...sample, approvals: { storeIncharge: { name: 'Store Incharge', status: 'REVOKED' }, plantScmHead: { status: 'WAITING' }, plantHead: { status: 'WAITING' } } }], 'RGP');
    expect(Object.values(gatePassHistory(record)).map(h => h.decision)).toEqual(['pending', 'pending', 'pending']);
  });
  it('includes letter-only records on Display while preserving type isolation and approval lists', () => {
    const list = [
      { ...sample, gpNo: '', rlNo: '1000000028', gpStatus: '', status: 'PENDING' },
      { ...sample, gpNo: '', rlNo: '3000000004', gpType: 'NRGP', gpStatus: '', status: 'APPROVED' },
      { ...sample, gpNo: '', rlNo: '' },
    ];
    expect(parseGatePassList(list, 'RGP', true).map(r => r.header.rlNo)).toEqual(['1000000028']);
    expect(parseGatePassList(list, 'NRGP', true).map(r => r.header.rlNo)).toEqual(['3000000004']);
    expect(parseGatePassList(list, 'RGP')).toEqual([]);
    expect(parseGatePassList(list, 'NRGP')).toEqual([]);
  });
  it('handles empty and error replies without synthesizing documents or relaxing writes', () => {
    expect(parseGatePassList([], 'RGP')).toEqual([]);
    expect(() => parseGatePassList({ message: 'Not authorized' }, 'RGP')).toThrow('Not authorized');
    expect(parseGatePassReply({ success: false, header: sample }, 'RGP').ok).toBe(false);
  });
  it('uses GET without changing the existing action configuration or crossing pass types', () => {
    expect(findGatePassListConfig('RGP', [config])?.method).toBe('GET');
    expect(config.method).toBe('POST');
    expect(findGatePassListConfig('NRGP', [config])).toBeNull();
    expect(findGatePassListConfig('RGP', [{ ...config, method: 'GET', system: 'PRD' }])).toBeNull();
  });
  it('coalesces concurrent intended reads and forwards JSON GET without CSRF', async () => {
    mocks.call.mockResolvedValue({ status: 200, body: [sample] });
    const [a, b] = await Promise.all([fetchGatePassList(config, 'RGP'), fetchGatePassList(config, 'RGP')]);
    expect(a).toEqual(b);
    expect(mocks.call).toHaveBeenCalledTimes(1);
    expect(mocks.call).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET' }), { USERID: '2002' }, { fetchCsrfOnRead: false });
    await fetchGatePassList(config, 'RGP');
    expect(mocks.call).toHaveBeenCalledTimes(2);
  });
  it('does not reuse a Display list for an approval read with the same connection', async () => {
    mocks.call.mockResolvedValue({ status: 200, body: [{ ...sample, gpNo: '', rlNo: '1000000028' }] });
    const [display, approval] = await Promise.all([fetchGatePassList(config, 'RGP', true), fetchGatePassList(config, 'RGP')]);
    expect(display.map(r => r.header.rlNo)).toEqual(['1000000028']);
    expect(approval).toEqual([]);
    expect(mocks.call).toHaveBeenCalledTimes(2);
    expect(mocks.call).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET' }), { USERID: '2002' }, { fetchCsrfOnRead: false });
  });
});
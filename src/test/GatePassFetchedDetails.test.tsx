import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import GatePassScreen from '@/pages/GatePassScreen';
import { parseGatePassList } from '@/lib/sapGatePassList';
import { parseGatePassReply } from '@/lib/sapGatePass';

const { call } = vi.hoisted(() => ({ call: vi.fn() }));
vi.mock('@/lib/sapGatePass', async original => ({ ...await original<object>(), callGatePass: call }));
vi.mock('@/lib/sapConfig', async original => ({ ...await original<object>(), fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}) }));
vi.mock('@/lib/gatePass', async original => ({ ...await original<object>(), findGatePassConfig: () => ({ id: 'test' }) }));
vi.mock('@/lib/sapGatePassList', async original => ({
  ...await original<object>(), findGatePassListConfig: () => ({ id: 'test' }),
  fetchGatePassList: async (_config: unknown, kind: 'RGP' | 'NRGP') => parseGatePassList([{
    gpNo: '4000000008', gpType: kind, rlNo: '1000000030', sendAddress: '', returnDate: '0000-00-00',
    gpStatus: 'PENDING', gpLevel: 2,
    approvals: { storeIncharge: { name: '2000', status: 'APPROVED' } },
  }], kind),
}));

const detail = (kind: 'RGP' | 'NRGP', gpNo = '4000000008') => parseGatePassReply({
  success: true, message: 'Gate Pass fetched successfully',
  header: { gpNo, gpType: kind, rlNo: '1000000030', sendAddress: 'Hyderabad', returnDate: '2026-12-17',
    gpStatus: 'PENDING', gpLevel: 2, plant: '3750', passDate: '2026-12-15', reqName: '2000', preparedBy: 'Engineer/Officer' },
  items: [{ itemNo: 1, matCode: '100000016', matDesc: 'Steel Re-bar TMT 08 mm Gr. Fe 500', uom: 'TO', qty: 10 }], approvals: [],
}, kind);

beforeEach(() => { call.mockReset(); call.mockImplementation(async (_config, kind) => detail(kind)); });
afterEach(cleanup);

const open = async (type: string, tab: string) => {
  render(<MemoryRouter initialEntries={[`/gate-pass/${type}/${tab}`]}><Routes><Route path="/gate-pass/:type/:tab" element={<GatePassScreen />} /></Routes></MemoryRouter>);
  await screen.findByRole('button', { name: 'View' });
};

describe('Gate Pass complete detail lookup', () => {
  for (const [type, kind] of [['returnable', 'RGP'], ['non-returnable', 'NRGP']] as const) {
    for (const tab of ['create', 'change']) {
      it(`${kind} ${tab} maps Prepared By from SAP rather than requester ID`, async () => {
        render(<MemoryRouter initialEntries={[`/gate-pass/${type}/${tab}`]}><Routes><Route path="/gate-pass/:type/:tab" element={<GatePassScreen />} /></Routes></MemoryRouter>);
        fireEvent.change(screen.getByLabelText(/Gate Pass.*No\./), { target: { value: tab === 'create' ? '1000000030' : '4000000008' } });
        fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
        expect(await screen.findByDisplayValue('Engineer/Officer')).toBeDisabled();
        expect(screen.queryByDisplayValue('2000')).not.toBeInTheDocument();
        if (tab === 'create') expect(screen.getByText('Prepared By: Engineer/Officer')).toBeInTheDocument();
        expect(call).toHaveBeenCalledExactlyOnceWith({ id: 'test' }, kind, tab === 'create' ? 'FETCH_RL' : 'FETCH_GP', tab === 'create' ? '1000000030' : '4000000008', undefined, undefined);
      });
    }
    for (const tab of ['display', 'store-incharge', 'plant-scm-head', 'plant-head']) {
      for (const action of ['View', 'Continue']) {
        it(`${kind} ${tab} ${action} fetches complete details, not the blank list header`, async () => {
          await open(type, tab);
          if (action === 'Continue') fireEvent.change(screen.getByLabelText(/Gate Pass No\./), { target: { value: '4000000008' } });
          fireEvent.click(screen.getByRole('button', { name: action }));
          expect(await screen.findByDisplayValue('Hyderabad')).toBeDisabled();
          expect(screen.getByDisplayValue('Engineer/Officer')).toBeDisabled();
          expect(screen.queryByDisplayValue('2000')).not.toBeInTheDocument();
          expect(screen.getByDisplayValue('100000016')).toBeDisabled();
          const date = document.querySelector('input[value="2026-12-17"]');
          if (kind === 'RGP') expect(date).toHaveValue('2026-12-17');
          else expect(date).toBeNull();
          expect(call).toHaveBeenCalledExactlyOnceWith({ id: 'test' }, kind, 'FETCH_GP', '4000000008', undefined, undefined);
          expect(screen.getAllByText('Name: 2000').length).toBeGreaterThan(0);
        });
      }
    }
  }
  it('does not fetch a number absent from the user-scoped list', async () => {
    await open('returnable', 'display');
    fireEvent.change(screen.getByLabelText(/Gate Pass No\./), { target: { value: '4000000099' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByText('Gate Pass not found: 4000000099');
    expect(call).not.toHaveBeenCalled();
  });
  for (const status of ['', 'REJECTED']) {
    it(`retains explicit list decisions unless detail supplies status ${status}`, async () => {
      const result = detail('RGP');
      if (!result.ok) throw new Error(result.message);
      call.mockResolvedValue({ ...result, header: { ...result.header, gpLevel: '1' },
        approvals: [{ level: '1', code: 'S1', desc: 'Store Incharge', approver: '2000', approverName: '', date: '', status }] });
      await open('returnable', 'store-incharge');
      fireEvent.click(screen.getByRole('button', { name: 'View' }));
      await screen.findByDisplayValue('Hyderabad');
      expect(screen.getByText(status ? 'Rejected' : 'Approved')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Approve$/ })).toBeDisabled();
    });
  }
  for (const result of [{ ok: false, message: 'Not authorized' }, detail('RGP', '4000000099'), detail('NRGP')]) {
    it(`blocks failed or mismatched GP details ${JSON.stringify(result)}`, async () => {
      call.mockResolvedValue(result);
      await open('returnable', 'display');
      fireEvent.click(screen.getByRole('button', { name: 'View' }));
      await waitFor(() => expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled());
      expect(screen.queryByDisplayValue('Hyderabad')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Print' })).toBeDisabled();
      expect(screen.getByText(result.ok ? 'SAP returned a different gate pass. Please fetch again.' : result.message)).toBeInTheDocument();
    });
  }
});
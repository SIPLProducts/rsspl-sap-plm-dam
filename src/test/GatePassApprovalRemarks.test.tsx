import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import GatePassScreen from '@/pages/GatePassScreen';
import { parseGatePassList } from '@/lib/sapGatePassList';
import { parseGatePassReply } from '@/lib/sapGatePass';

const { call, confirm } = vi.hoisted(() => ({ call: vi.fn(), confirm: vi.fn() }));
vi.mock('sweetalert2', () => ({ default: { fire: confirm } }));
vi.mock('@/lib/sapConfig', async original => ({ ...await original<object>(), fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}) }));
vi.mock('@/lib/gatePass', async original => ({ ...await original<object>(), findGatePassConfig: () => ({ id: 'test' }) }));
vi.mock('@/lib/sapGatePass', async original => ({ ...await original<object>(), callGatePass: call }));
vi.mock('@/lib/sapGatePassList', async original => ({
  ...await original<object>(), findGatePassListConfig: () => ({ id: 'test' }),
  fetchGatePassList: async (_config: unknown, kind: 'RGP' | 'NRGP') => parseGatePassList([{
    gpNo: '4000000004', gpType: kind, rlNo: '1000000020', plant: '3750',
    items: [{ itemNo: '20', matCode: '100000219', matDesc: 'Motor', uom: 'EA', qty: '2', remarks: 'Original' }],
  }], kind),
}));

beforeEach(() => { vi.clearAllMocks(); confirm.mockResolvedValue({ isConfirmed: true }); });
afterEach(cleanup);

describe('Gate Pass approval item remarks', () => {
  for (const [type, kind] of [['returnable', 'RGP'], ['non-returnable', 'NRGP']] as const) {
    for (const stage of ['store-incharge', 'plant-scm-head', 'plant-head']) {
      it(`${type} ${stage} edits and saves only remarks with the existing item identity`, async () => {
        call.mockImplementation(async (_config, passKind, _action, no, items) => parseGatePassReply({
          success: 'true', message: 'Remarks saved',
          header: { gpNo: no, gpType: passKind, rlNo: '1000000020', plant: '3750' },
          items: [{ itemNo: items?.[0]?.itemNo ?? '20', matCode: '100000219', matDesc: 'Motor', uom: 'EA', qty: '2', remarks: items?.[0]?.remarks ?? 'Original' }], approvals: [],
        }, passKind));
        render(<MemoryRouter initialEntries={[`/gate-pass/${type}/${stage}`]}><Routes><Route path="/gate-pass/:type/:tab" element={<GatePassScreen />} /></Routes></MemoryRouter>);
        fireEvent.click(await screen.findByRole('button', { name: 'View' }));
        expect(await screen.findByDisplayValue('100000219')).toBeDisabled();
        expect(screen.getByDisplayValue('Motor')).toBeDisabled();
        expect(screen.getByDisplayValue('3750')).toBeDisabled();
        expect(screen.getByDisplayValue('2')).toBeDisabled();
        const remarks = screen.getByDisplayValue('Original');
        expect(remarks).toBeEnabled();
        fireEvent.change(remarks, { target: { value: 'Checked by approver' } });
        fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
        await waitFor(() => expect(call).toHaveBeenLastCalledWith(
          { id: 'test' }, kind, 'UPDATE_GP_REMARKS', '4000000004', [{ itemNo: '20', remarks: 'Checked by approver' }], undefined,
        ));
        await waitFor(() => expect(screen.getByDisplayValue('Checked by approver')).toBeEnabled());
        await waitFor(() => expect(confirm).toHaveBeenLastCalledWith({ icon: 'success', text: 'Remarks saved' }));
      });
    }
  }
});
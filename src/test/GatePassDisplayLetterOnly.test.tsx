import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import GatePassScreen from '@/pages/GatePassScreen';
import { parseGatePassList } from '@/lib/sapGatePassList';

vi.mock('@/lib/sapConfig', async original => ({ ...await original<object>(), fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}) }));
vi.mock('@/lib/gatePass', async original => ({ ...await original<object>(), findGatePassConfig: () => ({ id: 'test' }) }));
vi.mock('@/lib/sapGatePassList', async original => ({
  ...await original<object>(), findGatePassListConfig: () => ({ id: 'test' }),
  fetchGatePassList: async (_config: unknown, kind: 'RGP' | 'NRGP', includeLetterOnly: boolean) => parseGatePassList([
    { gpNo: '', gpType: 'RGP', rlNo: '1000000028', status: 'PENDING', plant: '3750', items: [{ itemNo: '1', matDesc: 'Motor RGP', equipmentNo: '100000001', materialType: 'NEW' }] },
    { gpNo: '', gpType: 'NRGP', rlNo: '3000000004', status: 'APPROVED', plant: '3750', items: [{ itemNo: '1', matDesc: 'Motor NRGP', equipmentNo: '100000002', materialType: 'REPAIRED' }] },
  ], kind, includeLetterOnly),
}));

afterEach(cleanup);
describe('Gate Pass Display without a generated GP number', () => {
  for (const [type, letter, equipment] of [['returnable', '1000000028', '100000001'], ['non-returnable', '3000000004', '100000002']]) {
    for (const action of ['View', 'Continue']) {
      it(`${type} opens letter ${letter} using ${action} without enabling Print`, async () => {
        render(<MemoryRouter initialEntries={[`/gate-pass/${type}/display`]}><Routes><Route path="/gate-pass/:type/:tab" element={<GatePassScreen />} /></Routes></MemoryRouter>);
        await screen.findByText(letter);
        expect(screen.queryByText(type === 'returnable' ? '3000000004' : '1000000028')).not.toBeInTheDocument();
        if (action === 'Continue') fireEvent.change(screen.getByLabelText(/Gate Pass No\./), { target: { value: letter } });
        fireEvent.click(screen.getByRole('button', { name: action }));
        expect(await screen.findByLabelText('Equipment No. row 1')).toHaveValue(equipment);
        expect(screen.getByLabelText('Equipment No. row 1')).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Print' })).toBeDisabled();
      });
    }
  }
});
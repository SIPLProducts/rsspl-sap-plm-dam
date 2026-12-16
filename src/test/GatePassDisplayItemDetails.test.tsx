import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import GatePassScreen from '@/pages/GatePassScreen';
import { parseGatePassReply } from '@/lib/sapGatePass';
import { parseGatePassList } from '@/lib/sapGatePassList';

vi.mock('@/lib/sapConfig', async original => ({ ...await original<object>(), fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}) }));
vi.mock('@/lib/gatePass', async original => ({ ...await original<object>(), findGatePassConfig: () => ({ id: 'test' }) }));
vi.mock('@/lib/sapGatePassList', async original => ({
  ...await original<object>(), findGatePassListConfig: () => ({ id: 'test' }),
  fetchGatePassList: async (_config: unknown, kind: 'RGP' | 'NRGP') => parseGatePassList([{
    gpNo: '4000000004', gpType: kind, rlNo: '1000000020', plant: '3750', passDate: '2026-12-10',
    items: [{ itemNo: '1', matDesc: 'Motor', uom: 'EA', qty: '2', equipmentNo: '10000136', materialType: 'DEFECTIVE' }],
  }], kind),
}));

vi.mock('@/lib/sapGatePass', async original => ({ ...await original<object>(),
  callGatePass: async (_config: unknown, kind: 'RGP' | 'NRGP', _action: string, no: string) => parseGatePassReply({
    success: true, header: { gpNo: no, gpType: kind, rlNo: '1000000020', plant: '3750' },
    items: [{ itemNo: '1', matDesc: 'Motor', uom: 'EA', qty: '2', equipmentNo: '10000136', materialType: 'DEFECTIVE' }],
  }, kind),
}));
afterEach(cleanup);
describe('Gate Pass Display item data', () => {
  for (const type of ['returnable', 'non-returnable']) {
    it(`${type} retains the selected SAP item's equipment and material type in read-only details`, async () => {
      render(<MemoryRouter initialEntries={[`/gate-pass/${type}/display`]}><Routes><Route path="/gate-pass/:type/:tab" element={<GatePassScreen />} /></Routes></MemoryRouter>);
      fireEvent.click(await screen.findByRole('button', { name: 'View' }));
      expect(await screen.findByLabelText('Equipment No. row 1')).toHaveValue('10000136');
      expect(screen.getByLabelText('Material Type row 1')).toHaveValue('DEFECTIVE');
      expect(screen.getByLabelText('Equipment No. row 1')).toBeDisabled();
      expect(screen.getByLabelText('Material Type row 1')).toBeDisabled();
    });
  }
});
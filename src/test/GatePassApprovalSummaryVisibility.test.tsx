import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import GatePassScreen from '@/pages/GatePassScreen';
import { parseGatePassList } from '@/lib/sapGatePassList';

const { confirm } = vi.hoisted(() => ({ confirm: vi.fn() }));
vi.mock('sweetalert2', () => ({ default: { fire: confirm } }));
vi.mock('@/lib/sapConfig', async original => ({ ...await original<object>(), fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}) }));
vi.mock('@/lib/gatePass', async original => ({ ...await original<object>(), findGatePassConfig: () => ({ id: 'test' }) }));
vi.mock('@/lib/sapGatePassList', async original => ({
  ...await original<object>(), findGatePassListConfig: () => ({ id: 'test' }),
  fetchGatePassList: async (_config: unknown, kind: 'RGP' | 'NRGP') => parseGatePassList([{
    gpNo: '4000000004', gpType: kind, rlNo: '1000000020', plant: '3750', gpLevel: 2,
    items: [{ itemNo: '20', matCode: '100000219', matDesc: 'Motor', uom: 'EA', qty: '2', remarks: 'Original' }],
    approvals: {
      storeIncharge: { name: '2000', status: 'APPROVED' },
      plantScmHead: { name: '2000', status: 'PENDING' },
      plantHead: { name: '2000', status: 'PENDING' },
    },
  }], kind),
}));

beforeEach(() => { vi.clearAllMocks(); confirm.mockResolvedValue({ isConfirmed: true }); });
afterEach(cleanup);

/** The SAP approval summary table (Level / Code / Description / Approver) rendered by GatePassForm. */
const approvalSummaryHeaders = () => screen.queryAllByRole('columnheader', { name: /^(Level|Code|Description|Approver)$/ });

const openDocument = async (path: string) => {
  render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/gate-pass/:type/:tab" element={<GatePassScreen />} /></Routes></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'View' }));
  // The material row proves the document actually loaded before asserting on the summary table.
  await waitFor(() => expect(screen.getByDisplayValue('100000219')).toBeInTheDocument());
};

describe('Gate Pass approval summary table visibility', () => {
  for (const [type, kind] of [['returnable', 'RGP'], ['non-returnable', 'NRGP']] as const) {
    for (const stage of ['store-incharge', 'plant-scm-head', 'plant-head']) {
      it(`${type} ${kind} ${stage} does not show the approval summary table`, async () => {
        await openDocument(`/gate-pass/${type}/${stage}`);
        expect(approvalSummaryHeaders()).toHaveLength(0);
      });
    }

    it(`${type} ${kind} display still shows the approval summary table`, async () => {
      await openDocument(`/gate-pass/${type}/display`);
      expect(approvalSummaryHeaders().map(h => h.textContent)).toEqual(['Level', 'Code', 'Description', 'Approver']);
    });
  }
});

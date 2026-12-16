import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import GatePassScreen from '@/pages/GatePassScreen';
import { parseGatePassReply } from '@/lib/sapGatePass';
import { parseGatePassList } from '@/lib/sapGatePassList';

const { confirm, call } = vi.hoisted(() => ({ confirm: vi.fn(), call: vi.fn() }));
vi.mock('sweetalert2', () => ({ default: { fire: confirm } }));
vi.mock('@/lib/sapGatePass', async original => ({ ...await original<object>(), callGatePass: call }));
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

beforeEach(() => {
  vi.clearAllMocks(); confirm.mockResolvedValue({ isConfirmed: true });
  call.mockImplementation(async (_config, kind, _action, no) => parseGatePassReply({
    success: true, header: { gpNo: no, gpType: kind, rlNo: '1000000020', plant: '3750' },
    items: [{ itemNo: '20', matCode: '100000219', matDesc: 'Motor', uom: 'EA', qty: '2' }],
    approvals: [{ relLevel: '1', relCode: 'S1', relDesc: 'Store Incharge', approver: '2000' }],
  }, kind));
});
afterEach(cleanup);

/** The SAP approval summary table (Level / Code / Description / Approver) rendered by GatePassForm. */
const approvalSummaryHeaders = () => screen.queryAllByRole('columnheader', { name: /^(Level|Code|Description|Approver)$/ });

const openDocument = async (path: string) => {
  render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/gate-pass/:type/:tab" element={<GatePassScreen />} /></Routes></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'View' }));
  // The material row proves the document actually loaded before asserting on the summary table.
  await waitFor(() => expect(screen.getByDisplayValue('100000219')).toBeInTheDocument());
};

/** Screens without a Gate Pass list (Change) load the document through the number box. */
const openByLookup = async (path: string) => {
  render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/gate-pass/:type/:tab" element={<GatePassScreen />} /></Routes></MemoryRouter>);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '4000000004' } });
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await waitFor(() => expect(screen.getByDisplayValue('100000219')).toBeInTheDocument());
};

describe('Gate Pass approval summary table visibility', () => {
  for (const [type, kind] of [['returnable', 'RGP'], ['non-returnable', 'NRGP']] as const) {
    it(`${type} ${kind} creator never shows the summary before or after generation`, async () => {
      const { parseGatePassReply } = await import('@/lib/sapGatePass');
      call.mockImplementation(async (_config, passKind, action) => parseGatePassReply({
        success: 'true', message: action === 'GENERATE_GP' ? 'Generated' : 'Loaded',
        header: { gpType: passKind, rlNo: '1000000020', gpNo: action === 'GENERATE_GP' ? '4000000004' : '', gpStatus: 'PENDING' },
        items: [{ itemNo: '20', matCode: '100000219', matDesc: 'Motor', uom: 'EA', qty: '2' }],
        approvals: [{ relLevel: '1', relCode: 'S1', relDesc: 'Store Incharge', approver: '2000' }],
      }, passKind));
      render(<MemoryRouter initialEntries={[`/gate-pass/${type}/create`]}><Routes><Route path="/gate-pass/:type/:tab" element={<GatePassScreen />} /></Routes></MemoryRouter>);
      fireEvent.change(screen.getByRole('textbox'), { target: { value: '1000000020' } });
      fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
      await screen.findByDisplayValue('100000219');
      expect(approvalSummaryHeaders()).toHaveLength(0);
      expect(screen.getByText('Gate Pass Status:')).toBeInTheDocument();
      for (const name of ['Store Incharge', 'Plant SCM Head', 'Plant Head']) expect(screen.getAllByText(name).length).toBeGreaterThan(0);
      fireEvent.click(screen.getByRole('button', { name: 'Generate Gate Pass' }));
      await screen.findByRole('button', { name: 'Gate Pass 4000000004 generated' });
      expect(approvalSummaryHeaders()).toHaveLength(0);
      expect(screen.getByText('Gate Pass Status:')).toBeInTheDocument();
      expect(call.mock.calls.map(args => args.slice(1, 4))).toEqual([[kind, 'FETCH_RL', '1000000020'], [kind, 'GENERATE_GP', '1000000020']]);
    });

    for (const stage of ['store-incharge', 'plant-scm-head', 'plant-head']) {
      it(`${type} ${kind} ${stage} does not show the approval summary table`, async () => {
        await openDocument(`/gate-pass/${type}/${stage}`);
        expect(approvalSummaryHeaders()).toHaveLength(0);
      });
    }

    it(`${type} ${kind} display does not show the approval summary table`, async () => {
      await openDocument(`/gate-pass/${type}/display`);
      expect(approvalSummaryHeaders()).toHaveLength(0);
      for (const name of ['Store Incharge', 'Plant SCM Head', 'Plant Head']) {
        expect(screen.getAllByText(name).length).toBeGreaterThan(0);
      }
      expect(screen.getAllByRole('button', { name: 'Print' }).every(button => !(button as HTMLButtonElement).disabled)).toBe(true);
      expect(call.mock.calls.map(args => args.slice(1, 4))).toEqual([[kind, 'FETCH_GP', '4000000004']]);
    });

    it(`${type} ${kind} change still shows the approval summary table`, async () => {
      await openByLookup(`/gate-pass/${type}/change`);
      expect(approvalSummaryHeaders().map(h => h.textContent)).toEqual(['Level', 'Code', 'Description', 'Approver']);
    });
  }
});

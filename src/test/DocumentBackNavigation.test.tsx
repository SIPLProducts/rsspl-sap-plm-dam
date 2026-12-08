import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import GatePassScreen from '@/pages/GatePassScreen';
import RgpChangeScreen from '@/pages/RgpChangeScreen';
import NrgpChangeScreen from '@/pages/NrgpChangeScreen';
import RgpDisplayScreen from '@/pages/RgpDisplayScreen';
import NrgpDisplayScreen from '@/pages/NrgpDisplayScreen';
import RlHodActionsScreen from '@/pages/RlHodActionsScreen';
import CalibrationCertificate from '@/pages/CalibrationCertificate';

const mocks = vi.hoisted(() => ({ leave: vi.fn(), fetch: vi.fn(), gateFetch: vi.fn(), letterFetch: vi.fn() }));
vi.mock('@/components/shared/ConfirmDialog', () => ({ confirmUnsavedLeave: mocks.leave }));
vi.mock('@/lib/sapConfig', async importOriginal => ({ ...await importOriginal<object>(), fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}) }));
vi.mock('@/lib/gatePass', async importOriginal => ({ ...await importOriginal<object>(), findGatePassConfig: () => ({ id: 'test' }) }));
vi.mock('@/lib/sapGatePass', () => ({ callGatePass: mocks.gateFetch }));
vi.mock('@/lib/sapGatePassList', async importOriginal => ({ ...await importOriginal<object>(), findGatePassListConfig: () => ({ id: 'test' }), fetchGatePassList: async () => {
  const result = await mocks.gateFetch();
  if (!result.ok) throw new Error(result.message);
  return [{ ...result, header: { ...result.header, gpNo: '1000000020' } }];
} }));
vi.mock('@/components/gatepass/GatePassForm', () => ({ default: () => <div>Loaded gate pass</div> }));
vi.mock('@/components/gatepass/GatePassDashboard', () => ({ GatePassDashboard: () => <div>Gate pass dashboard</div> }));
vi.mock('@/components/gatepass/GatePassPrint', () => ({ default: () => null }));
const record = { rlNo: '1000000020', plant: '3750', plantName: 'Test Plant', department: 'Electrical', status: 'P', order: '', po: '', purpose: 'Repair', address: 'Vendor', vehicle: '', returnDate: '2026-12-15', remarks: '', rows: [], passDate: '', reqDate: '', reqName: '', hodUser: '', hodName: '', hodDate: '', hodRemarks: '' };
vi.mock('@/lib/sapRgpChange', () => ({ findRlDisplayConfig: () => ({ id: 'test' }), fetchRgpRecord: mocks.letterFetch, fetchRgpRecords: async () => [], rgpApprovalState: () => 'pending', findRlChangeConfig: vi.fn(), submitRgpChange: vi.fn() }));
vi.mock('@/components/shared/RlRecordList', () => ({ RlRecordList: () => <div>Letter list</div> }));
vi.mock('@/lib/sapCalibration', () => ({ fetchCalibrationCertificate: mocks.fetch }));
vi.mock('@/components/calibration/CalibrationPrintForm', () => ({ CalibrationPrintForm: () => null }));
function Location() { return <output data-testid="path">{useLocation().pathname}</output>; }
function open(element: React.ReactNode, path: string, route = path) {
  render(<MemoryRouter initialEntries={[path]}><Location /><Routes><Route path={route} element={element} /><Route path="*" element={<div>Dashboard destination</div>} /></Routes></MemoryRouter>);
}
afterEach(cleanup);
beforeEach(() => { mocks.gateFetch.mockReset().mockResolvedValue({ ok: true, header: { rlNo: '1000000020', gpNo: '4000000004', gpStatus: 'P', gpLevel: '1' }, items: [], approvals: [] }); mocks.letterFetch.mockReset().mockResolvedValue({ ...record }); mocks.leave.mockReset().mockResolvedValue(true); mocks.fetch.mockReset().mockResolvedValue({ values: { certNo: '123' } }); });

describe('Gate Pass two-step Back', () => {
  for (const type of ['returnable', 'non-returnable']) {
    for (const tab of ['create', 'change', 'display', 'store-incharge', 'plant-scm-head', 'plant-head']) {
      it(`${type} ${tab} returns to the number entry before the dashboard`, async () => {
        const path = `/gate-pass/${type}/${tab}`;
        open(<GatePassScreen />, path, '/gate-pass/:type/:tab');
        const input = screen.getByRole('textbox');
        fireEvent.change(input, { target: { value: '1000000020' } });
        if (tab === 'display' || tab.includes('head') || tab === 'store-incharge') await screen.findByRole('button', { name: 'View' });
        fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
        await screen.findByText('Loaded gate pass');
        fireEvent.click(screen.getAllByRole('button', { name: /^Back$/ })[0]);
        expect(screen.getByRole('textbox')).toHaveValue('1000000020');
        expect(screen.getByTestId('path')).toHaveTextContent(path);
        expect(screen.queryByText('Loaded gate pass')).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /^Back$/ }));
        expect(screen.getByTestId('path')).toHaveTextContent(`/gate-pass/${type}`);
      });
    }
  }
});

describe('Requisition Letter Back', () => {
  for (const [type, Change, Display] of [['rgp', RgpChangeScreen, RgpDisplayScreen], ['nrgp', NrgpChangeScreen, NrgpDisplayScreen]] as const) {
    it(`${type} Change keeps number entry and protects dirty edits`, async () => {
      const path = `/gate-pass/${type}/change`;
      open(<Change />, path);
      fireEvent.change(screen.getByLabelText('Requisition Letter No.'), { target: { value: '1000000020' } });
      fireEvent.click(screen.getByRole('button', { name: 'Search' }));
      await screen.findByText('Basic Details');
      fireEvent.change(screen.getByDisplayValue('Repair'), { target: { value: 'Changed purpose' } });
      mocks.leave.mockResolvedValueOnce(false);
      fireEvent.click(screen.getByRole('button', { name: /^Back$/ }));
      await waitFor(() => expect(mocks.leave).toHaveBeenCalledTimes(1));
      expect(screen.getByDisplayValue('Changed purpose')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /^Back$/ }));
      await waitFor(() => expect(screen.queryByText('Basic Details')).not.toBeInTheDocument());
      expect(screen.getByLabelText('Requisition Letter No.')).toHaveValue('1000000020');
      expect(screen.getByTestId('path')).toHaveTextContent(path);
      fireEvent.click(screen.getByRole('button', { name: /^Back$/ }));
      await waitFor(() => expect(screen.getByTestId('path').textContent).toBe(`/gate-pass/${type}`));
    });
    it(`${type} Display returns to search/list first`, async () => {
      const path = `/gate-pass/${type}/display`;
      open(<Display />, path);
      fireEvent.change(screen.getByLabelText('Requisition Letter No.'), { target: { value: '1000000020' } });
      fireEvent.click(screen.getByRole('button', { name: 'Search' }));
      await screen.findByRole('button', { name: 'Print' });
      fireEvent.click(screen.getAllByRole('button', { name: /^Back$/ })[0]);
      expect(screen.getByText('Letter list')).toBeInTheDocument();
      expect(screen.getByLabelText('Requisition Letter No.')).toHaveValue('1000000020');
      expect(screen.getByTestId('path')).toHaveTextContent(path);
    });
    it(`${type} HOD returns to search/list first`, async () => {
      const path = `/gate-pass/${type}/hod-actions`;
      open(<RlHodActionsScreen type={type} />, path);
      fireEvent.change(screen.getByLabelText('Requisition Letter No.'), { target: { value: '1000000020' } });
      fireEvent.click(screen.getByRole('button', { name: /^Search$/ }));
      await screen.findByRole('button', { name: 'Back to List' });
      fireEvent.click(screen.getByRole('button', { name: /^Back$/ }));
      expect(screen.getByText('Letter list')).toBeInTheDocument();
      expect(screen.getByLabelText('Requisition Letter No.')).toHaveValue('1000000020');
      expect(screen.getByTestId('path')).toHaveTextContent(path);
    });
  }
});
it('Calibration Back after Fetch focuses retained order entry before exiting', async () => {
  open(<CalibrationCertificate />, '/calibration/certificate');
  fireEvent.change(screen.getByLabelText('Maintenance Order No'), { target: { value: '210000000001' } });
  fireEvent.click(screen.getByRole('button', { name: 'Fetch' }));
  await waitFor(() => expect(mocks.fetch).toHaveBeenCalled());
  await waitFor(() => expect(screen.getByRole('button', { name: 'Fetch' })).not.toBeDisabled());
  fireEvent.click(screen.getByRole('button', { name: 'Back to Calibration' }));
  expect(screen.getByLabelText('Maintenance Order No')).toHaveFocus();
  expect(screen.getByLabelText('Maintenance Order No')).toHaveValue('210000000001');
  expect(screen.getByTestId('path')).toHaveTextContent('/calibration/certificate');
  fireEvent.click(screen.getByRole('button', { name: 'Back to Calibration' }));
  expect(screen.getByTestId('path').textContent).toBe('/calibration');
});


describe('Print requires loaded document data', () => {
  for (const type of ['returnable', 'non-returnable']) {
    for (const tab of ['create', 'display']) {
      it(`Gate Pass ${type} ${tab} disables Print before loading, during lookup, after Back and on failure`, async () => {
        open(<GatePassScreen />, `/gate-pass/${type}/${tab}`, '/gate-pass/:type/:tab');
        const print = () => screen.getByRole('button', { name: 'Print' });
        expect(print()).toBeDisabled();
        fireEvent.change(screen.getByRole('textbox'), { target: { value: '1000000020' } });
        if (tab === 'display') await screen.findByRole('button', { name: 'View' });
        fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
        if (tab === 'create') expect(print()).toBeDisabled();
        await waitFor(() => expect(print()).toBeEnabled());
        fireEvent.click(screen.getAllByRole('button', { name: /^Back$/ })[0]);
        expect(print()).toBeDisabled();
        if (tab === 'display') fireEvent.change(screen.getByRole('textbox'), { target: { value: '9999999999' } });
        else mocks.gateFetch.mockResolvedValueOnce({ ok: false, message: 'No data found' });
        fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
        await screen.findByText(tab === 'display' ? 'Gate Pass not found: 9999999999' : 'No data found');
        expect(print()).toBeDisabled();
      });
    }
  }
  for (const [type, Display] of [['rgp', RgpDisplayScreen], ['nrgp', NrgpDisplayScreen]] as const) {
    it(`Requisition Letter ${type} enables Print only for a loaded record and disables it after no data`, async () => {
      open(<Display />, `/gate-pass/${type}/display`);
      const print = () => screen.getByRole('button', { name: 'Print' });
      expect(print()).toBeDisabled();
      fireEvent.change(screen.getByLabelText('Requisition Letter No.'), { target: { value: '1000000020' } });
      fireEvent.click(screen.getByRole('button', { name: 'Search' }));
      expect(print()).toBeDisabled();
      await waitFor(() => expect(print()).toBeEnabled());
      fireEvent.click(screen.getAllByRole('button', { name: /^Back$/ })[0]);
      expect(print()).toBeDisabled();
      mocks.letterFetch.mockResolvedValueOnce(null);
      fireEvent.click(screen.getByRole('button', { name: 'Search' }));
      await screen.findByText(/requisition not found/i);
      expect(print()).toBeDisabled();
    });
  }
});

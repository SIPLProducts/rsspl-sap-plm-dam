import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import GatePassScreen from '@/pages/GatePassScreen';
import RgpDisplayScreen from '@/pages/RgpDisplayScreen';
import NrgpDisplayScreen from '@/pages/NrgpDisplayScreen';
import RgpChangeScreen from '@/pages/RgpChangeScreen';
import NrgpChangeScreen from '@/pages/NrgpChangeScreen';
import RlHodActionsScreen from '@/pages/RlHodActionsScreen';
import { normalizeRgpRecord } from '@/lib/sapRgpChange';
import { parseGatePassReply } from '@/lib/sapGatePass';
const state = vi.hoisted(() => ({ status: 'REJECTED', level: 3, writes: vi.fn() }));
vi.mock('sweetalert2', () => ({ default: { fire: vi.fn(async () => ({ isConfirmed: true, value: 'Reason' })) } }));

const raw = {
  rlNo: '1000000030', gpNo: '4000000008', gpType: 'RGP', gpStatus: 'REJECTED', gpLevel: 3, status: 'REJECTED',
  reqName: 'Requester SAP', reqDate: '2026-12-15', preparedBy: 'Engineer/Officer', hodName: 'HOD SAP', hodUser: '2001', hodDate: '2026-12-16', hodRemarks: 'Reviewed',
  gpLevel1Name: 'First SAP', gpLevel1Date: '2026-12-17', gpLevel2Name: 'Second SAP', gpLevel2Date: '2026-12-18', gpLevel3Name: 'Third SAP', gpLevel3Date: '2026-12-19',
};
vi.mock('@/lib/sapConfig', async original => ({ ...await original<object>(), fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}) }));
vi.mock('@/lib/gatePass', async original => ({ ...await original<object>(), findGatePassConfig: () => ({ id: 'test' }) }));
vi.mock('@/lib/sapGatePassList', async original => ({ ...await original<object>(), findGatePassListConfig: () => ({ id: 'test' }),
  fetchGatePassList: async (_: unknown, kind: 'RGP' | 'NRGP') => [parseGatePassReply({ success: true, header: { ...raw, gpType: kind, gpStatus: state.status, gpLevel: state.level }, approvals: [] }, kind)] }));
vi.mock('@/lib/sapGatePass', async original => ({ ...await original<object>(), callGatePass: async (_: unknown, kind: 'RGP' | 'NRGP', action: string, no: string, items: unknown, remarks: unknown) => {
  state.writes(action, no, items, remarks);
  return parseGatePassReply({ success: true, header: { ...raw, gpType: kind, ...(action === 'FETCH_GP' ? {} : { gpLevel3Name: 'Updated SAP', gpLevel3Date: '2026-12-22' }) }, approvals: [] }, kind);
} }));
vi.mock('@/lib/sapRgpChange', async original => ({ ...await original<object>(), findRlDisplayConfig: () => ({ id: 'test' }),
  fetchRgpRecord: async () => normalizeRgpRecord(raw), fetchRgpRecords: async () => [] }));
vi.mock('@/components/shared/RlRecordList', () => ({ RlRecordList: () => null }));
afterEach(cleanup);
beforeEach(() => { state.status = 'REJECTED'; state.level = 3; state.writes.mockClear(); });
const open = (element: React.ReactNode, path: string, route = path) => render(<MemoryRouter initialEntries={[path]}><Routes><Route path={route} element={element} /></Routes></MemoryRouter>);

describe('SAP metadata across document screens', () => {
  for (const type of ['returnable', 'non-returnable']) {
    for (const [action, sapAction, initial] of [['Approve', 'APPROVE_GP', 'PENDING'], ['Reject', 'REJECT_GP', 'PENDING'], ['Revoke', 'REVOKE_GP', 'REJECTED']]) {
      it(`${type} ${action} refreshes returned header dates with exactly one existing action call`, async () => {
        state.status = initial;
        open(<GatePassScreen />, `/gate-pass/${type}/plant-head`, '/gate-pass/:type/:tab');
        fireEvent.click(await screen.findByRole('button', { name: 'View' }));
        fireEvent.click(screen.getByRole('button', { name: action }));
        await screen.findByText('Name: Updated SAP');
        expect(screen.getByText('Date: 22-12-2026')).toBeInTheDocument();
        expect(state.writes).toHaveBeenCalledTimes(1);
        expect(state.writes).toHaveBeenCalledWith(sapAction, raw.gpNo, undefined, action === 'Approve' ? undefined : 'Reason');
      });
    }
    for (const tab of ['display', 'change', 'store-incharge', 'plant-scm-head', 'plant-head']) {
      it(`${type} ${tab} shows returned requester, HOD and all stage dates`, async () => {
        open(<GatePassScreen />, `/gate-pass/${type}/${tab}`, '/gate-pass/:type/:tab');
        if (tab === 'change') {
          fireEvent.change(screen.getByRole('textbox'), { target: { value: raw.gpNo } });
          fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
        } else fireEvent.click(await screen.findByRole('button', { name: 'View' }));
        const people = await screen.findAllByLabelText('SAP requester and approval details');
        expect(people[0]).toHaveTextContent('Requester Name: Engineer/Officer');
        expect(people[0]).not.toHaveTextContent('Requester Name: Requester SAP');
        expect(people[0]).toHaveTextContent('HOD SAP');
        expect(people[0]).toHaveTextContent('16-12-2026');
        expect(screen.queryByDisplayValue('Engineer/Officer')).not.toBeInTheDocument();
        expect(document.body).not.toHaveTextContent('Prepared By:');
        expect(document.body).not.toHaveTextContent('HOD User:');
        expect(screen.getAllByText('Name: Third SAP').length).toBeGreaterThan(0);
        expect(screen.getAllByText('Date: 19-12-2026').length).toBeGreaterThan(0);
      });
    }
  }
  for (const [type, Display, Change] of [['rgp', RgpDisplayScreen, RgpChangeScreen], ['nrgp', NrgpDisplayScreen, NrgpChangeScreen]] as const) {
    for (const [mode, Component] of [['display', Display], ['change', Change]] as const) {
      it(`${type} ${mode} shows HOD and stage data after rejection but hides Prepared By and HOD User`, async () => {
        open(<Component />, `/gate-pass/${type}/${mode}`);
        fireEvent.change(screen.getByLabelText('Requisition Letter No.'), { target: { value: raw.rlNo } });
        fireEvent.click(screen.getByRole('button', { name: 'Search' }));
        await screen.findAllByText('Third SAP', { exact: false });
        expect(document.body).not.toHaveTextContent('Prepared By:');
        expect(document.body).not.toHaveTextContent('HOD User:');
        expect(screen.getAllByText('Third SAP', { exact: false }).length).toBeGreaterThan(0);
        expect(screen.getAllByText('19-12-2026', { exact: false }).length).toBeGreaterThan(0);
        if (mode === 'display') {
          const letter = document.getElementById('rgp-letter')!;
          expect(letter).toHaveTextContent('HOD SAP');
          expect(letter).toHaveTextContent('16-12-2026');
          expect(letter).not.toHaveTextContent('Prepared By:');
          expect(letter).not.toHaveTextContent('HOD User:');
          expect(letter).toHaveTextContent('Third SAP');
        } else {
          expect(screen.getByDisplayValue('HOD SAP')).toBeDisabled();
          expect(screen.getByDisplayValue('16-12-2026')).toBeDisabled();
        }
      });
    }
    it(`${type} HOD action screen shows dates and names without changing action gating`, async () => {
      open(<RlHodActionsScreen type={type} />, `/gate-pass/${type}/hod-actions`);
      fireEvent.change(screen.getByLabelText('Requisition Letter No.'), { target: { value: raw.rlNo } });
      fireEvent.click(screen.getByRole('button', { name: 'Search' }));
      await screen.findByText('HOD SAP');
      expect(screen.getByText('16-12-2026')).toBeInTheDocument();
      expect(document.body).not.toHaveTextContent('Prepared By:');
      expect(document.body).not.toHaveTextContent('HOD User:');
      expect(screen.getByRole('button', { name: 'Approve' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Reject' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Revoke' })).toBeEnabled();
    });
  }
});
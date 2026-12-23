import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import GatePassScreen from '@/pages/GatePassScreen';
import { parseGatePassReply } from '@/lib/sapGatePass';

const state = vi.hoisted(() => ({ call: vi.fn(), address: '', date: '', gpNo: '4000000008', preparedBy: 'Engineer/Officer' }));
const result = (kind: 'RGP' | 'NRGP', overrides = {}) => parseGatePassReply({ success: true,
  header: { gpType: kind, gpNo: state.gpNo, rlNo: '1000000025', gpStatus: 'PENDING', reqName: '2000', preparedBy: 'Engineer/Officer', sendAddress: 'Hyderabad', returnDate: '2026-12-17', ...overrides },
  items: [{ matCode: '100000016', matDesc: 'Steel Re-bar', materialType: 'DEFECTIVE' }] }, kind);
vi.mock('@/lib/sapConfig', async original => ({ ...await original<object>(), fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}) }));
vi.mock('@/lib/gatePass', async original => ({ ...await original<object>(), findGatePassConfig: () => ({ id: 'test' }) }));
vi.mock('@/lib/sapGatePass', async original => ({ ...await original<object>(), callGatePass: (...args: unknown[]) => state.call(...args) }));
vi.mock('@/lib/sapGatePassList', async original => ({ ...await original<object>(), findGatePassListConfig: () => ({ id: 'test' }),
  fetchGatePassList: async (_: unknown, kind: 'RGP' | 'NRGP') => [result(kind, { sendAddress: state.address, returnDate: state.date, preparedBy: state.preparedBy })] }));
beforeEach(() => { state.address = ''; state.date = ''; state.gpNo = '4000000008'; state.preparedBy = 'Engineer/Officer'; state.call.mockReset(); state.call.mockImplementation(async (_: unknown, kind: 'RGP' | 'NRGP') => result(kind)); });
afterEach(cleanup);
const open = (slug: string, tab: string) => render(<MemoryRouter initialEntries={[`/gate-pass/${slug}/${tab}`]}><Routes><Route path="/gate-pass/:type/:tab" element={<GatePassScreen />} /></Routes></MemoryRouter>);
const field = (label: string) => screen.getByText(label, { selector: 'label', exact: true }).parentElement!.querySelector('input')!;
describe('Gate Pass destination and expected return date', () => {
  for (const slug of ['returnable', 'non-returnable']) {
    for (const tab of ['display', 'store-incharge', 'plant-scm-head', 'plant-head']) {
      it(`${slug} ${tab} fills only a missing requester from matching detail`, async () => {
        state.address = 'List destination'; state.date = '2026-12-24'; state.preparedBy = '';
        const { container } = open(slug, tab);
        fireEvent.click(await screen.findByRole('button', { name: 'View' }));
        await waitFor(() => expect(container.querySelector('div.space-y-4.rounded-xl')).toHaveTextContent('Requester Name: Engineer/Officer'));
        expect(field('Sending To')).toHaveValue('List destination');
        expect(screen.getByLabelText('Expected Date of Return')).toHaveValue('24-12-2026');
        expect(state.call).toHaveBeenCalledTimes(1);
        expect(state.call.mock.calls[0].slice(2, 4)).toEqual(['FETCH_GP', '4000000008']);
        if (tab === 'display') expect(container.querySelector('.gate-pass-print')).toHaveTextContent('Requester Name: Engineer/Officer');
      });
      it(`${slug} ${tab} keeps a supplied requester without a detail read`, async () => {
        state.address = 'List destination'; state.date = '2026-12-24';
        const { container } = open(slug, tab);
        fireEvent.click(await screen.findByRole('button', { name: 'View' }));
        expect(container.querySelector('div.space-y-4.rounded-xl')).toHaveTextContent('Requester Name: Engineer/Officer');
        expect(state.call).not.toHaveBeenCalled();
      });
    }
    it(`${slug} refuses a different document's requester and never falls back to user ID`, async () => {
      state.preparedBy = '';
      state.call.mockImplementation(async (_: unknown, kind: 'RGP' | 'NRGP') => result(kind, { gpNo: 'OTHER' }));
      const { container } = open(slug, 'plant-scm-head');
      fireEvent.click(await screen.findByRole('button', { name: 'View' }));
      expect(await screen.findByText('SAP returned details for a different Gate Pass.')).toBeInTheDocument();
      expect(container.querySelector('div.space-y-4.rounded-xl')).toHaveTextContent('Requester Name: —');
    });
    for (const tab of ['create', 'change', 'display']) {
      it(`${slug} ${tab} shows the supplied SAP values`, async () => {
        const { container } = open(slug, tab);
        if (tab === 'display') fireEvent.click(await screen.findByRole('button', { name: 'View' }));
        else {
          fireEvent.change(screen.getByRole('textbox'), { target: { value: tab === 'create' ? '1000000025' : '4000000008' } });
          fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
        }
        await waitFor(() => expect(field('Sending To')).toHaveValue('Hyderabad'));
        expect(screen.getByLabelText('Expected Date of Return')).toHaveValue('17-12-2026');
        expect(state.call).toHaveBeenCalledTimes(1);
        expect(state.call.mock.calls[0][2]).toBe(tab === 'create' ? 'FETCH_RL' : 'FETCH_GP');
        expect(state.call.mock.calls[0][3]).toBe(tab === 'create' ? '1000000025' : '4000000008');
        if (tab !== 'change') {
          expect(container.querySelector('.gate-pass-print')).toHaveTextContent('Sending To: Hyderabad');
          if (slug === 'returnable') expect(container.querySelector('.gate-pass-print')).toHaveTextContent('EXPECTED DATE OF RETURN : 17-12-2026');
          else expect(container.querySelector('.gate-pass-print')).not.toHaveTextContent('EXPECTED DATE OF RETURN');
        }
      });
    }
    it(`${slug} preserves complete list values without an extra read`, async () => {
      state.address = 'List destination'; state.date = '2026-12-24';
      open(slug, 'display'); fireEvent.click(await screen.findByRole('button', { name: 'View' }));
      expect(field('Sending To')).toHaveValue('List destination');
      expect(screen.getByLabelText('Expected Date of Return')).toHaveValue('24-12-2026');
      expect(state.call).not.toHaveBeenCalled();
    });
    it(`${slug} rejects mismatched details without replacing the list material`, async () => {
      state.call.mockImplementation(async (_: unknown, kind: 'RGP' | 'NRGP') => result(kind, { gpNo: 'OTHER' }));
      open(slug, 'display'); fireEvent.click(await screen.findByRole('button', { name: 'View' }));
      expect(await screen.findByText('SAP returned details for a different Gate Pass.')).toBeInTheDocument();
      expect(field('Sending To')).toHaveValue('');
      expect(screen.getByDisplayValue('100000016')).toBeInTheDocument();
    });
    it(`${slug} keeps returned destination when only the date is missing`, async () => {
      state.address = 'Existing destination';
      open(slug, 'display'); fireEvent.click(await screen.findByRole('button', { name: 'View' }));
      await waitFor(() => expect(screen.getByLabelText('Expected Date of Return')).toHaveValue('17-12-2026'));
      expect(field('Sending To')).toHaveValue('Existing destination');
    });
    it(`${slug} shows a failed detail read without inventing values`, async () => {
      state.call.mockResolvedValue({ ok: false, message: 'SAP detail unavailable' });
      open(slug, 'display'); fireEvent.click(await screen.findByRole('button', { name: 'View' }));
      expect(await screen.findByText('SAP detail unavailable')).toBeInTheDocument();
      expect(field('Sending To')).toHaveValue('');
      expect(screen.getByLabelText('Expected Date of Return')).toHaveValue('');
      expect(state.call).toHaveBeenCalledTimes(1);
    });
  }
  it('does not request FETCH_GP for letter-only records', async () => {
    state.gpNo = '';
    open('non-returnable', 'display'); fireEvent.click(await screen.findByRole('button', { name: 'View' }));
    expect(screen.getByLabelText('Expected Date of Return')).toHaveValue('');
    expect(state.call).not.toHaveBeenCalled();
  });
});
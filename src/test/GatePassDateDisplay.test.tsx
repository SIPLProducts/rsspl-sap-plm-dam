import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import GatePassScreen from '@/pages/GatePassScreen';
import { GatePassDateInput } from '@/components/gatepass/GatePassDateInput';
import { parseGatePassReply } from '@/lib/sapGatePass';
const mocks = vi.hoisted(() => ({ report: vi.fn() }));
const header = { sendAddress: 'Hyderabad', gpNo: '4000000008', rlNo: '1000000030', passDate: '2026-12-22', returnDate: '2026-12-24', reqDate: '2026-12-22', hodDate: '2026-12-23', gpLevel1Date: '2026-12-23' };
vi.mock('@/lib/sapConfig', async original => ({ ...await original<object>(), fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}) }));
vi.mock('@/lib/roles', () => ({ useRole: () => ({ hasAccess: () => true }) }));
vi.mock('@/lib/gatePass', async original => ({ ...await original<object>(), findGatePassConfig: () => ({ id: 'test' }) }));
vi.mock('@/lib/sapGatePassList', async original => ({ ...await original<object>(), findGatePassListConfig: () => ({ id: 'test' }), fetchGatePassList: async (_: unknown, kind: 'RGP' | 'NRGP') => [parseGatePassReply({ success: true, header: { ...header, gpType: kind } }, kind)] }));
vi.mock('@/lib/sapGatePassReport', async original => ({ ...await original<object>(), fetchGatePassReport: async (_: unknown, kind: string, filters: unknown) => { mocks.report(filters); return { ok: true, rows: [{ ...header, gpType: kind, department: '', requester: '', purpose: '', gpStatus: '', plant: '' }] }; } }));
vi.mock('@/components/shared/PlantF4Input', () => ({ PlantF4Input: () => <input /> }));
afterEach(() => { cleanup(); mocks.report.mockClear(); });
const open = (type: string, tab: string) => render(<MemoryRouter initialEntries={[`/gate-pass/${type}${tab ? `/${tab}` : ''}`]}><Routes><Route path="/gate-pass/:type/:tab?" element={<GatePassScreen />} /></Routes></MemoryRouter>);

describe('Gate Pass-only date display', () => {
  for (const type of ['returnable', 'non-returnable']) {
    it(`${type} list, form and print retain dates with DD-MM-YYYY presentation`, async () => {
      const { container } = open(type, 'display');
      expect(await screen.findByText('22-12-2026', { exact: true })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'View' }));
      expect(screen.getByLabelText('Date', { exact: true })).toHaveValue('22-12-2026');
      expect(screen.getByLabelText('Expected Date of Return')).toHaveValue('24-12-2026');
      const print = container.querySelector('.gate-pass-print')!;
      expect(print).toHaveTextContent('Date: 22-12-2026');
      expect(print).toHaveTextContent('HOD Date: 23-12-2026');
      expect(print).not.toHaveTextContent('2026-12-22');
      if (type === 'returnable') expect(print).toHaveTextContent('EXPECTED DATE OF RETURN : 24-12-2026');
      else expect(print).not.toHaveTextContent('EXPECTED DATE OF RETURN');
    });
    it(`${type} report displays dates and passes unchanged ISO filters`, async () => {
      open(type, 'report');
      fireEvent.change(screen.getByLabelText('Date From'), { target: { value: '22-12-2026' } });
      fireEvent.change(screen.getByLabelText('Date To'), { target: { value: '24-12-2026' } });
      fireEvent.click(screen.getByRole('button', { name: 'Execute' }));
      const table = await screen.findByRole('table');
      expect(within(table).getByText('22-12-2026')).toBeInTheDocument();
      expect(within(table).getByText('23-12-2026')).toBeInTheDocument();
      expect(within(table).getByRole('columnheader', { name: 'Sending To' })).toBeInTheDocument();
      expect(within(table).getByRole('columnheader', { name: 'Expected Date of Return' })).toBeInTheDocument();
      expect(within(table).getByText('Hyderabad')).toBeInTheDocument();
      expect(within(table).getByText('24-12-2026')).toBeInTheDocument();
      expect(mocks.report).toHaveBeenCalledWith(expect.objectContaining({ dateFrom: '2026-12-22', dateTo: '2026-12-24' }));
    });
    it(`${type} dashboard dates use DD-MM-YYYY`, async () => {
      open(type, '');
      expect(await screen.findByText('22-12-2026')).toBeInTheDocument();
    });
  }
  it('date control keeps ISO values, rejects invalid dates and supports clearing', () => {
    const onChange = vi.fn();
    render(<GatePassDateInput label="Test date" value="2026-12-22" onChange={onChange} />);
    const input = screen.getByLabelText('Test date');
    expect(input).toHaveValue('22-12-2026');
    fireEvent.change(input, { target: { value: '23-12-2026' } });
    expect(onChange).toHaveBeenLastCalledWith('2026-12-23');
    onChange.mockClear();
    fireEvent.change(input, { target: { value: '31-02-2026' } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(input);
    expect(input).toHaveValue('22-12-2026');
    fireEvent.change(input, { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith('');
  });
});

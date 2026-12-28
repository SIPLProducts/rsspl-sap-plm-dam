import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import OrderConfirmation from '@/pages/OrderConfirmation';
import Swal from 'sweetalert2';
import { findActiveConfig } from '@/lib/sapConfig';
import { pickMassFetchConfig } from '@/lib/sapOrderConfirmation';

vi.mock('sweetalert2', () => ({ default: { fire: vi.fn().mockResolvedValue({ isConfirmed: true }) } }));

const fixture = vi.hoisted(() => ({
  details: {
    AUFNR: '250000000002',
    KTEXT: 'Test',
    MASS_FETCH: true,
    OPERATIONS: [
      { CONFIRMATION_NUMBER: '135629', OPERATION: '0010', OPERATION_SHORT_TEXT: 'Gearbox Oil', PLANT: '3750', ACTUAL_WORK: '1' },
      { CONFIRMATION_NUMBER: '135630', OPERATION: '0020', OPERATION_SHORT_TEXT: 'Belt Check', PLANT: '3750', ACTUAL_WORK: '2' },
      { CONFIRMATION_NUMBER: '135631', OPERATION: '0030', OPERATION_SHORT_TEXT: 'Bearings Check', PLANT: '3750', ACTUAL_WORK: '3' },
    ],
  },
  createConfig: {
    id: 'mass-create',
    name: 'Mass Confirmations',
    method: 'POST',
    status: 'Active',
    bodyTemplate: JSON.stringify({ ACTION: 'MASS_CREATE', ORDER: '', CONFIRMATIONS: [{ OPERATION: '', SUB_OPERATION: '', PLANT: '', CONFIRMATION_INPUT: { ACTUAL_WORK: '' } }] }),
  },
  fetchDetails: vi.fn(),
  send: vi.fn(),
}));

vi.mock('@/lib/sapConfig', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/sapConfig')>()),
  fetchSapConfigs: vi.fn().mockResolvedValue([]),
  loadSapConfigs: vi.fn().mockReturnValue([]),
  callSapViaProxy: fixture.send,
  findActiveConfig: vi.fn(),
}));

vi.mock('@/lib/sapOrderConfirmation', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/sapOrderConfirmation')>()),
  pickMassFetchConfig: vi.fn().mockReturnValue({ id: 'mass-fetch', name: 'Mass Fetch', method: 'POST', status: 'Active' }),
  callOrderConfirmationMassFetch: fixture.fetchDetails,
  callOrderConfirmationDetails: fixture.fetchDetails,
}));

vi.mock('@/lib/orderConfirmationMassCreate', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/orderConfirmationMassCreate')>()),
  pickMassCreateConfig: vi.fn().mockReturnValue(fixture.createConfig),
}));

beforeEach(() => {
  vi.mocked(Swal.fire).mockClear();
  vi.mocked(findActiveConfig).mockReset();
  vi.mocked(pickMassFetchConfig).mockReturnValue({ id: 'mass-fetch', name: 'Mass Fetch', method: 'POST', status: 'Active' } as any);
  fixture.fetchDetails.mockReset().mockImplementation(async () => ({
    status: 200,
    isHtml: false,
    body: '',
    orderDetails: structuredClone(fixture.details),
  }));
  fixture.send.mockReset().mockResolvedValue({
    status: 200,
    headers: {},
    body: JSON.stringify([{ STATUS: 'TRUE', MSGTXT: 'Confirmation saved' }]),
  });
});

afterEach(() => { cleanup(); vi.useRealTimers(); });

const openTable = async () => {
  const { container } = render(<MemoryRouter><OrderConfirmation /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Work Order Number'), { target: { value: '250000000002' } });
  fireEvent.click(screen.getByRole('button', { name: 'Fetch' }));
  await screen.findByRole('columnheader', { name: 'Op. Text' });
  return within(container.querySelector('table') as HTMLElement);
};

const saveBody = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(fixture.send).toHaveBeenCalledTimes(1));
  const body = fixture.send.mock.calls[0][1];
  await waitFor(() => expect(fixture.fetchDetails).toHaveBeenCalledTimes(2));
  return body;
};

describe('Order Confirmation record selection', () => {
  it('Now synchronizes paired dates and times between the table and Actual Data for the selected row only', async () => {
    fixture.fetchDetails.mockResolvedValue({ status: 200, isHtml: false, body: '', orderDetails: {
      ...fixture.details, OPERATIONS: fixture.details.OPERATIONS.map(row => ({ ...row, WORK_START_DATE: '2026-12-18', WORK_START_TIME: '08:00:00' })),
    } });
    const table = await openTable();
    const rows = table.getAllByRole('row').slice(1);
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 21, 16, 30, 7));
    fireEvent.click(within(rows[1]).getByRole('button', { name: 'Choose Start Time' }));
    fireEvent.click(screen.getByRole('button', { name: 'Now' }));
    expect(within(rows[1]).getByLabelText('Start Date')).toHaveValue('2026-12-21');
    expect(within(rows[1]).getByLabelText('Start Time')).toHaveValue('16:30:07');
    expect(within(rows[0]).getByLabelText('Start Time')).toHaveValue('08:00:00');
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    fireEvent.click(table.getByRole('checkbox', { name: 'Select line 2' }));
    fireEvent.click(screen.getByRole('button', { name: 'Actual Data' }));
    expect(screen.getByLabelText('Work Start Time')).toHaveValue('16:30:07');
    fireEvent.click(screen.getByRole('button', { name: 'Choose Work Start Time' }));
    vi.setSystemTime(new Date(2026, 11, 22, 1, 2, 3));
    fireEvent.click(screen.getByRole('button', { name: 'Now' }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    fireEvent.click(screen.getByText('Close', { selector: 'button', exact: true }));
    expect(within(rows[1]).getByLabelText('Start Date')).toHaveValue('2026-12-22');
    expect(within(rows[1]).getByLabelText('Start Time')).toHaveValue('01:02:03');
    expect(within(rows[0]).getByLabelText('Start Date')).toHaveValue('2026-12-18');
    expect(fixture.send).not.toHaveBeenCalled();
  });
  it('selects multiple individual records without sending a write', async () => {
    const table = await openTable();
    fireEvent.click(table.getByRole('checkbox', { name: 'Select line 1' }));
    fireEvent.click(table.getByRole('checkbox', { name: 'Select line 3' }));

    expect(table.getByRole('checkbox', { name: 'Select line 1' })).toBeChecked();
    expect(table.getByRole('checkbox', { name: 'Select line 2' })).not.toBeChecked();
    expect(table.getByRole('checkbox', { name: 'Select line 3' })).toBeChecked();
    expect(table.getByRole('checkbox', { name: 'Select all records' })).toHaveAttribute('aria-checked', 'mixed');
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
    expect(fixture.send).not.toHaveBeenCalled();
  });

  it('selects and clears every record from the header checkbox', async () => {
    const table = await openTable();
    const selectAll = table.getByRole('checkbox', { name: 'Select all records' });
    fireEvent.click(selectAll);

    for (let line = 1; line <= 3; line += 1) expect(table.getByRole('checkbox', { name: `Select line ${line}` })).toBeChecked();
    expect(selectAll).toHaveAttribute('aria-checked', 'true');

    fireEvent.click(selectAll);
    for (let line = 1; line <= 3; line += 1) expect(table.getByRole('checkbox', { name: `Select line ${line}` })).not.toBeChecked();
    expect(selectAll).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(fixture.send).not.toHaveBeenCalled();
  });

  it('updates Select All when one selected record is deselected', async () => {
    const table = await openTable();
    const selectAll = table.getByRole('checkbox', { name: 'Select all records' });
    fireEvent.click(selectAll);
    fireEvent.click(table.getByRole('checkbox', { name: 'Select line 2' }));

    expect(selectAll).toHaveAttribute('aria-checked', 'mixed');
    expect(table.getByRole('checkbox', { name: 'Select line 1' })).toBeChecked();
    expect(table.getByRole('checkbox', { name: 'Select line 2' })).not.toBeChecked();
    expect(table.getByRole('checkbox', { name: 'Select line 3' })).toBeChecked();
  });

  it('saves only the individually selected records in the existing request structure', async () => {
    const table = await openTable();
    fireEvent.click(table.getByRole('checkbox', { name: 'Select line 1' }));
    fireEvent.click(table.getByRole('checkbox', { name: 'Select line 3' }));
    const body = await saveBody();

    expect(body.ACTION).toBe('MASS_CREATE');
    expect(body.ORDER).toBe('250000000002');
    expect(body.CONFIRMATIONS.map((line: any) => line.OPERATION)).toEqual(['0010', '0030']);
    expect(body.CONFIRMATIONS.map((line: any) => line.CONFIRMATION_INPUT.ACTUAL_WORK)).toEqual(['1', '3']);
  });

  it('saves every record after Select All without adding request fields', async () => {
    const table = await openTable();
    fireEvent.click(table.getByRole('checkbox', { name: 'Select all records' }));
    const body = await saveBody();

    expect(body.ACTION).toBe('MASS_CREATE');
    expect(body.ORDER).toBe('250000000002');
    expect(body.CONFIRMATIONS.map((line: any) => line.OPERATION)).toEqual(['0010', '0020', '0030']);
    expect(Object.keys(body)).toEqual(['ACTION', 'ORDER', 'CONFIRMATIONS']);
  });

  it('sends only confirmation creation even when a cancellation API is configured', async () => {
    const { loadSapConfigs } = await import('@/lib/sapConfig');
    const table = await openTable();
    vi.mocked(loadSapConfigs).mockReturnValueOnce([
      fixture.createConfig,
      { ...fixture.createConfig, id: 'mass-cancel', name: 'Cancel Confirmations', bodyTemplate: JSON.stringify({ ACTION: 'MASS_CANCEL', ORDER: '', CONFIRMATIONS: [] }) },
    ] as ReturnType<typeof loadSapConfigs>);
    fireEvent.click(table.getByRole('checkbox', { name: 'Select all records' }));
    expect(fixture.send).not.toHaveBeenCalled();
    await saveBody();

    expect(fixture.send.mock.calls.map(([, body]) => body.ACTION)).toEqual(['MASS_CREATE']);
  });
});


type AlertOptions = { icon?: string; text?: string };
const alertOptions = (options: unknown) => options as AlertOptions;

describe('Order Confirmation API response alerts', () => {
  it('shows the exact Mass Fetch message in an error SweetAlert without opening operation lines', async () => {
    fixture.fetchDetails.mockResolvedValueOnce({
      status: 200,
      isHtml: false,
      body: JSON.stringify([{ MSGTXT: 'Order 210000000402 is closed', NUMBER: '001' }]),
      orderDetails: null,
    });
    render(<MemoryRouter><OrderConfirmation /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Work Order Number'), { target: { value: '210000000402' } });
    fireEvent.click(screen.getByRole('button', { name: 'Fetch' }));

    await waitFor(() => expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({
      icon: 'error',
      text: 'Order 210000000402 is closed',
    })));
    expect(screen.queryByRole('columnheader', { name: 'Op. Text' })).not.toBeInTheDocument();
  });

  it('shows the actual mass-Save success message once and suppresses the refresh success alert', async () => {
    const table = await openTable();
    fireEvent.click(table.getByRole('checkbox', { name: 'Select line 1' }));
    vi.mocked(Swal.fire).mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(fixture.fetchDetails).toHaveBeenCalledTimes(2));
    const successCalls = vi.mocked(Swal.fire).mock.calls.filter(([options]) => alertOptions(options).icon === 'success');
    expect(successCalls).toHaveLength(1);
    expect(successCalls[0][0]).toMatchObject({ text: 'Confirmation saved' });
  });

  it('joins multiple SAP mass-Save messages in their returned order', async () => {
    fixture.send.mockResolvedValueOnce({
      status: 200,
      headers: {},
      body: JSON.stringify([{ STATUS: 'TRUE', MSGTXT: 'First SAP message' }, { STATUS: 'TRUE', MSGTXT: 'Second SAP message' }]),
    });
    const table = await openTable();
    fireEvent.click(table.getByRole('checkbox', { name: 'Select line 1' }));
    vi.mocked(Swal.fire).mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({
      icon: 'success',
      text: 'First SAP message\nSecond SAP message',
    })));
  });

  it('shows a mass-Save rejection as SAP text without raw JSON or a refresh', async () => {
    fixture.send.mockResolvedValueOnce({
      status: 200,
      headers: {},
      body: JSON.stringify([{ MSGTXT: 'Order 210000000402 is closed', NUMBER: '001' }]),
    });
    const table = await openTable();
    fireEvent.click(table.getByRole('checkbox', { name: 'Select line 1' }));
    vi.mocked(Swal.fire).mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({
      icon: 'error',
      text: 'Order 210000000402 is closed',
    })));
    expect(vi.mocked(Swal.fire).mock.calls.some(([options]) => String(alertOptions(options).text ?? '').includes('MSGTXT'))).toBe(false);
    expect(fixture.fetchDetails).toHaveBeenCalledTimes(1);
  });
});


describe('closed-order Fetch state', () => {
  it.each(['mass', 'fallback'])('clears previously loaded and selected lines on a failed %s Fetch', async (path) => {
    if (path === 'fallback') {
      vi.mocked(pickMassFetchConfig).mockReturnValue(undefined);
      vi.mocked(findActiveConfig).mockReturnValue({ id: 'fallback', status: 'Active', method: 'POST' } as any);
    }
    const table = await openTable();
    fireEvent.click(table.getByRole('checkbox', { name: 'Select line 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Change order' }));
    fixture.fetchDetails.mockResolvedValueOnce({ status: 200, isHtml: false,
      body: [{ STATUS: 'FALSE', MSGTXT: 'Order 210000000402 is closed', NUMBER: '001', ORDER: '210000000402', OPERATION: '', CONFIRMATION: 0, CONFIRMATION_COUNTER: 0 }],
      orderDetails: structuredClone(fixture.details),
    });
    fireEvent.change(screen.getByLabelText('Work Order Number'), { target: { value: '210000000402' } });
    fireEvent.click(screen.getByRole('button', { name: 'Fetch' }));
    await waitFor(() => expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({ icon: 'error', text: 'Order 210000000402 is closed' })));
    expect(screen.queryByRole('columnheader', { name: 'Op. Text' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Work Order Number')).toHaveValue('210000000402');
    fixture.fetchDetails.mockResolvedValueOnce({ status: 200, isHtml: false, body: '', orderDetails: structuredClone(fixture.details) });
    fireEvent.click(screen.getByRole('button', { name: 'Fetch' }));
    await screen.findByRole('columnheader', { name: 'Op. Text' });
    expect(screen.getByRole('checkbox', { name: 'Select line 1' })).not.toBeChecked();
  });
});

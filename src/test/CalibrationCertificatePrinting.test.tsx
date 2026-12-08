import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CalibrationCertificate from '@/pages/CalibrationCertificate';
import { mapCalibrationResponse } from '@/lib/sapCalibration';

const mocks = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock('@/lib/sapCalibration', async importOriginal => ({
  ...await importOriginal<object>(), fetchCalibrationCertificate: mocks.fetch,
}));

const certificate = () => mapCalibrationResponse({
  CERTIFICATE_HEADER: { CERTIFICATE_NO: 'CAL/123' },
  CALIBRATION_EQUIPMENT: { NOMENCLATURE: 'Pressure Gauge' },
});
const print = () => screen.getByRole('button', { name: 'Print' });
const fetch = () => fireEvent.click(screen.getByRole('button', { name: 'Fetch' }));
function open() {
  render(<MemoryRouter initialEntries={['/calibration/certificate?plant=3750&order=240000000004&lot=123']}><CalibrationCertificate /></MemoryRouter>);
}
beforeEach(() => { mocks.fetch.mockReset().mockResolvedValue(certificate()); vi.spyOn(window, 'print').mockImplementation(() => {}); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('does not print before any certificate is found', () => {
  open();
  fireEvent.click(print());
  expect(window.print).not.toHaveBeenCalled();
  expect(print()).toBeDisabled();
});

it('does not print when SAP returns no certificate data', async () => {
  mocks.fetch.mockImplementation(async () => mapCalibrationResponse('{}'));
  open(); fetch();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Fetch' })).toBeEnabled());
  fireEvent.click(print());
  expect(window.print).not.toHaveBeenCalled();
  expect(print()).toBeDisabled();
});

it('prints a successfully fetched certificate', async () => {
  open(); fetch();
  await waitFor(() => expect(print()).toBeEnabled());
  expect(screen.getByLabelText('certNo')).toHaveValue('CAL/123');
  fireEvent.click(print());
  expect(window.print).toHaveBeenCalledTimes(1);
});

it('blocks printing during a new lookup and after it finds no data, even after success', async () => {
  open(); fetch();
  await waitFor(() => expect(print()).toBeEnabled());
  let rejectFetch: ((reason: Error) => void) | undefined;
  mocks.fetch.mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectFetch = reject; }));
  fetch();
  fireEvent.click(print());
  expect(window.print).not.toHaveBeenCalled();
  expect(print()).toBeDisabled();
  rejectFetch?.(new Error('No data found'));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Fetch' })).toBeEnabled());
  fireEvent.click(print());
  expect(window.print).not.toHaveBeenCalled();
  expect(screen.getByLabelText('certNo')).toHaveValue('');
});

it.each(['Plant', 'Maintenance Order No', 'Inspection Lot No'])('does not print a certificate for a different %s', async label => {
  open(); fetch();
  await waitFor(() => expect(print()).toBeEnabled());
  fireEvent.change(screen.getByLabelText(label), { target: { value: '999' } });
  fireEvent.click(print());
  expect(window.print).not.toHaveBeenCalled();
  expect(print()).toBeDisabled();
});

it('does not print after Reset', async () => {
  open(); fetch();
  await waitFor(() => expect(print()).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
  fireEvent.click(print());
  expect(window.print).not.toHaveBeenCalled();
  expect(print()).toBeDisabled();
});
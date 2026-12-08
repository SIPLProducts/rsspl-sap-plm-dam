import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CalibrationCertificate from '@/pages/CalibrationCertificate';
import { mapCalibrationResponse } from '@/lib/sapCalibration';

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), plants: vi.fn() }));
vi.mock('@/lib/userManagementService', () => ({ fetchPlants: mocks.plants }));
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
beforeEach(() => { mocks.plants.mockReset().mockResolvedValue({ ok: true, connected: true, plants: [{ code: '0001', name: 'Werk 0001' }, { code: '3000', name: 'HO-Re Sustainability Limited' }] }); mocks.fetch.mockReset().mockResolvedValue(certificate()); vi.spyOn(window, 'print').mockImplementation(() => {}); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('does not print before any certificate is found', () => {
  open();
  fireEvent.click(print());
  expect(window.print).not.toHaveBeenCalled();
  expect(print()).toBeDisabled();
  expect(screen.queryByLabelText('certNo')).not.toBeInTheDocument();
});

it('does not print when SAP returns no certificate data', async () => {
  mocks.fetch.mockImplementation(async () => mapCalibrationResponse('{}'));
  open(); fetch();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Fetch' })).toBeEnabled());
  fireEvent.click(print());
  expect(window.print).not.toHaveBeenCalled();
  expect(print()).toBeDisabled();
  expect(screen.queryByLabelText('certNo')).not.toBeInTheDocument();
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
  expect(screen.queryByLabelText('certNo')).not.toBeInTheDocument();
});

it('keeps a failed lookup hidden until a successful retry and clears the error on Reset', async () => {
  mocks.fetch.mockRejectedValueOnce(new Error('Inspection lot status UD is missing'));
  open(); fetch();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Fetch' })).toBeEnabled());
  expect(screen.queryByLabelText('certNo')).not.toBeInTheDocument();
  expect(print()).toBeDisabled();
  fetch();
  await waitFor(() => expect(print()).toBeEnabled());
  expect(screen.getByLabelText('certNo')).toHaveValue('CAL/123');
  mocks.fetch.mockRejectedValueOnce(new Error('No data found'));
  fetch();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Fetch' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
  expect(screen.queryByLabelText('certNo')).not.toBeInTheDocument();
  expect(print()).toBeDisabled();
});

it.each(['Plant', 'Maintenance Order No', 'Inspection Lot No'])('does not print a certificate for a different %s', async label => {
  open(); fetch();
  await waitFor(() => expect(print()).toBeEnabled());
  if (label === 'Plant') { await screen.findByText('3000 – HO-Re Sustainability Limited'); fireEvent.change(screen.getByLabelText(label), { target: { value: '3000' } }); }
  else fireEvent.change(screen.getByLabelText(label), { target: { value: '999' } });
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

it('selects the SAP Plant from the dropdown and sends that code in the certificate lookup', async () => {
  open();
  await screen.findByText('3000 – HO-Re Sustainability Limited');
  fireEvent.change(screen.getByLabelText('Plant'), { target: { value: '0001' } });
  expect(screen.getByLabelText('Plant')).toHaveValue('0001');
  expect(mocks.plants).toHaveBeenCalledTimes(1);
  fetch();
  await waitFor(() => expect(mocks.fetch).toHaveBeenCalledWith({ orderType: 'ZM04', plant: '0001', order: '240000000004', lot: '123' }));
});

it('shows certificate dates as DD-MM-YYYY', () => {
  const r = mapCalibrationResponse({ CERTIFICATE_HEADER: { CERTIFICATE_NO: 'X', DATE_CALIBRATION: '2026-12-07', VALID_UPTO: '20271206', DATE_OF_ISSUE: '0000-00-00' }, PRT_EQUIPMENT: [{ VALIDITY: '2021-03-01' }] });
  expect(r.values.calDate).toBe('07-12-2026');
  expect(r.values.validUpto).toBe('06-12-2027');
  expect(r.values.issueDate).toBe('');
  expect(r.values.m0_validity).toBe('01-03-2021');
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { SapApiConfig } from '@/lib/sapConfig';
import { buildCancelConfirmationPayload, parseCancelConfirmationResult, pickCancelConfirmationConfig, pickCancelDisplayConfig, pickConfirmationDetailConfig, pickFetchDisplayConfig } from '@/lib/sapOrderConfirmation';
import OrderConfirmationCancel from '@/pages/OrderConfirmationCancel';
import { buildFetchDisplayOverview } from '@/lib/orderConfirmationDisplay';

const { call } = vi.hoisted(() => ({ call: vi.fn() }));
vi.mock('@/lib/sapConfig', async original => ({ ...await original<object>(), callSapViaProxy: call, fetchSapConfigs: async () => [] }));
const cfg = (action: string, extra = {}): SapApiConfig => ({ id: action, name: action, status: 'Active', method: 'PUT', endpointPath: '/dam/iw41/confirmation?sap-client=300', bodyTemplate: JSON.stringify({ ACTION: action, ...extra }) } as SapApiConfig);
const write = cfg('CANCEL_CONFIRMATION');
const read = cfg('FETCH_DISPLAY', { CANCEL: 'X' });
const reply = { action: 'CANCEL_CONFIRMATION', order: '210000000315', orderDescription: 'test for confirmation 1', confirmations: [], operationDetails: [], results: [{ confirmation: '136141', counter: '23', cancellationNo: '136141', cancellationCount: '29', status: 'SUCCESS', message: 'Confirmation cancelled successfully' }] };
const overview = { order: '210000000315', orderDescription: 'test for confirmation 1', confirmations: [{ operation: '0020' }, { confirmationNo: '136141', confirmationCounter: '23' }, { confirmationNo: '136141', confirmationCounter: '24' }] };
beforeEach(() => { localStorage.clear(); call.mockReset(); });
afterEach(cleanup);

describe('CANCEL_CONFIRMATION PUT', () => {
  it('prioritizes the highlighted description key regardless of response key order', () => {
    const group = buildFetchDisplayOverview({ ...overview, confirmations: [
      { operation: '0020', operationDescription: '', description: 'test for order confirmation 1512' },
      { confirmationNo: '136141', confirmationCounter: '23', operationDescription: 'Unrelated operation text', description: '3hrs completed' },
      { confirmationNo: '136141', confirmationCounter: '24', operationDescription: '', description: 'remaining 1hr' },
    ] })?.operations[0];
    expect(group?.description).toBe('test for order confirmation 1512');
    expect(group?.lines.map(line => line.description)).toEqual(['3hrs completed', 'remaining 1hr']);
  });
  it('preserves the existing operation alias only when description is absent', () => {
    const groups = buildFetchDisplayOverview({ ...overview, confirmations: [
      { operation: '0010', operationDescription: 'Existing alias' },
      { operation: '0020', operationDescription: 'Must not fill a blank', description: '' },
    ] })?.operations;
    expect(groups?.map(group => group.description)).toEqual(['Existing alias', '']);
  });
  it('reads each order descriptions from its matching response without changing lookup requests', async () => {
    localStorage.setItem('sap_api_configs', JSON.stringify([read, write]));
    call.mockImplementation(async (_config: SapApiConfig, payload: { ORDER: string }) => ({ status: 200, headers: {}, body: JSON.stringify({
      order: payload.ORDER, confirmations: payload.ORDER === '210000000315' ? [
        { operation: '0020', operationDescription: '', description: 'test for order confirmation 1512' },
        { confirmationNo: '136141', confirmationCounter: '23', description: '3hrs completed' },
        { confirmationNo: '136141', confirmationCounter: '24', description: 'remaining 1hr' },
      ] : [
        { operation: '0030', operationDescription: '', description: 'Second order operation' },
        { confirmationNo: '136142', confirmationCounter: '1', description: 'Second order confirmation' },
      ],
    }) }));
    render(<OrderConfirmationCancel />);
    fireEvent.change(screen.getByLabelText('Order'), { target: { value: '210000000315' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByText('3hrs completed');
    expect(screen.getByText('test for order confirmation 1512')).toBeInTheDocument();
    expect(screen.getByText('remaining 1hr')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Order'), { target: { value: '210000000316' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByText('Second order confirmation');
    expect(screen.queryByText('3hrs completed')).not.toBeInTheDocument();
    expect(call.mock.calls.map(([config, payload]) => [config.id, payload])).toEqual([
      [read.id, { ACTION: 'FETCH_DISPLAY', ORDER: '210000000315', CANCEL: 'X' }],
      [read.id, { ACTION: 'FETCH_DISPLAY', ORDER: '210000000316', CANCEL: 'X' }],
    ]);
  });
  it('maps each confirmation description separately from operation and record type text', () => {
    const response = { ...overview, confirmations: [
      { operation: '0020', description: 'Operation Description test' },
      { confirmationNo: '136141', confirmationCounter: '23', description: 'Work pending yet to confirm', recordType: 'I20', recordTypeDescription: 'Partial Confirmation' },
      { confirmationNo: '136141', confirmationCounter: '24', description: 'still 9 hour work', recordType: 'I40', recordTypeDescription: 'Final Confirmation' },
    ] };
    const group = buildFetchDisplayOverview(response)?.operations[0];
    expect(group?.description).toBe('Operation Description test');
    expect(group?.lines.map(line => line.description)).toEqual(['Work pending yet to confirm', 'still 9 hour work']);
    expect(group?.lines.map(line => line.typeText)).toEqual(['Partial Confirmation', 'Final Confirmation']);
  });
  it('keeps missing confirmation descriptions blank rather than using operation text', () => {
    const group = buildFetchDisplayOverview({ ...overview, confirmations: [
      { operation: '0020', description: 'Operation Description test' },
      { confirmationNo: '136141', confirmationCounter: '23', recordType: 'I20' },
    ] })?.operations[0];
    expect(group?.lines[0].description).toBe('');
  });
  it('sends the exact selected operation and counter with the entered reason', () => {
    expect(buildCancelConfirmationPayload(write, '210000000315', 'Incorrect confirmation posted', [{ operation: '0020', counter: '23' }])).toEqual({ ACTION: 'CANCEL_CONFIRMATION', ORDER: '210000000315', REASON: 'Incorrect confirmation posted', CONFIRMATIONS: [{ OPERATION: '0020', COUNTER: '23' }] });
  });
  it('preserves configured key casing and replaces samples without unrelated fields', () => {
    const template = { bodyTemplate: JSON.stringify({ action: 'CANCEL_CONFIRMATION', order: 'sample', reason: 'sample', confirmations: [{ operation: 'sample', counter: 'sample' }], CANCEL: 'X' }) };
    expect(buildCancelConfirmationPayload(template, '210000000315', 'Reason', [{ operation: '20', counter: '23' }])).toEqual({ action: 'CANCEL_CONFIRMATION', order: '210000000315', reason: 'Reason', confirmations: [{ operation: '0020', counter: '23' }] });
  });
  it('requires a nonblank reason before sending', () => {
    expect(() => buildCancelConfirmationPayload(write, '210000000315', ' ', [{ operation: '0020', counter: '23' }])).toThrow();
  });
  it('maps all sample result values and recognizes affirmative business success', () => {
    const parsed = parseCancelConfirmationResult(JSON.stringify(reply));
    expect(parsed).toMatchObject({ action: 'CANCEL_CONFIRMATION', order: '210000000315', orderDescription: 'test for confirmation 1', ok: true, hasSuccess: true });
    expect(parsed.rows).toEqual(reply.results);
  });
  it('does not report an empty or failed business result as success', () => {
    expect(parseCancelConfirmationResult({ ...reply, results: [] }).ok).toBe(false);
    expect(parseCancelConfirmationResult({ ...reply, results: [{ ...reply.results[0], status: 'ERROR', message: 'Cannot cancel' }] })).toMatchObject({ ok: false, hasSuccess: false, rows: [{ message: 'Cannot cancel' }] });
  });
  it('retains successful and failed rows on partial cancellation', () => {
    expect(parseCancelConfirmationResult({ ...reply, results: [...reply.results, { ...reply.results[0], counter: '24', status: 'ERROR' }] })).toMatchObject({ ok: false, hasSuccess: true });
  });
  it('keeps each action and the selected SAP environment isolated', () => {
    localStorage.setItem('sap_active_system', 'QAS');
    const display = cfg('FETCH_DISPLAY', { CANCEL: '' });
    const detail = cfg('FETCH_CONFIRMATION_DETAIL');
    const production = { ...write, system: 'PRD' };
    const quality = { ...write, system: 'QAS' };
    const configs = [production, read, display, detail, quality];
    expect(pickCancelConfirmationConfig(configs)).toBe(quality);
    expect(pickCancelDisplayConfig(configs)).toBe(read);
    expect(pickFetchDisplayConfig(configs)).toBe(display);
    expect(pickConfirmationDetailConfig(configs)).toBe(detail);
  });
  it('sends one PUT for only the checked line and reloads after SAP success', async () => {
    localStorage.setItem('sap_api_configs', JSON.stringify([read, write]));
    call.mockImplementation(async (config: SapApiConfig) => ({ status: 200, headers: {}, body: JSON.stringify(config.id === write.id ? reply : overview) }));
    render(<OrderConfirmationCancel />);
    fireEvent.change(screen.getByLabelText('Order'), { target: { value: '210000000315' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Select confirmation 0020 line 136141 / 23' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel Selected (1)' }));
    expect(await screen.findByRole('button', { name: 'Cancel confirmations' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'Incorrect confirmation posted' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel confirmations' }));
    await screen.findByText('Confirmation cancelled successfully');
    await waitFor(() => expect(call.mock.calls.filter(([c]) => c.id === read.id)).toHaveLength(2));
    const writes = call.mock.calls.filter(([c]) => c.id === write.id);
    expect(writes).toHaveLength(1);
    expect(writes[0][0].method).toBe('PUT');
    expect(writes[0][1]).toEqual({ ACTION: 'CANCEL_CONFIRMATION', ORDER: '210000000315', REASON: 'Incorrect confirmation posted', CONFIRMATIONS: [{ OPERATION: '0020', COUNTER: '23' }] });
  });
});
import { fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NotificationActionToolbar } from '@/components/shared/NotificationActionToolbar';

describe('Notification action presentation', () => {
  it('disables all actions without selection', () => {
    render(<NotificationActionToolbar />);
    expect(screen.getByRole('button', { name: 'Release' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Set Deletion Flag$/ })).toBeDisabled();
  });
  it('opens selected-record dialog without enabling execution', () => {
    render(<NotificationActionToolbar notificationNumber="110000000372" description="Live description" />);
    fireEvent.click(screen.getByRole('button', { name: /^Set Deletion Flag$/ }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Notification 110000000372');
    expect(screen.getByRole('dialog')).toHaveTextContent('does not permanently delete');
    expect(screen.getByRole('dialog')).toHaveTextContent('No changes will be sent');
    expect(screen.getAllByRole('button', { name: /^Set Deletion Flag$/ }).some(button => button.hasAttribute('disabled'))).toBe(true);
  });
  it('requires a live task sort number for task actions', () => {
    const { rerender } = render(<NotificationActionToolbar notificationNumber="110000000372" taskMode />);
    expect(screen.getByRole('button', { name: 'Release Task' })).toBeDisabled();
    rerender(<NotificationActionToolbar notificationNumber="110000000372" taskMode taskSortNumber="0001" />);
    fireEvent.click(screen.getByRole('button', { name: 'Release Task' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Task 0001');
  });
  it('supports clearing selection and enforces read-only mode', () => {
    const clear = vi.fn();
    render(<NotificationActionToolbar notificationNumber="110000000372" disabled onClear={clear} />);
    expect(screen.getByRole('button', { name: 'Complete' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Clear notification selection' }));
    expect(clear).toHaveBeenCalledOnce();
  });
  it('confirms only connected Postpone, locks duplicate submissions and displays SAP response', async () => {
    let finish: ((value: { success: boolean; message: string; data: unknown }) => void) | undefined;
    const postpone = vi.fn(() => new Promise<{ success: boolean; message: string; data: unknown }>(resolve => { finish = resolve; }));
    render(<NotificationActionToolbar notificationNumber="160000001186" onPostpone={postpone} />);
    fireEvent.click(screen.getByRole('button', { name: 'Postpone' }));
    const confirm = within(screen.getByRole('dialog')).getByRole('button', { name: 'Postpone' });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    expect(postpone).toHaveBeenCalledExactlyOnceWith('160000001186');
    expect(confirm).toBeDisabled();
    finish?.({ success: true, message: 'SAP postponed the selected record', data: { notificationStatus: 'NOPO' } });
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveTextContent('SAP postponed the selected record'));
    expect(screen.getByLabelText('SAP Postpone response')).toHaveTextContent('NOPO');
    expect(confirm).toBeDisabled();
  });
  it('confirms selected deletion flag once, retaining SAP statuses and separate refresh warnings', async () => {
    let finish: ((value: { success: boolean; message: string; data: unknown; refreshMessage?: string }) => void) | undefined;
    const flag = vi.fn(() => new Promise<{ success: boolean; message: string; data: unknown; refreshMessage?: string }>(resolve => { finish = resolve; }));
    const postpone = vi.fn();
    const { rerender } = render(<NotificationActionToolbar notificationNumber="987654321" onSetDeletionFlag={flag} onPostpone={postpone} />);
    fireEvent.click(screen.getByRole('button', { name: /^Set Deletion Flag$/ }));
    const confirm = within(screen.getByRole('dialog')).getByRole('button', { name: /^Set Deletion Flag$/ });
    expect(screen.getByRole('dialog')).toHaveTextContent('does not permanently delete');
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    expect(flag).toHaveBeenCalledExactlyOnceWith('987654321');
    expect(postpone).not.toHaveBeenCalled();
    expect(confirm).toBeDisabled();
    rerender(<NotificationActionToolbar onSetDeletionFlag={flag} />);
    finish?.({ success: true, message: 'SAP confirmed flagging', data: { notificationStatus: 'ATCO, NOCO, DLFL' }, refreshMessage: 'Table refresh failed' });
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveTextContent('SAP confirmed flagging'));
    expect(screen.getByLabelText('SAP Set Deletion Flag response')).toHaveTextContent('ATCO, NOCO, DLFL');
    expect(screen.getByRole('dialog')).toHaveTextContent('Table refresh failed');
  });
  it('cancels without writing and blocks confirmation after a selection change', () => {
    const flag = vi.fn();
    const { rerender } = render(<NotificationActionToolbar notificationNumber="123" onSetDeletionFlag={flag} />);
    fireEvent.click(screen.getByRole('button', { name: /^Set Deletion Flag$/ }));
    fireEvent.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: 'Close' })[0]);
    expect(flag).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /^Set Deletion Flag$/ }));
    rerender(<NotificationActionToolbar notificationNumber="456" onSetDeletionFlag={flag} />);
    const confirm = within(screen.getByRole('dialog')).getByRole('button', { name: /^Set Deletion Flag$/ });
    expect(confirm).toBeDisabled();
    fireEvent.click(confirm);
    expect(flag).not.toHaveBeenCalled();
    rerender(<NotificationActionToolbar notificationNumber="456" onSetDeletionFlag={flag} disabled />);
    expect(screen.getByRole('button', { name: /^Set Deletion Flag$/ })).toBeDisabled();
  });
  it('keeps Reset and task actions unconnected even when deletion flag is connected', () => {
    const flag = vi.fn();
    const { rerender } = render(<NotificationActionToolbar notificationNumber="123" onSetDeletionFlag={flag} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reset Deletion Flag' }));
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Reset Deletion Flag' })).toBeDisabled();
    expect(screen.getByRole('dialog')).toHaveTextContent('No changes will be sent');
    rerender(<NotificationActionToolbar notificationNumber="123" taskMode taskSortNumber="0001" onSetDeletionFlag={flag} />);
    fireEvent.click(screen.getByRole('button', { name: 'Release Task' }));
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Release Task' })).toBeDisabled();
    expect(flag).not.toHaveBeenCalled();
  });
  it('connects reset only to its selected-record handler and retains the response after selection clears', async () => {
    let finish: ((value: { success: boolean; message: string; data: unknown; refreshMessage?: string }) => void) | undefined;
    const reset = vi.fn(() => new Promise<{ success: boolean; message: string; data: unknown; refreshMessage?: string }>(resolve => { finish = resolve; }));
    const flag = vi.fn();
    const postpone = vi.fn();
    const { rerender } = render(<NotificationActionToolbar notificationNumber="987654321" onResetDeletionFlag={reset} onSetDeletionFlag={flag} onPostpone={postpone} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reset Deletion Flag' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('does not delete or recreate');
    const confirm = within(screen.getByRole('dialog')).getByRole('button', { name: 'Reset Deletion Flag' });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    expect(reset).toHaveBeenCalledExactlyOnceWith('987654321');
    expect(flag).not.toHaveBeenCalled();
    expect(postpone).not.toHaveBeenCalled();
    rerender(<NotificationActionToolbar onResetDeletionFlag={reset} />);
    finish?.({ success: true, message: 'SAP confirmed reset', data: { notificationStatus: 'ATCO, NOPR' }, refreshMessage: 'Table refresh failed' });
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveTextContent('SAP confirmed reset'));
    expect(screen.getByLabelText('SAP Reset Deletion Flag response')).toHaveTextContent('ATCO, NOPR');
    expect(screen.getByRole('dialog')).toHaveTextContent('Table refresh failed');
    expect(confirm).toBeDisabled();
  });
  it('blocks reset without selection, in read-only mode, after cancellation or changed selection', () => {
    const reset = vi.fn();
    const { rerender } = render(<NotificationActionToolbar onResetDeletionFlag={reset} />);
    expect(screen.getByRole('button', { name: 'Reset Deletion Flag' })).toBeDisabled();
    rerender(<NotificationActionToolbar notificationNumber="123" onResetDeletionFlag={reset} disabled />);
    expect(screen.getByRole('button', { name: 'Reset Deletion Flag' })).toBeDisabled();
    rerender(<NotificationActionToolbar notificationNumber="123" onResetDeletionFlag={reset} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reset Deletion Flag' }));
    fireEvent.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: 'Close' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Reset Deletion Flag' }));
    rerender(<NotificationActionToolbar notificationNumber="456" onResetDeletionFlag={reset} />);
    const confirm = within(screen.getByRole('dialog')).getByRole('button', { name: 'Reset Deletion Flag' });
    expect(confirm).toBeDisabled();
    fireEvent.click(confirm);
    expect(reset).not.toHaveBeenCalled();
  });
  it('never executes reset for task-mode actions', () => {
    const reset = vi.fn();
    render(<NotificationActionToolbar notificationNumber="123" taskMode taskSortNumber="0001" onResetDeletionFlag={reset} />);
    fireEvent.click(screen.getByRole('button', { name: 'Release Task' }));
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Release Task' })).toBeDisabled();
    expect(reset).not.toHaveBeenCalled();
  });
});
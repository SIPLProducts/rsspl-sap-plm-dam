import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NotificationActionToolbar } from '@/components/shared/NotificationActionToolbar';

describe('Notification action presentation', () => {
  it('disables all actions without selection', () => {
    render(<NotificationActionToolbar />);
    expect(screen.getByRole('button', { name: 'Release' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
  });
  it('opens selected-record dialog without enabling execution', () => {
    render(<NotificationActionToolbar notificationNumber="110000000372" description="Live description" />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Notification 110000000372');
    expect(screen.getByRole('dialog')).toHaveTextContent('does not permanently delete');
    expect(screen.getByRole('dialog')).toHaveTextContent('No changes will be sent');
    expect(screen.getAllByRole('button', { name: 'Delete' }).some(button => button.hasAttribute('disabled'))).toBe(true);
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
});
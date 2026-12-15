import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkOrderTechCompleteDialog } from '@/components/work-orders/WorkOrderTechCompleteDialog';

const props = () => ({
  open: true,
  orderNumber: '210000000009',
  notificationNumber: '110000000009',
  busy: false,
  onCancel: vi.fn(),
  onConfirm: vi.fn(),
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 15, 14, 42, 7));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Work Order Technical Completion dialog', () => {
  it('defaults the current reference date/time and submits edited values', () => {
    const current = props();
    const { rerender } = render(<WorkOrderTechCompleteDialog {...current} />);

    expect(screen.getByLabelText('Reference date')).toHaveTextContent('15.12.2026');
    expect(screen.getByLabelText('Reference time')).toHaveValue('14:42:07');

    fireEvent.click(screen.getByLabelText('Reference date'));
    fireEvent.click(screen.getByRole('gridcell', { name: '16' }));
    fireEvent.change(screen.getByLabelText('Reference time'), { target: { value: '09:08:07' } });
    fireEvent.click(screen.getByRole('button', { name: 'Technical Completion' }));

    expect(current.onConfirm).toHaveBeenCalledWith({ refDate: '20261216', refTime: '090807' });

    rerender(<WorkOrderTechCompleteDialog {...current} open={false} />);
    vi.setSystemTime(new Date(2026, 11, 17, 10, 11, 12));
    rerender(<WorkOrderTechCompleteDialog {...current} open />);
    expect(screen.getByLabelText('Reference date')).toHaveTextContent('17.12.2026');
    expect(screen.getByLabelText('Reference time')).toHaveValue('10:11:12');
  });

  it('cancels without submitting', () => {
    const current = props();
    render(<WorkOrderTechCompleteDialog {...current} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(current.onCancel).toHaveBeenCalledTimes(1);
    expect(current.onConfirm).not.toHaveBeenCalled();
  });

  it('blocks submission when SAP did not return a notification number', () => {
    const current = { ...props(), notificationNumber: ' ' };
    render(<WorkOrderTechCompleteDialog {...current} />);
    expect(screen.getByRole('alert')).toHaveTextContent('no Notification Number');
    expect(screen.getByRole('button', { name: 'Technical Completion' })).toBeDisabled();
    expect(current.onConfirm).not.toHaveBeenCalled();
  });

  it('disables the controls while submitting', () => {
    const current = { ...props(), busy: true };
    render(<WorkOrderTechCompleteDialog {...current} />);
    expect(screen.getByRole('button', { name: 'Technical Completion' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    expect(screen.getByLabelText('Reference time')).toBeDisabled();
  });
});

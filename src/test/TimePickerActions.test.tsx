import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SapTimeInput } from '@/components/shared/SapDateTimeInputs';
import { NotificationTimeInput } from '@/components/shared/NotificationDateTimeInput';
import { NotificationCompleteReferenceFields } from '@/components/shared/NotificationCompleteReferenceFields';
import OrderConfirmationTimeInput from '@/components/order-confirmation/OrderConfirmationTimeInput';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 23, 16, 30, 7));
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('application time picker actions', () => {
  it('Now refreshes only its field with local seconds and Done closes after applying it', () => {
    const change = vi.fn();
    const other = vi.fn();
    render(<><SapTimeInput aria-label="Reading time" value="01:02:03" onChange={change} /><SapTimeInput aria-label="Other time" value="04:05:06" onChange={other} /></>);
    fireEvent.click(screen.getByRole('button', { name: 'Open Reading time picker' }));
    fireEvent.click(screen.getByRole('button', { name: 'Now' }));
    expect(change).toHaveBeenLastCalledWith('16:30:07');
    expect(other).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Done' })).toBeVisible();
    vi.setSystemTime(new Date(2026, 11, 24, 1, 2, 3));
    fireEvent.click(screen.getByRole('button', { name: 'Now' }));
    expect(change).toHaveBeenLastCalledWith('01:02:03');
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('button', { name: 'Now' })).not.toBeInTheDocument();
  });

  it('Done commits a valid manual time', () => {
    const change = vi.fn();
    render(<SapTimeInput aria-label="Manual time" value="" onChange={change} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Manual time' }), { target: { value: '09:08' } });
    fireEvent.click(screen.getByRole('button', { name: 'Open Manual time picker' }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(change).toHaveBeenLastCalledWith('09:08:00');
    expect(screen.queryByRole('button', { name: 'Now' })).not.toBeInTheDocument();
  });

  it.each(['', '00:00:00', '24:00:00'])('open and Done preserve %s without an edit', value => {
    const change = vi.fn();
    render(<SapTimeInput aria-label="Existing time" value={value} onChange={change} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open Existing time picker' }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(change).not.toHaveBeenCalled();
  });

  it('does not open a disabled picker', () => {
    render(<SapTimeInput aria-label="Locked time" value="10:00:00" onChange={vi.fn()} disabled />);
    expect(screen.getByRole('button', { name: 'Open Locked time picker' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Now' })).not.toBeInTheDocument();
  });

  it('keeps Notification compact values unchanged on open/Done and uses HH:MM:SS for Now', () => {
    const change = vi.fn();
    render(<NotificationTimeInput aria-label="Notification time" value="173506" onChange={change} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open Notification time picker' }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(change).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Open Notification time picker' }));
    fireEvent.click(screen.getByRole('button', { name: 'Now' }));
    expect(change).toHaveBeenCalledWith('16:30:07');
  });

  it('stores completion Now as HHMMSS without changing the reference date', () => {
    const change = vi.fn();
    render(<NotificationCompleteReferenceFields value={{ refDate: '20261215', refTime: '144207' }} onChange={change} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open Reference time picker' }));
    fireEvent.click(screen.getByRole('button', { name: 'Now' }));
    expect(change).toHaveBeenCalledWith({ refDate: '20261215', refTime: '163007' });
  });

  it('retains compact Order Confirmation values and updates no paired date without onNow', () => {
    const change = vi.fn();
    const paired = vi.fn();
    render(<OrderConfirmationTimeInput label="Work Start Time" value="173506" onChange={change} />);
    fireEvent.click(screen.getByRole('button', { name: 'Choose Work Start Time' }));
    fireEvent.click(screen.getByRole('button', { name: 'Now' }));
    expect(change).toHaveBeenCalledWith('163007');
    expect(paired).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('button', { name: 'Now' })).not.toBeInTheDocument();
  });
});

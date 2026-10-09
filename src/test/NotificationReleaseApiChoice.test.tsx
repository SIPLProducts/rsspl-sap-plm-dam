import { fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationActionToolbar } from '@/components/shared/NotificationActionToolbar';

const alert = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock('@/lib/notificationActionAlert', () => ({ showNotificationActionAlert: alert }));
beforeEach(() => alert.mockClear());

// Native select adapter keeps these behavioral tests independent of portal layout in jsdom.
vi.mock('@/components/ui/select', () => ({
  Select: ({ value, onValueChange, disabled, children }: { value: string; onValueChange: (value: string) => void; disabled: boolean; children: React.ReactNode }) =>
    <select aria-label="Release API" value={value} disabled={disabled} onChange={event => onValueChange(event.target.value)}><option value="">Select an API</option>{children}</select>,
  SelectTrigger: () => null, SelectValue: () => null,
  SelectContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: React.ReactNode }) => <option value={value}>{children}</option>,
}));
const choices = [{ id: 'first', name: 'First Task Release', system: 'QAS' }, { id: 'second', name: 'Second Task Release', system: 'QAS' }];
const success = { success: true, message: 'SAP confirmed release', data: { taskStatus: 'TSRL' } };

describe('Release API confirmation choice', () => {
  it('requires a choice, sends only Task Release with selected dynamic IDs, and resets on reopening', async () => {
    const task = vi.fn().mockResolvedValue(success);
    const record = vi.fn();
    render(<NotificationActionToolbar notificationNumber="456" taskMode taskSortNumber="0003" onTaskRelease={task} onPutInProcess={record} getTaskReleaseApis={() => choices} />);
    fireEvent.click(screen.getByRole('button', { name: 'Release Task' }));
    const dialog = screen.getByRole('dialog');
    const confirm = within(dialog).getByRole('button', { name: 'Release Task' });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'second' } });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(alert).toHaveBeenCalledWith(success, undefined));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Release Task' })).toBeEnabled());
    expect(task).toHaveBeenCalledExactlyOnceWith('456', '0003', 'second');
    expect(record).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Release Task' }));
    expect(screen.getByRole('combobox')).toHaveValue('');
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Release Task' })).toBeDisabled();
  });
  it('automatically uses a single Notification Release API, never the task handler', async () => {
    const record = vi.fn().mockResolvedValue(success);
    const task = vi.fn();
    render(<NotificationActionToolbar notificationNumber="789" onPutInProcess={record} onTaskRelease={task} getNotificationReleaseApis={() => [{ id: 'record', name: 'Notification Put in Process' }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Release Notification' }));
    expect(screen.getByRole('dialog')).not.toHaveTextContent('Notification Release API');
    expect(screen.getByRole('dialog')).not.toHaveTextContent('Notification Put in Process');
    expect(screen.getByRole('dialog')).not.toHaveTextContent('SAP');
    expect(screen.getByRole('dialog')).toHaveTextContent('Put notification 789 in process?');
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Release Notification' }));
    await waitFor(() => expect(record).toHaveBeenCalledExactlyOnceWith('789', 'record'));
    expect(task).not.toHaveBeenCalled();
  });
  it('blocks an API removed after opening, with no handler invocation', async () => {
    let available = choices;
    const task = vi.fn();
    render(<NotificationActionToolbar notificationNumber="456" taskMode taskSortNumber="3" onTaskRelease={task} getTaskReleaseApis={() => available} />);
    fireEvent.click(screen.getByRole('button', { name: 'Release Task' }));
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'second' } });
    available = [];
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Release Task' }));
    await waitFor(() => expect(alert).toHaveBeenCalledWith(expect.objectContaining({ success: false, message: expect.stringContaining('No request was sent') }), undefined));
    expect(task).not.toHaveBeenCalled();
  });
  it('blocks missing APIs and cancellation without issuing writes', () => {
    const task = vi.fn();
    render(<NotificationActionToolbar notificationNumber="456" taskMode taskSortNumber="3" onTaskRelease={task} getTaskReleaseApis={() => []} />);
    fireEvent.click(screen.getByRole('button', { name: 'Release Task' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('No eligible Release API');
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Release Task' })).toBeDisabled();
    fireEvent.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: 'Close' })[0]);
    expect(task).not.toHaveBeenCalled();
  });
});
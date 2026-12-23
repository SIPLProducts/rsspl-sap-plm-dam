import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import Notifications from '@/pages/Notifications';
import { fetchNotificationDisplayData } from '@/lib/sapNotifications';

vi.mock('@/lib/sapNotifications', async original => ({
  ...await original<typeof import('@/lib/sapNotifications')>(),
  fetchNotificationDisplayData: vi.fn(),
}));
vi.mock('@/lib/roles', () => ({ useRole: () => ({ isReadOnly: false, hasAccess: () => true }) }));

const dismissActive = () => { toast.getToasts().forEach(item => toast.dismiss(item.id)); };
beforeEach(() => { dismissActive(); vi.clearAllMocks(); });
afterEach(() => { cleanup(); dismissActive(); });

describe('Single operation pop-up', () => {
  it('replaces older messages and keeps only the newest active', async () => {
    render(<Toaster />);
    act(() => { toast.success('First result'); toast.error('Latest result'); });
    await screen.findByText('Latest result');
    await waitFor(() => expect(toast.getToasts().map(t => 'title' in t ? t.title : '')).toEqual(['Latest result']));
    expect(document.querySelector('[data-sonner-toaster]')).toHaveAttribute('data-y-position', 'bottom');
    expect(document.querySelector('[data-sonner-toaster]')).toHaveAttribute('data-x-position', 'right');
    act(() => { toast.dismiss(); });
    await waitFor(() => expect(screen.queryByText('First result')).not.toBeInTheDocument());
  });

  it('does not stack repeated identical errors', async () => {
    render(<Toaster />);
    act(() => { toast.error('SAP refused the action'); toast.error('SAP refused the action'); });
    await waitFor(() => expect(toast.getToasts()).toHaveLength(1));
    await waitFor(() => expect(screen.getAllByText('SAP refused the action')).toHaveLength(1));
  });

  it.each(['Created notification 123', 'Updated notification 123'])('shows %s once without list-load success', async message => {
    vi.mocked(fetchNotificationDisplayData).mockResolvedValue({ rows: [], fields: [] } as Awaited<ReturnType<typeof fetchNotificationDisplayData>>);
    const success = vi.spyOn(toast, 'success');
    render(<MemoryRouter initialEntries={[{ pathname: '/notifications', state: { creationMessage: message } }]}><Notifications /></MemoryRouter>);
    await waitFor(() => expect(fetchNotificationDisplayData).toHaveBeenCalled());
    await waitFor(() => expect(success).toHaveBeenCalledTimes(1));
    expect(success).toHaveBeenCalledWith(message, { duration: 8000 });
    success.mockRestore();
  });

  it('still reports a list-read failure', async () => {
    vi.mocked(fetchNotificationDisplayData).mockRejectedValue(new Error('SAP read failed'));
    const error = vi.spyOn(toast, 'error');
    render(<MemoryRouter initialEntries={['/notifications']}><Notifications /></MemoryRouter>);
    await waitFor(() => expect(error).toHaveBeenCalledWith('SAP read failed'));
    error.mockRestore();
  });
});

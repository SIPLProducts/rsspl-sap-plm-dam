import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CreateNotification from '@/pages/CreateNotification';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ApiBusyIndicator } from '@/components/shared/ApiBusyIndicator';
import { beginSapRequest, getSapActivity, useSapBusy } from '@/lib/sapActivity';
import { callNotificationDisplay } from '@/lib/sapNotifications';
import { callChangeNotification } from '@/lib/sapNotificationChange';
import { callCreateNotification } from '@/lib/sapNotificationCreate';

const config = vi.hoisted(() => ({ id: 'change', name: 'Change Notification', method: 'PUT', status: 'Active', fields: [], bodyTemplate: '{"CHANGE":{"QMNUM":"","QMTXT":"","QMART":""}}' }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('@/lib/sapConfig', async original => ({ ...await original<typeof import('@/lib/sapConfig')>(), fetchSapConfigs: vi.fn().mockResolvedValue([]), fetchSapSystems: vi.fn().mockResolvedValue([]), fetchMiddlewareSettings: vi.fn().mockResolvedValue(null), loadSapConfigs: () => [config, { ...config, id: 'create', name: 'Create Notification', method: 'POST', bodyTemplate: '{"QMART":"","QMTXT":""}' }], findActiveConfig: () => config }));
vi.mock('@/lib/sapNotifications', async original => ({ ...await original<typeof import('@/lib/sapNotifications')>(), getNotificationConfig: vi.fn().mockResolvedValue({ id: 'get', method: 'GET' }), callNotificationDisplay: vi.fn() }));
vi.mock('@/lib/sapNotificationChange', async original => ({ ...await original<typeof import('@/lib/sapNotificationChange')>(), callChangeNotification: vi.fn() }));
vi.mock('@/lib/sapNotificationCreate', async original => ({ ...await original<typeof import('@/lib/sapNotificationCreate')>(), callCreateNotification: vi.fn(), validateCreateNotificationPayload: () => '' }));
vi.mock('@/lib/sapFunctionalLocationF4', () => ({ fetchFunctionalLocationF4Options: vi.fn().mockResolvedValue([]) }));
vi.mock('@/lib/sapNotificationCauseF4', async original => ({ ...await original<typeof import('@/lib/sapNotificationCauseF4')>(), fetchNotificationCauseF4: vi.fn().mockResolvedValue({ groups: [] }) }));
const reply = { status: 200, headers: {}, body: '[{"QMNUM":"456","QMART":"M2","QMTXT":"Live text"}]' };
const deferred = <T,>() => { let resolve!: (v: T) => void; const promise = new Promise<T>(done => { resolve = done; }); return { promise, resolve }; };
function Busy() { const activity = useSapBusy(); return <ApiBusyIndicator active={activity !== 'idle'} label={activity === 'processing' ? 'Saving...' : 'Loading...'} />; }
function open(path: string) { return render(<TooltipProvider><MemoryRouter initialEntries={[path]}><Busy /><Routes><Route path="/notifications/create" element={<CreateNotification />} /><Route path="/notifications/:notificationNumber" element={<CreateNotification />} /></Routes></MemoryRouter></TooltipProvider>); }
beforeEach(() => { vi.clearAllMocks(); localStorage.clear(); vi.mocked(callNotificationDisplay).mockResolvedValue(reply); });

describe('Notification Save progress ownership', () => {
  it('keeps Saving through precheck, write and verification with only one animated indicator', async () => {
    open('/notifications/456');
    await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live text'));
    const precheck = deferred<typeof reply>();
    const verification = deferred<typeof reply>();
    const write = deferred<any>();
    vi.mocked(callNotificationDisplay).mockReturnValueOnce(precheck.promise).mockReturnValueOnce(verification.promise);
    vi.mocked(callChangeNotification).mockReturnValueOnce(write.promise);
    fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Saving...');
    expect(screen.getByRole('button', { name: /^Save$/ })).toBeDisabled();
    expect(document.querySelectorAll('.animate-spin')).toHaveLength(1);
    const endRead = beginSapRequest('read');
    expect(getSapActivity()).toBe('processing');
    await act(async () => precheck.resolve(reply));
    await waitFor(() => expect(callChangeNotification).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('status')).toHaveTextContent('Saving...');
    await act(async () => write.resolve({ status: 200, headers: {}, body: '[{"STATUS":"TRUE","MSGTXT":"Saved"}]' }));
    await waitFor(() => expect(callNotificationDisplay).toHaveBeenCalledTimes(3));
    expect(screen.getByRole('status')).toHaveTextContent('Saving...');
    await act(async () => verification.resolve(reply));
    expect(getSapActivity()).toBe('loading');
    act(() => endRead());
    expect(getSapActivity()).toBe('idle');
  });
  it.each(['missing record', 'network rejection'])('clears Save activity after %s', async failure => {
    open('/notifications/456');
    await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live text'));
    if (failure === 'missing record') vi.mocked(callNotificationDisplay).mockResolvedValueOnce({ ...reply, body: '[]' });
    else vi.mocked(callNotificationDisplay).mockRejectedValueOnce(new Error('network rejection'));
    fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: /^Save$/ })).toBeEnabled());
    expect(getSapActivity()).toBe('idle');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
  it('uses one Saving indicator for Create and clears it after a rejected result', async () => {
    open('/notifications/create');
    fireEvent.change(screen.getByPlaceholderText('Describe the issue'), { target: { value: 'New notification' } });
    // Select a non-breakdown-required notification type using the existing control.
    fireEvent.change(screen.getByLabelText('Notification Type *'), { target: { value: 'M2' } });
    const write = deferred<any>();
    vi.mocked(callCreateNotification).mockReturnValueOnce(write.promise);
    fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Saving...');
    expect(document.querySelectorAll('.animate-spin')).toHaveLength(1);
    await act(async () => write.resolve({ status: 500, headers: {}, body: 'Rejected', business: { success: false, message: 'Rejected' } }));
    expect(getSapActivity()).toBe('idle');
    expect(screen.getByRole('button', { name: /^Save$/ })).toBeEnabled();
  });
});

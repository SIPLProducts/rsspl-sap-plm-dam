import { beforeEach, describe, expect, it, vi } from 'vitest';
import Swal from 'sweetalert2';
import { toast } from 'sonner';
import { showNotificationActionAlert } from '@/lib/notificationActionAlert';

vi.mock('sweetalert2', () => ({ default: { fire: vi.fn().mockResolvedValue({ isConfirmed: true }) } }));
vi.mock('sonner', () => ({ toast: { warning: vi.fn() } }));
beforeEach(() => vi.clearAllMocks());

describe('Notification message-only popup', () => {
  it.each(['PUT_IN_PROCESS', 'COMPLETE', 'POSTPONE', 'SET_DELETE_FLAG', 'RESET_DELETE_FLAG', 'TASK_RELEASE', 'TASK_COMPLETE'])('shows the dynamic %s message without response JSON', async action => {
    const message = `Live message ${action} for notification 987654 and task 42 <b>literal</b>`;
    await showNotificationActionAlert({ success: true, message, data: { action, privateField: 'not displayed' } });
    expect(Swal.fire).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ text: message, icon: 'success', confirmButtonText: 'OK', target: document.body }));
    const options = vi.mocked(Swal.fire).mock.calls[0]?.[0];
    expect(options).not.toHaveProperty('html');
    expect(options).not.toHaveProperty('footer');
    expect(JSON.stringify(options)).not.toContain('privateField');
  });
  it('preserves SAP rejection text and uses an error indicator', async () => {
    await showNotificationActionAlert({ success: false, message: 'SAP rejected task 93', data: {} });
    expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({ text: 'SAP rejected task 93', icon: 'error' }));
  });
  it('never invents success for a missing response message', async () => {
    await showNotificationActionAlert({ success: true, message: ' ', data: {} });
    expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({ text: expect.stringContaining('Check SAP'), icon: 'error' }));
  });
  it('hosts within the parent dialog and shows readback warning separately after dismissal', async () => {
    let dismiss: (() => void) | undefined;
    vi.mocked(Swal.fire).mockImplementationOnce(() => new Promise(resolve => { dismiss = () => resolve({ isConfirmed: true, isDenied: false, isDismissed: false }); }));
    const target = document.createElement('div');
    const pending = showNotificationActionAlert({ success: true, message: 'Confirmed by SAP', data: {}, refreshMessage: 'Readback unavailable' }, target);
    expect(toast.warning).not.toHaveBeenCalled();
    expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({ target, text: 'Confirmed by SAP', icon: 'success' }));
    dismiss?.();
    await pending;
    expect(toast.warning).toHaveBeenCalledExactlyOnceWith('Readback unavailable');
  });
});
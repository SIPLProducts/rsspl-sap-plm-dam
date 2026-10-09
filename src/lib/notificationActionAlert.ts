import Swal from 'sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';
import { toast } from 'sonner';

export type NotificationActionResult = { success: boolean; message: string; data: unknown; refreshMessage?: string };

/** Presentation only: success is decided by the existing SAP action transport. */
export async function showNotificationActionAlert(result: NotificationActionResult, target?: HTMLElement) {
  const hasMessage = typeof result.message === 'string' && Boolean(result.message.trim());
  await Swal.fire({
    text: hasMessage ? result.message : 'The action response contained no message. Check SAP before submitting again.',
    icon: hasMessage && result.success ? 'success' : 'error',
    confirmButtonText: 'OK',
    target: target || document.body,
    buttonsStyling: false,
    returnFocus: false,
    stopKeydownPropagation: true,
    allowOutsideClick: false,
    customClass: {
      container: 'notification-action-alert-container',
      popup: 'notification-action-alert',
      confirmButton: 'notification-action-alert-confirm',
    },
  });
  if (result.refreshMessage) toast.warning(result.refreshMessage);
}
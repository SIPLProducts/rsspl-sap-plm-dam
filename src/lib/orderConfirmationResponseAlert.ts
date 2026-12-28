import Swal from 'sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';

export type OrderConfirmationResponseAlert = {
  success: boolean;
  message: string;
};

/** Presentation only: show SAP's own response wording in the existing themed result-alert style. */
export async function showOrderConfirmationResponseAlert({ success, message }: OrderConfirmationResponseAlert) {
  await Swal.fire({
    icon: success ? 'success' : 'error',
    text: message.trim() || (success ? 'Confirmation saved' : 'SAP did not return a response message.'),
    confirmButtonText: 'OK',
    target: document.body,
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
}

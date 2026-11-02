import { useState } from 'react';
import Swal from 'sweetalert2';
import { CheckCircle2, Loader2, RotateCcw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { showNotificationActionAlert } from '@/lib/notificationActionAlert';
import { submitRlApproval, type RlApprovalAction } from '@/lib/sapRlApproval';

interface Props { rlNo: string; onDone: () => void | Promise<void> }

export function RlApprovalActions({ rlNo, onDone }: Props) {
  const [busy, setBusy] = useState<RlApprovalAction | null>(null);

  const run = async (action: RlApprovalAction) => {
    if (busy) return;
    const r = await Swal.fire({
      title: `${action} Requisition Letter`,
      text: `${action} Requisition Letter ${rlNo} in SAP?`,
      input: 'textarea',
      inputLabel: action === 'Reject' ? 'Remarks (required)' : 'Remarks (optional)',
      inputValidator: v => (action === 'Reject' && !String(v || '').trim() ? 'Please enter a reason for rejection.' : undefined),
      icon: 'question', showCancelButton: true, confirmButtonText: action, cancelButtonText: 'Cancel',
    });
    if (!r.isConfirmed) return;
    setBusy(action);
    try {
      const res = await submitRlApproval(action, rlNo, String(r.value || ''));
      await showNotificationActionAlert({ success: res.success, message: res.message, data: res });
      if (res.success) await onDone();
    } catch (err) {
      await showNotificationActionAlert({ success: false, message: err instanceof Error ? err.message : `${action} failed`, data: {} });
    } finally { setBusy(null); }
  };

  const icon = (a: RlApprovalAction, I: typeof CheckCircle2) => busy === a ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <I className="mr-2 h-4 w-4" />;
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="success" onClick={() => run('Approve')} disabled={!!busy}>{icon('Approve', CheckCircle2)}Approve</Button>
      <Button variant="destructive" onClick={() => run('Reject')} disabled={!!busy}>{icon('Reject', XCircle)}Reject</Button>
      <Button variant="outline" onClick={() => run('Revoke')} disabled={!!busy}>{icon('Revoke', RotateCcw)}Revoke</Button>
    </div>
  );
}

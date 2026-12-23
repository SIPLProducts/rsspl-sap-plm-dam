import { useEffect, useState } from 'react';
import { CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { NotificationCompleteReferenceFields } from '@/components/shared/NotificationCompleteReferenceFields';
import { RingSpinner } from '@/components/shared/RingSpinner';
import { currentCompleteReference, isValidCompleteReference, type NotificationCompleteReference } from '@/lib/sapNotificationComplete';

type WorkOrderTechCompleteDialogProps = {
  open: boolean;
  orderNumber: string;
  notificationNumber: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (reference: NotificationCompleteReference) => void;
};

export function WorkOrderTechCompleteDialog({ open, orderNumber, notificationNumber, busy, onCancel, onConfirm }: WorkOrderTechCompleteDialogProps) {
  const [reference, setReference] = useState<NotificationCompleteReference>(() => currentCompleteReference());

  useEffect(() => {
    if (open) setReference(currentCompleteReference());
  }, [open, orderNumber, notificationNumber]);

  const notification = notificationNumber.trim();
  const valid = Boolean(orderNumber.trim() && notification && isValidCompleteReference(reference));

  return (
    <Dialog open={open} onOpenChange={nextOpen => { if (!nextOpen && !busy) onCancel(); }}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] min-w-0 max-w-md gap-5 overflow-y-auto rounded-lg p-6">
        <DialogHeader className="space-y-2 text-left">
          <DialogTitle>Technical Completion</DialogTitle>
          <DialogDescription className="break-words">
            Work Order <span className="font-mono text-foreground">{orderNumber}</span>
            {' · '}Notification <span className="font-mono text-foreground">{notification || 'Not returned by SAP'}</span>
          </DialogDescription>
        </DialogHeader>
        <div className="min-w-0 [&>div]:grid-cols-1 sm:[&>div]:grid-cols-[8rem_1fr] [&_button#complete-ref-date]:w-full sm:[&_button#complete-ref-date]:w-44 [&_input]:w-full sm:[&_input]:w-44">
          <NotificationCompleteReferenceFields value={reference} onChange={setReference} disabled={busy} />
        </div>
        {!notification && <p role="alert" className="text-sm text-destructive">The selected Work Order has no Notification Number in the SAP response. No request can be sent.</p>}
        <DialogFooter className="gap-2 border-t border-border pt-4 sm:space-x-0">
          <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Cancel</Button>
          <Button type="button" variant="teal" disabled={!valid || busy} onClick={() => onConfirm(reference)}>
            {busy ? <RingSpinner className="mr-2 h-4 w-4" /> : <CheckCircle className="mr-2 h-4 w-4" />}
            Technical Completion
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

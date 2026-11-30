import { useEffect, useState } from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { buttonVariants } from '@/components/ui/button';

export type ConfirmOptions = { title: string; description?: string; confirmText?: string; cancelText?: string; destructive?: boolean };
type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

let open: ((p: Pending) => void) | null = null;

/** Promise-based app confirmation using the shared dialog; falls back to the browser prompt only if no host is mounted. */
export const confirmDialog = (options: ConfirmOptions): Promise<boolean> =>
  new Promise(resolve => {
    if (!open) { resolve(window.confirm(options.description ? `${options.title}\n\n${options.description}` : options.title)); return; }
    open({ ...options, resolve });
  });

export const confirmUnsavedLeave = () => confirmDialog({
  title: 'Leave without saving?', description: 'You have unsaved changes. They will be lost.', confirmText: 'Leave', cancelText: 'Stay', destructive: true,
});

export function ConfirmDialogHost() {
  const [pending, setPending] = useState<Pending | null>(null);
  useEffect(() => { open = setPending; return () => { open = null; }; }, []);
  const close = (ok: boolean) => { pending?.resolve(ok); setPending(null); };
  return (
    <AlertDialog open={!!pending} onOpenChange={o => { if (!o) close(false); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{pending?.title}</AlertDialogTitle>
          {pending?.description && <AlertDialogDescription>{pending.description}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => close(false)}>{pending?.cancelText || 'Cancel'}</AlertDialogCancel>
          <AlertDialogAction className={pending?.destructive ? buttonVariants({ variant: 'destructive' }) : undefined} onClick={() => close(true)}>
            {pending?.confirmText || 'Confirm'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

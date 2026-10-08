import { useState } from 'react';
import { Play, CircleCheck, Clock, Trash2, RotateCcw, X, CheckCheck, Unplug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';

const notificationActions = [
  { key: 'PUT_IN_PROCESS', label: 'Release', detail: 'Put in Process', icon: Play },
  { key: 'COMPLETE', label: 'Complete', detail: 'Complete Notification', icon: CircleCheck },
  { key: 'POSTPONE', label: 'Postpone', detail: 'Postpone Notification', icon: Clock },
  { key: 'SET_DELETE_FLAG', label: 'Delete', detail: 'Set Deletion Flag', icon: Trash2 },
  { key: 'RESET_DELETE_FLAG', label: 'Reset Deletion Flag', detail: 'Reset Deletion Flag', icon: RotateCcw },
];
const taskActions = [
  { key: 'TASK_RELEASE', label: 'Release Task', detail: 'Release Task', icon: Play },
  { key: 'TASK_COMPLETE', label: 'Complete Task', detail: 'Complete Task', icon: CircleCheck },
  { key: 'TASK_SUCCESS', label: 'Mark Successful', detail: 'Mark Task Successful', icon: CheckCheck },
];

type Props = {
  notificationNumber?: string;
  description?: string;
  status?: string;
  taskMode?: boolean;
  taskSortNumber?: string;
  disabled?: boolean;
  onClear?: () => void;
};

/** Presentation only: execution intentionally stays unavailable until SAP actions are connected. */
export function NotificationActionToolbar({ notificationNumber, description, status, taskMode = false, taskSortNumber, disabled, onClear }: Props) {
  const [actionKey, setActionKey] = useState<string | null>(null);
  const actions = taskMode ? taskActions : notificationActions;
  const action = actions.find(item => item.key === actionKey);
  const unavailable = disabled || !notificationNumber || (taskMode && !taskSortNumber);

  return <>
    <section aria-label={taskMode ? 'Selected task actions' : 'Selected notification actions'} className="min-w-0 border-y border-border bg-muted/30 px-4 py-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{taskMode ? 'Selected Task' : 'Selected Notification'}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-sm font-semibold font-mono text-foreground">{notificationNumber || 'None selected'}{taskMode && taskSortNumber ? ` / Task ${taskSortNumber}` : ''}</span>
            {status && <span className="text-xs text-muted-foreground break-words">{status}</span>}
          </div>
          {description && <p className="text-xs text-muted-foreground break-words">{description}</p>}
        </div>
        {notificationNumber && onClear && <Button aria-label="Clear notification selection" title="Clear selection" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={onClear}><X className="h-4 w-4" /></Button>}
      </div>
      <div className="flex flex-wrap gap-2">
        {actions.map(item => <Button key={item.key} variant="outline" size="sm" disabled={Boolean(unavailable)} title={item.detail} className={item.key === 'SET_DELETE_FLAG' ? 'text-destructive border-destructive/30 hover:text-destructive' : ''} onClick={() => setActionKey(item.key)}><item.icon className="h-3.5 w-3.5 mr-2" />{item.label}</Button>)}
      </div>
    </section>
    <Dialog open={Boolean(action && !unavailable)} onOpenChange={open => { if (!open) setActionKey(null); }}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{action?.detail}</DialogTitle><DialogDescription>Notification {notificationNumber}{taskSortNumber ? ` · Task ${taskSortNumber}` : ''}</DialogDescription></DialogHeader>
        {description && <p className="text-sm break-words">{description}</p>}
        {action?.key === 'SET_DELETE_FLAG' && <p className="text-sm text-muted-foreground">This marks the notification for deletion in SAP; it does not permanently delete the record.</p>}
        <div role="status" className="flex items-start gap-3 border border-border rounded-md bg-muted/30 p-3"><Unplug className="h-4 w-4 shrink-0 text-muted-foreground mt-0.5" /><p className="text-sm text-muted-foreground">SAP action is not connected yet. No changes will be sent.</p></div>
        <DialogFooter><Button variant="outline" onClick={() => setActionKey(null)}>Close</Button><Button disabled>{action?.label}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { showNotificationActionAlert, type NotificationActionResult } from '@/lib/notificationActionAlert';
import { Play, CircleCheck, Clock, Trash2, RotateCcw, X, CheckCheck, Unplug, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const notificationActions = [
  { key: 'PUT_IN_PROCESS', label: 'Release Notification', detail: 'Put in Process', icon: Play },
  { key: 'COMPLETE', label: 'Complete', detail: 'Complete Notification', icon: CircleCheck },
  { key: 'POSTPONE', label: 'Postpone', detail: 'Postpone Notification', icon: Clock },
  { key: 'SET_DELETE_FLAG', label: 'Set Deletion Flag', detail: 'Set Deletion Flag', icon: Trash2 },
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
  getNotificationReleaseApis?: () => { id: string; name: string; system?: string }[];
  getTaskReleaseApis?: () => { id: string; name: string; system?: string }[];
  onPutInProcess?: (notificationNumber: string, apiId?: string) => Promise<{ success: boolean; message: string; data: unknown; refreshMessage?: string }>;
  onComplete?: (notificationNumber: string) => Promise<{ success: boolean; message: string; data: unknown; refreshMessage?: string }>;
  onTaskComplete?: (notificationNumber: string, taskSortNumber: string) => Promise<{ success: boolean; message: string; data: unknown; refreshMessage?: string }>;
  onTaskRelease?: (notificationNumber: string, taskSortNumber: string, apiId?: string) => Promise<{ success: boolean; message: string; data: unknown; refreshMessage?: string }>;
  onPostpone?: (notificationNumber: string) => Promise<{ success: boolean; message: string; data: unknown }>;
  onSetDeletionFlag?: (notificationNumber: string) => Promise<{ success: boolean; message: string; data: unknown; refreshMessage?: string }>;
  onResetDeletionFlag?: (notificationNumber: string) => Promise<{ success: boolean; message: string; data: unknown; refreshMessage?: string }>;
};

/** Only explicitly connected actions can execute; other actions remain presentation-only. */
export function NotificationActionToolbar({ notificationNumber, description, status, taskMode = false, taskSortNumber, disabled, onClear, onPutInProcess, onComplete, onTaskComplete, onTaskRelease, onPostpone, onSetDeletionFlag, onResetDeletionFlag, getNotificationReleaseApis, getTaskReleaseApis }: Props) {
  const [actionKey, setActionKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const toolbar = useRef<HTMLElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [actionNumber, setActionNumber] = useState('');
  const [actionTaskNumber, setActionTaskNumber] = useState('');
  const [releaseApis, setReleaseApis] = useState<{ id: string; name: string; system?: string }[]>([]);
  const [apiId, setApiId] = useState('');
  useEffect(() => { setApiId(''); }, [notificationNumber, taskSortNumber, taskMode]);
  const submitting = useRef(false);
  const actions = taskMode ? taskActions : notificationActions;
  const action = actions.find(item => item.key === actionKey);
  const unavailable = disabled || !notificationNumber || (taskMode && !taskSortNumber);
  const taskHandler = action?.key === 'TASK_COMPLETE' ? onTaskComplete : action?.key === 'TASK_RELEASE' ? onTaskRelease : undefined;
  const handler = taskMode ? taskHandler ? (number: string) => action?.key === 'TASK_RELEASE' && apiId ? onTaskRelease?.(number, actionTaskNumber, apiId) : taskHandler(number, actionTaskNumber) : undefined : action?.key === 'PUT_IN_PROCESS' ? (apiId ? (number: string) => onPutInProcess?.(number, apiId) : onPutInProcess) : action?.key === 'COMPLETE' ? onComplete : action?.key === 'POSTPONE' ? onPostpone : action?.key === 'SET_DELETE_FLAG' ? onSetDeletionFlag : action?.key === 'RESET_DELETE_FLAG' ? onResetDeletionFlag : undefined;
  const connected = Boolean(handler);
  const releaseProvider = action?.key === 'TASK_RELEASE' ? getTaskReleaseApis : action?.key === 'PUT_IN_PROCESS' ? getNotificationReleaseApis : undefined;
  const needsApiChoice = Boolean(releaseProvider);
  const apiUnavailable = needsApiChoice && !releaseApis.some(api => api.id === apiId);
  const selectionChanged = actionNumber !== notificationNumber || (taskMode && actionTaskNumber !== taskSortNumber);
  const execute = async () => {
    if (!handler || unavailable || apiUnavailable || busy || submitting.current || selectionChanged) return;
    submitting.current = true;
    setBusy(true);
    let response: NotificationActionResult | undefined;
    try {
      if (releaseProvider && !releaseProvider().some(api => api.id === apiId)) throw new Error('The selected Release API is no longer available. Close and reopen the dialog. No request was sent.');
      response = await handler(actionNumber);
    }
    catch (error) { response = { success: false, message: error instanceof Error ? error.message : `${action?.detail || 'Action'} could not be confirmed. Check SAP before submitting again.`, data: null }; }
    try {
      if (response) {
        flushSync(() => setActionKey(null));
        // Wait for the exiting Radix confirmation/focus trap before opening the result.
        await new Promise<void>(resolve => window.setTimeout(resolve, 220));
        const parentDialog = toolbar.current?.closest<HTMLElement>('[role="dialog"]');
        await showNotificationActionAlert(response, parentDialog || undefined);
      }
    } finally {
      submitting.current = false;
      flushSync(() => setBusy(false));
      if (returnFocus.current?.isConnected) returnFocus.current.focus();
    }
  };

  return <>
    <section ref={toolbar} aria-label={taskMode ? 'Selected task actions' : 'Selected notification actions'} className="min-w-0 border-y border-border bg-muted/30 px-4 py-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{taskMode ? 'Selected Task' : 'Selected Notification'}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-sm font-semibold font-mono text-foreground">{notificationNumber || 'None selected'}{taskMode && taskSortNumber ? ` / Task ${taskSortNumber}` : ''}</span>
            {status && <span className="text-xs text-muted-foreground break-words">{status}</span>}
          </div>
          {description && <p className="text-xs text-muted-foreground break-words">{description}</p>}
        </div>
        {notificationNumber && onClear && <Button aria-label="Clear notification selection" title="Clear selection" variant="ghost" size="icon" className="h-8 w-8 shrink-0" disabled={busy} onClick={onClear}><X className="h-4 w-4" /></Button>}
      </div>
      <div className="flex flex-wrap gap-2">
        {actions.map(item => <Button key={item.key} variant="outline" size="sm" disabled={Boolean(unavailable || busy)} title={item.detail} className={item.key === 'SET_DELETE_FLAG' ? 'text-destructive border-destructive/30 hover:text-destructive' : ''} onClick={event => {
          if (submitting.current) return;
          returnFocus.current = event.currentTarget;
          const provider = item.key === 'TASK_RELEASE' ? getTaskReleaseApis : item.key === 'PUT_IN_PROCESS' ? getNotificationReleaseApis : undefined;
          const apis = provider?.() || [];
          setReleaseApis(apis);
          setApiId(apis.length === 1 ? apis[0].id : '');
          setActionNumber(notificationNumber || ''); setActionTaskNumber(taskSortNumber || ''); setActionKey(item.key);
        }}><item.icon className="h-3.5 w-3.5 mr-2" />{item.label}</Button>)}
      </div>
    </section>
    <Dialog open={Boolean(action && (!unavailable || busy))} onOpenChange={open => { if (!open && !busy) setActionKey(null); }}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{action?.detail}</DialogTitle><DialogDescription>Notification {actionNumber}{taskMode && actionTaskNumber ? ` · Task ${actionTaskNumber}` : ''}</DialogDescription></DialogHeader>
        {description && <p className="text-sm break-words">{description}</p>}
        {action?.key === 'SET_DELETE_FLAG' && <p className="text-sm text-muted-foreground">This marks the notification for deletion in SAP; it does not permanently delete the record.</p>}
        {action?.key === 'RESET_DELETE_FLAG' && <p className="text-sm text-muted-foreground">This clears the deletion flag in SAP; it does not delete or recreate the notification.</p>}
        {connected ? <>
          {needsApiChoice && <div className="space-y-2">
            <p className="text-sm font-medium" id="release-api-label">{taskMode ? 'Task Release API' : 'Notification Release API'}</p>
            {releaseApis.length > 1 ? <Select value={apiId} onValueChange={setApiId} disabled={busy || selectionChanged}>
              <SelectTrigger aria-labelledby="release-api-label" className="w-full"><SelectValue placeholder="Select an API" /></SelectTrigger>
              <SelectContent>{releaseApis.map(api => <SelectItem key={api.id} value={api.id}>{api.name}{api.system ? ` · ${api.system}` : ''}</SelectItem>)}</SelectContent>
            </Select> : <p className="text-sm text-muted-foreground break-words">{releaseApis[0] ? `${releaseApis[0].name}${releaseApis[0].system ? ` · ${releaseApis[0].system}` : ''}` : 'No eligible Release API is active for the selected SAP system.'}</p>}
          </div>}
          {<p className="text-sm text-muted-foreground">{taskMode ? `${action?.key === 'TASK_RELEASE' ? 'Release' : 'Complete'} task ${actionTaskNumber} of notification ${actionNumber} in SAP?` : action?.key === 'PUT_IN_PROCESS' ? `Put notification ${actionNumber} in process in SAP?` : `${action?.key === 'SET_DELETE_FLAG' ? 'Set deletion flag for' : action?.key === 'RESET_DELETE_FLAG' ? 'Reset deletion flag for' : action?.key === 'COMPLETE' ? 'Complete' : 'Postpone'} notification ${actionNumber} in SAP?`}</p>}
          {busy && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Waiting for SAP…</p>}

        </> : <div role="status" className="flex items-start gap-3 border border-border rounded-md bg-muted/30 p-3"><Unplug className="h-4 w-4 shrink-0 text-muted-foreground mt-0.5" /><p className="text-sm text-muted-foreground">SAP action is not connected yet. No changes will be sent.</p></div>}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setActionKey(null)}>Close</Button><Button disabled={!connected || Boolean(unavailable) || apiUnavailable || busy || selectionChanged} onClick={execute}>{busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}{action?.label}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
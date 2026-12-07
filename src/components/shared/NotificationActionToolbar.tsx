import { RingSpinner } from '@/components/shared/RingSpinner';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { showNotificationActionAlert, type NotificationActionResult } from '@/lib/notificationActionAlert';
import { MoreHorizontal, Play, CircleCheck, Clock, Trash2, RotateCcw, RotateCw, X, CheckCheck, Unplug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { NotificationCompleteReferenceFields } from '@/components/shared/NotificationCompleteReferenceFields';
import { currentCompleteReference, isValidCompleteReference, type NotificationCompleteReference } from '@/lib/sapNotificationComplete';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const notificationActions = [
  { key: 'PUT_IN_PROCESS', label: 'Put in Process', detail: 'Put in Process', icon: Play },
  { key: 'COMPLETE', label: 'Complete', detail: 'Complete Notification', icon: CircleCheck },
  { key: 'POSTPONE', label: 'Postpone', detail: 'Postpone Notification', icon: Clock },
  { key: 'SET_DELETE_FLAG', label: 'Set Deletion Flag', detail: 'Set Deletion Flag', icon: Trash2 },
  { key: 'RESET_DELETE_FLAG', label: 'Reset Deletion Flag', detail: 'Reset Deletion Flag', icon: RotateCcw },
  { key: 'PUT_IN_PROCESS_AGAIN', label: 'Put in Process Again', detail: 'Put in Process Again', icon: RotateCw },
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
  actionKeys?: string[];
  compact?: boolean;
  disabledReason?: string;
  onBusyChange?: (busy: boolean) => void;
  onClear?: () => void;
  getNotificationReleaseApis?: () => { id: string; name: string; system?: string }[];
  getTaskReleaseApis?: () => { id: string; name: string; system?: string }[];
  getActionApis?: (actionKey: string) => { id: string; name: string; system?: string }[];
  onPutInProcess?: (notificationNumber: string, apiId?: string) => Promise<{ success: boolean; message: string; data: unknown; refreshMessage?: string }>;
  onComplete?: (notificationNumber: string, apiId?: string, reference?: NotificationCompleteReference) => Promise<{ success: boolean; message: string; data: unknown; refreshMessage?: string }>;
  onTaskComplete?: (notificationNumber: string, taskSortNumber: string) => Promise<{ success: boolean; message: string; data: unknown; refreshMessage?: string }>;
  onTaskRelease?: (notificationNumber: string, taskSortNumber: string, apiId?: string) => Promise<{ success: boolean; message: string; data: unknown; refreshMessage?: string }>;
  onPostpone?: (notificationNumber: string, apiId?: string) => Promise<{ success: boolean; message: string; data: unknown }>;
  onSetDeletionFlag?: (notificationNumber: string, apiId?: string) => Promise<{ success: boolean; message: string; data: unknown; refreshMessage?: string }>;
  onResetDeletionFlag?: (notificationNumber: string, apiId?: string) => Promise<{ success: boolean; message: string; data: unknown; refreshMessage?: string }>;
};

/** Only explicitly connected actions can execute; other actions remain presentation-only. */
export function NotificationActionToolbar({ notificationNumber, description, status, taskMode = false, taskSortNumber, disabled, actionKeys, compact = false, disabledReason, onBusyChange, onClear, onPutInProcess, onComplete, onTaskComplete, onTaskRelease, onPostpone, onSetDeletionFlag, onResetDeletionFlag, getNotificationReleaseApis, getTaskReleaseApis, getActionApis }: Props) {
  const [actionKey, setActionKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const toolbar = useRef<HTMLElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const moreTrigger = useRef<HTMLButtonElement>(null);
  const [actionNumber, setActionNumber] = useState('');
  const [actionTaskNumber, setActionTaskNumber] = useState('');
  const [releaseApis, setReleaseApis] = useState<{ id: string; name: string; system?: string }[]>([]);
  const [apiId, setApiId] = useState('');
  useEffect(() => { setApiId(''); }, [notificationNumber, taskSortNumber, taskMode]);
  const submitting = useRef(false);
  const [completeRef, setCompleteRef] = useState<NotificationCompleteReference>(() => currentCompleteReference());
  const isCompleted = (status || '').toUpperCase().split(/[\s,]+/).includes('NOCO');
  const actions = (taskMode ? taskActions : notificationActions).filter(item => (!actionKeys || actionKeys.includes(item.key)) && (item.key !== 'PUT_IN_PROCESS_AGAIN' || isCompleted));
  const action = actions.find(item => item.key === actionKey);
  const unavailable = disabled || !notificationNumber || (taskMode && !taskSortNumber);
  const taskHandler = action?.key === 'TASK_COMPLETE' ? onTaskComplete : action?.key === 'TASK_RELEASE' ? onTaskRelease : undefined;
  const withApi = (fn?: (number: string, apiId?: string) => Promise<NotificationActionResult>) => fn ? (number: string) => fn(number, apiId || undefined) : undefined;
  const handler = taskMode ? taskHandler ? (number: string) => action?.key === 'TASK_RELEASE' && apiId ? onTaskRelease?.(number, actionTaskNumber, apiId) : taskHandler(number, actionTaskNumber) : undefined : (action?.key === 'PUT_IN_PROCESS' || action?.key === 'PUT_IN_PROCESS_AGAIN') ? (apiId ? (number: string) => onPutInProcess?.(number, apiId) : onPutInProcess) : (action?.key === 'COMPLETE' ? (onComplete ? (number: string) => onComplete(number, apiId || undefined, completeRef) : undefined) : withApi(action?.key === 'POSTPONE' ? onPostpone : action?.key === 'POSTPONE' ? onPostpone : action?.key === 'SET_DELETE_FLAG' ? onSetDeletionFlag : action?.key === 'RESET_DELETE_FLAG' ? onResetDeletionFlag : undefined));
  const connected = Boolean(handler);
  const providerFor = (key?: string) => key === 'TASK_RELEASE' ? getTaskReleaseApis : (key === 'PUT_IN_PROCESS' || key === 'PUT_IN_PROCESS_AGAIN') ? getNotificationReleaseApis : key && !taskMode && getActionApis ? () => getActionApis(key) : undefined;
  const releaseProvider = providerFor(action?.key);
  const isRelease = action?.key === 'TASK_RELEASE' || action?.key === 'PUT_IN_PROCESS' || action?.key === 'PUT_IN_PROCESS_AGAIN';
  const needsApiChoice = isRelease ? Boolean(releaseProvider) : releaseApis.length > 1;
  const apiUnavailable = needsApiChoice && !releaseApis.some(api => api.id === apiId);
  const refInvalid = !taskMode && action?.key === 'COMPLETE' && !isValidCompleteReference(completeRef);
  const selectionChanged = actionNumber !== notificationNumber || (taskMode && actionTaskNumber !== taskSortNumber);
  const execute = async () => {
    if (!handler || unavailable || apiUnavailable || refInvalid || busy || submitting.current || selectionChanged) return;
    submitting.current = true;
    onBusyChange?.(true);
    setBusy(true);
    let response: NotificationActionResult | undefined;
    try {
      if (needsApiChoice && releaseProvider && !releaseProvider().some(api => api.id === apiId)) throw new Error('The selected API is no longer available. Close and reopen the dialog. No request was sent.');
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
      onBusyChange?.(false);
      flushSync(() => setBusy(false));
      if (returnFocus.current?.isConnected) returnFocus.current.focus();
    }
  };

  const primaryKeys = ['PUT_IN_PROCESS', 'COMPLETE', 'TASK_RELEASE', 'TASK_COMPLETE', 'TASK_SUCCESS'];
  const secondary = compact ? actions.filter(item => !primaryKeys.includes(item.key)) : [];
  const openAction = (key: string, el: HTMLElement | null) => {
    if (submitting.current) return;
    returnFocus.current = el;
    const provider = providerFor(key);
    const apis = provider?.() || [];
    setReleaseApis(apis);
    setApiId(apis.length === 1 ? apis[0].id : '');
    setCompleteRef(currentCompleteReference()); setActionNumber(notificationNumber || ''); setActionTaskNumber(taskSortNumber || ''); setActionKey(key);
  };

  return <>
    <section ref={toolbar} aria-label={taskMode ? 'Selected task actions' : 'Selected notification actions'} className={compact ? 'min-w-0' : 'min-w-0 border-y border-border bg-muted/30 px-4 py-4 space-y-3'}>
      {!compact && <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{taskMode ? 'Selected Task' : 'Selected Notification'}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-sm font-semibold font-mono text-foreground">{notificationNumber || 'None selected'}{taskMode && taskSortNumber ? ` / Task ${taskSortNumber}` : ''}</span>
            {status && <span className="text-xs text-muted-foreground break-words">{status}</span>}
          </div>
          {description && <p className="text-xs text-muted-foreground break-words">{description}</p>}
        </div>
        {notificationNumber && onClear && <Button aria-label="Clear notification selection" title="Clear selection" variant="ghost" size="icon" className="h-8 w-8 shrink-0" disabled={busy} onClick={onClear}><X className="h-4 w-4" /></Button>}
      </div>}
      <div className="flex flex-wrap items-center gap-2">
        {(compact ? actions.filter(item => primaryKeys.includes(item.key)) : actions).map(item => <Button key={item.key} variant="outline" size="sm" disabled={Boolean(unavailable || busy)} title={unavailable && disabledReason ? disabledReason : item.detail} className={item.key === 'SET_DELETE_FLAG' ? 'text-destructive border-destructive/30 hover:text-destructive' : ''} onClick={event => openAction(item.key, event.currentTarget)}><item.icon className="h-3.5 w-3.5 mr-2" />{compact && item.key === 'PUT_IN_PROCESS' ? 'Release' : item.label}</Button>)}
        {compact && secondary.length > 0 && <DropdownMenu>
          <DropdownMenuTrigger asChild><Button ref={moreTrigger} aria-label="More notification actions" title={unavailable && disabledReason ? disabledReason : 'More actions'} variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {secondary.map(item => <DropdownMenuItem key={item.key} disabled={Boolean(unavailable || busy)} className={item.key === 'SET_DELETE_FLAG' ? 'text-destructive focus:text-destructive' : ''} onSelect={() => openAction(item.key, moreTrigger.current)}><item.icon className="h-3.5 w-3.5 mr-2" />{item.label}</DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>}
      </div>
    </section>
    <Dialog open={Boolean(action && (!unavailable || busy))} onOpenChange={open => { if (!open && !busy) setActionKey(null); }}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md gap-5 rounded-lg p-6">
        <DialogHeader className="flex-row items-start gap-3 space-y-0 text-left">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${action?.key === 'SET_DELETE_FLAG' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
            {action && <action.icon className="h-5 w-5" aria-hidden="true" />}
          </span>
          <div className="min-w-0 flex-1 space-y-2 pr-4">
            <DialogTitle className="leading-6 tracking-normal break-words">{action?.detail}</DialogTitle>
            <DialogDescription className="break-words">Notification <span className="font-mono text-foreground">{actionNumber}</span>{taskMode && actionTaskNumber ? ` · Task ${actionTaskNumber}` : ''}</DialogDescription>
          </div>
        </DialogHeader>
        {description && <p className="text-sm leading-6 text-foreground break-words">{description}</p>}
        {action?.key === 'SET_DELETE_FLAG' && <p className="text-sm leading-6 text-muted-foreground">This marks the notification for deletion; it does not permanently delete the record.</p>}
        {action?.key === 'RESET_DELETE_FLAG' && <p className="text-sm leading-6 text-muted-foreground">This clears the deletion flag; it does not delete or recreate the notification.</p>}
        {connected ? <>
          {needsApiChoice && releaseApis.length > 1 && <div className="space-y-2">
            <p className="text-sm font-medium" id="release-api-label">{isRelease ? (taskMode ? 'Task Release API' : 'Notification Release API') : `${action?.detail} API`}</p>
            <Select value={apiId} onValueChange={setApiId} disabled={busy || selectionChanged}>
              <SelectTrigger aria-labelledby="release-api-label" className="w-full"><SelectValue placeholder="Select an API" /></SelectTrigger>
              <SelectContent>{releaseApis.map(api => <SelectItem key={api.id} value={api.id}>{api.name}{api.system ? ` · ${api.system}` : ''}</SelectItem>)}</SelectContent>
            </Select>
          </div>}
          {needsApiChoice && releaseApis.length === 0 && <p role="status" className="text-sm leading-6 text-destructive">No eligible Release API is active for the selected system.</p>}
          {!taskMode && action?.key === 'COMPLETE' && <NotificationCompleteReferenceFields value={completeRef} onChange={setCompleteRef} disabled={busy} />}
          {<p className="text-sm leading-6 text-foreground break-words">{taskMode ? `${action?.key === 'TASK_RELEASE' ? 'Release' : 'Complete'} task ${actionTaskNumber} of notification ${actionNumber}?` : (action?.key === 'PUT_IN_PROCESS' || action?.key === 'PUT_IN_PROCESS_AGAIN') ? `Put notification ${actionNumber} in process?` : `${action?.key === 'SET_DELETE_FLAG' ? 'Set deletion flag for' : action?.key === 'RESET_DELETE_FLAG' ? 'Reset deletion flag for' : action?.key === 'COMPLETE' ? 'Complete' : 'Postpone'} notification ${actionNumber}?`}</p>}
          {busy && <p role="status" className="flex items-center gap-2 text-sm"><RingSpinner className="h-4 w-4 shrink-0 " />Processing…</p>}

        </> : <div role="status" className="flex items-start gap-2"><Unplug className="h-4 w-4 shrink-0 text-muted-foreground mt-1" /><p className="text-sm leading-6 text-muted-foreground">This action is not connected yet. No changes will be sent.</p></div>}
        {!taskMode && action?.key === 'COMPLETE' ? <DialogFooter className="gap-2 border-t border-border pt-4 sm:space-x-0">
          <Button size="icon" aria-label="Complete" title="Confirm" className="h-9 w-9" disabled={refInvalid || !connected || Boolean(unavailable) || apiUnavailable || busy || selectionChanged} onClick={execute}>{busy ? <RingSpinner className="h-4 w-4" /> : <CheckCheck className="h-4 w-4" />}</Button>
          <Button variant="outline" disabled title="Coming soon">Usage list</Button>
          <Button size="icon" variant="outline" aria-label="Cancel" title="Cancel" className="h-9 w-9 text-destructive border-destructive/30 hover:text-destructive" disabled={busy} onClick={() => setActionKey(null)}><X className="h-4 w-4" /></Button>
        </DialogFooter> : <DialogFooter className="gap-2 border-t border-border pt-4 sm:space-x-0"><Button variant="outline" disabled={busy} onClick={() => setActionKey(null)}>Close</Button><Button className="h-auto min-h-10 whitespace-normal" disabled={!connected || Boolean(unavailable) || apiUnavailable || busy || selectionChanged} onClick={execute}>{busy && <RingSpinner className="h-4 w-4 mr-2 shrink-0 " />}{action?.label}</Button></DialogFooter>}
      </DialogContent>
    </Dialog>
  </>;
}
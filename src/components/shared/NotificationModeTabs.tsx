import { confirmUnsavedLeave } from '@/components/shared/ConfirmDialog';
import { useNavigate } from 'react-router-dom';
import { FilePlus2, Pencil, Eye, ListChecks } from 'lucide-react';
import { cn } from '@/lib/utils';

export type NotificationMode = 'create' | 'edit' | 'display';
type TabKey = NotificationMode | 'actions';

type Props = { mode: TabKey; number?: string; state?: unknown; hasUnsavedChanges?: () => boolean };

const modes: { key: TabKey; label: string; icon: typeof Eye }[] = [
  { key: 'actions', label: 'Actions', icon: ListChecks },
  { key: 'create', label: 'Create', icon: FilePlus2 },
  { key: 'edit', label: 'Change', icon: Pencil },
  { key: 'display', label: 'Display', icon: Eye },
];

/** Route for each mode; Edit/Display without a number open the number entry. */
export const notificationModePath = (mode: NotificationMode, number?: string) => {
  if (mode === 'create') return '/notifications/create';
  if (!number) return mode === 'edit' ? '/notifications/edit' : '/notifications/display';
  return mode === 'edit' ? `/notifications/${number}` : `/notifications/${number}/display`;
};

export function NotificationModeTabs({ mode, number, state, hasUnsavedChanges }: Props) {
  const navigate = useNavigate();
  const go = async (target: TabKey) => {
    if (target === mode) return;
    if (hasUnsavedChanges?.() && !(await confirmUnsavedLeave())) return;
    if (target === 'actions') { navigate('/notifications'); return; }
    navigate(notificationModePath(target, target === 'create' ? undefined : number), { state });
  };
  return <nav aria-label="Notification mode" className="notification-mode-tabs flex max-w-full overflow-x-auto rounded-lg border w-fit border-border bg-card p-1 shadow-sm">
    {modes.map(({ key, label, icon: Icon }) => <button key={key} type="button" aria-current={key === mode ? 'page' : undefined} onClick={() => go(key)}
      className={cn('inline-flex h-9 items-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors',
        key === mode ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
      <Icon aria-hidden="true" className="h-4 w-4" />{label}
    </button>)}
  </nav>;
}

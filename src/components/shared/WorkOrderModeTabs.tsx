import { useNavigate } from 'react-router-dom';
import { FilePlus2, Pencil, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';

export type WorkOrderMode = 'list' | 'create' | 'edit' | 'display';

const modes: { key: Exclude<WorkOrderMode, 'list'>; label: string; icon: typeof Eye }[] = [
  { key: 'create', label: 'Create', icon: FilePlus2 },
  { key: 'edit', label: 'Edit', icon: Pencil },
  { key: 'display', label: 'Display', icon: Eye },
];

export const workOrderModePath = (mode: WorkOrderMode, number?: string) => {
  if (mode === 'list') return '/work-orders';
  if (mode === 'create') return '/work-orders/create';
  if (!number) return mode === 'edit' ? '/work-orders/edit' : '/work-orders/display';
  const id = encodeURIComponent(number);
  return mode === 'edit' ? `/work-orders/${id}` : `/work-orders/${id}/display`;
};

/** Presentation-only navigation between Work Order screens. */
export function WorkOrderModeTabs({ mode, number, state, compact }: { mode: WorkOrderMode; number?: string; state?: unknown; compact?: boolean }) {
  const navigate = useNavigate();
  const go = (target: WorkOrderMode) => {
    if (target !== mode) navigate(workOrderModePath(target, target === 'create' || target === 'list' ? undefined : number), { state });
  };
  return <nav aria-label="Work order mode" className="flex flex-wrap items-center gap-2">
    <div className={cn('inline-flex border border-border bg-card', compact ? 'rounded-md p-0.5' : 'rounded-lg p-1 shadow-sm')}>
      {modes.map(({ key, label, icon: Icon }) => <button key={key} type="button" aria-current={key === mode ? 'page' : undefined} onClick={() => go(key)}
        className={cn('inline-flex items-center rounded-md font-semibold transition-colors', compact ? 'h-6 gap-1 px-2 text-[11px]' : 'h-9 gap-2 px-4 text-sm',
          key === mode ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
        <Icon aria-hidden="true" className={compact ? 'h-3 w-3' : 'h-4 w-4'} />{label}
      </button>)}
    </div>
  </nav>;
}

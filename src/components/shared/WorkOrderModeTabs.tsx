import { useNavigate } from 'react-router-dom';
import { FilePlus2, Pencil, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';

export type WorkOrderMode = 'list' | 'create' | 'edit' | 'display';

const modes: { key: Exclude<WorkOrderMode, 'list'>; label: string; icon: typeof Eye }[] = [
  { key: 'create', label: 'Create', icon: FilePlus2 },
  { key: 'edit', label: 'Edit', icon: Pencil },
  { key: 'display', label: 'Display', icon: Eye },
];

const modeColors: Record<Exclude<WorkOrderMode, 'list'>, string> = {
  create: 'from-btn-success to-btn-success-2 ring-btn-success shadow-btn-success/40',
  edit: 'from-btn-violet to-btn-violet-2 ring-btn-violet shadow-btn-violet/40',
  display: 'from-btn-info to-btn-info-2 ring-btn-info shadow-btn-info/40',
};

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
    <div className={cn('inline-flex', compact ? 'gap-1.5' : 'gap-2')}>
      {modes.map(({ key, label, icon: Icon }) => <button key={key} type="button" aria-current={key === mode ? 'page' : undefined} onClick={() => go(key)}
        className={cn('inline-flex items-center rounded-md font-semibold text-white bg-gradient-to-br transition-all hover:brightness-110', compact ? 'h-7 gap-1.5 px-2.5 text-[13px]' : 'h-10 gap-2 px-4 text-sm',
          modeColors[key], key === mode ? 'ring-2 ring-offset-1 ring-offset-background shadow-lg' : 'opacity-85 shadow-sm')}>
        <Icon aria-hidden="true" className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />{label}
      </button>)}
    </div>
  </nav>;
}

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Priority, OrderStatus, NotificationStatus } from '@/types/sap';
import { STATUS_LABELS, NOTIF_STATUS_LABELS, PRIORITY_LABELS } from '@/types/sap';

export function StatusBadge({ status }: { status: OrderStatus }) {
  const colorMap: Record<OrderStatus, string> = {
    CRTD: 'bg-blue-100 text-blue-700 border-blue-200',
    REL: 'bg-amber-100 text-amber-700 border-amber-200',
    PCNF: 'bg-cyan-100 text-cyan-700 border-cyan-200',
    CNF: 'bg-green-100 text-green-700 border-green-200',
    TECO: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    CLSD: 'bg-gray-100 text-gray-600 border-gray-200',
  };
  return (
    <Badge variant="outline" className={cn('text-[11px] font-medium', colorMap[status])}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}

export function NotifStatusBadge({ status }: { status: NotificationStatus }) {
  const colorMap: Record<NotificationStatus, string> = {
    OSNO: 'bg-red-100 text-red-700 border-red-200',
    ORNO: 'bg-amber-100 text-amber-700 border-amber-200',
    NOPR: 'bg-green-100 text-green-700 border-green-200',
    NOCO: 'bg-gray-100 text-gray-600 border-gray-200',
    NOPO: 'bg-muted text-muted-foreground border-border',
  };
  return (
    <Badge variant="outline" className={cn('text-[11px] font-medium', colorMap[status])}>
      {NOTIF_STATUS_LABELS[status]}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const colorMap: Record<Priority, string> = {
    '1': 'bg-red-100 text-red-700 border-red-200',
    '2': 'bg-amber-100 text-amber-700 border-amber-200',
    '3': 'bg-blue-100 text-blue-700 border-blue-200',
    '4': 'bg-green-100 text-green-700 border-green-200',
  };
  return (
    <Badge variant="outline" className={cn('text-[11px] font-medium', colorMap[priority])}>
      {PRIORITY_LABELS[priority]}
    </Badge>
  );
}

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}

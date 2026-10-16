import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Props = { number: string; type: string; description: string; status: string; order: string };

export function NotificationHeader({ number, type, description, status, order }: Props) {
  return <section aria-label="Notification header" className="notification-header grid min-w-0 grid-cols-1 gap-4 border-t border-border/70 bg-muted/30 px-4 py-4 text-sm sm:grid-cols-2 sm:px-6 xl:grid-cols-[minmax(0,2.4fr)_minmax(0,1.2fr)_minmax(0,0.8fr)]">
    <div className="notification-header-cell min-w-0 space-y-1.5">
      <Label htmlFor="notification-header-number" className="text-xs">Notification</Label>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_4rem] gap-1.5 sm:grid-cols-[9rem_4rem_minmax(0,1fr)]">
        <Input id="notification-header-number" readOnly value={number} className="h-9 min-w-0 font-mono text-sm font-semibold" />
        <Input aria-label="Notification type" readOnly value={type} className="h-9 min-w-0 text-sm font-semibold" />
        <Input aria-label="Notification short description" readOnly value={description} title={description} className="col-span-2 h-9 min-w-0 text-sm sm:col-span-1" />
      </div>
    </div>
    <div className="notification-header-cell min-w-0 space-y-1.5">
      <Label htmlFor="notification-header-status" className="text-xs">Notific. Status</Label>
      <Input id="notification-header-status" readOnly value={status} title={status} className="notification-status-chip h-9 min-w-0 text-sm font-semibold" />
    </div>
    <div className="notification-header-cell min-w-0 space-y-1.5">
      <Label htmlFor="notification-header-order" className="text-xs">Order</Label>
      <Input id="notification-header-order" readOnly value={order} className="h-9 min-w-0 font-mono text-sm" />
    </div>
  </section>;
}

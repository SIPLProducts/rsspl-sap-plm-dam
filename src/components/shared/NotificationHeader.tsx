import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Props = { number: string; type: string; description: string; status: string; order: string };

export function NotificationHeader({ number, type, description, status, order }: Props) {
  return <section aria-label="Notification header" className="space-y-2 pb-1 text-sm">
    <div className="grid min-w-0 grid-cols-1 items-center gap-2 sm:grid-cols-[7rem_minmax(0,1fr)]">
      <Label htmlFor="notification-header-number" className="text-xs">Notification</Label>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_4rem] gap-1 sm:grid-cols-[9rem_4rem_minmax(0,1fr)]">
        <Input id="notification-header-number" readOnly value={number} className="h-8 min-w-0 bg-muted/30 font-mono text-sm" />
        <Input aria-label="Notification type" readOnly value={type} className="h-8 min-w-0 bg-muted/30 text-sm" />
        <Input aria-label="Notification short description" readOnly value={description} title={description} className="col-span-2 h-8 min-w-0 bg-muted/30 text-sm sm:col-span-1" />
      </div>
    </div>
    <div className="grid min-w-0 grid-cols-1 items-center gap-2 sm:grid-cols-[7rem_minmax(0,1fr)]">
      <Label htmlFor="notification-header-status" className="text-xs">Notific. Status</Label>
      <Input id="notification-header-status" readOnly value={status} title={status} className="h-8 min-w-0 bg-muted/30 text-sm sm:max-w-lg" />
    </div>
    <div className="grid min-w-0 grid-cols-1 items-center gap-2 sm:grid-cols-[7rem_minmax(0,1fr)]">
      <Label htmlFor="notification-header-order" className="text-xs">Order</Label>
      <Input id="notification-header-order" readOnly value={order} className="h-8 min-w-0 bg-muted/30 font-mono text-sm sm:max-w-36" />
    </div>
  </section>;
}

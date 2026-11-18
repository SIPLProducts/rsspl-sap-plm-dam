import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Props = { number: string; type: string; description: string; status: string; order: string; companyCode?: string; maintPlant?: string };

export function NotificationHeader({ number, type, description, status, order, companyCode = '', maintPlant = '' }: Props) {
  return <section aria-label="Notification header" className="notification-header grid min-w-0 grid-cols-3 gap-4 px-4 pb-4 text-sm sm:px-6 md:grid-cols-[minmax(0,2fr)_repeat(5,minmax(0,1fr))]">
    <div className="notification-header-cell notification-header-primary col-span-3 min-w-0 md:col-span-1">
      <Label htmlFor="notification-header-number" className="text-xs">Notification</Label>
      <Input id="notification-header-number" readOnly value={number} placeholder="New" className="notification-header-number font-mono" />
      <Input aria-label="Notification short description" readOnly value={description} title={description} className="notification-header-text" />
    </div>
    <div className="notification-header-cell min-w-0">
      <Label className="text-xs">Type</Label>
      <Input aria-label="Notification type" readOnly value={type} className="notification-header-text font-semibold" />
    </div>
    <div className="notification-header-cell min-w-0">
      <Label htmlFor="notification-header-status" className="text-xs">Notific. Status</Label>
      <Input id="notification-header-status" readOnly value={status} title={status} className="notification-status-chip" />
    </div>
    <div className="notification-header-cell min-w-0">
      <Label htmlFor="notification-header-order" className="text-xs">Order</Label>
      <Input id="notification-header-order" readOnly value={order} className="notification-header-text font-mono" />
    </div>
    <div className="notification-header-cell min-w-0">
      <Label htmlFor="notification-header-company" className="text-xs">Company Code</Label>
      <Input id="notification-header-company" readOnly value={companyCode} className="notification-header-text font-mono" />
    </div>
    <div className="notification-header-cell min-w-0">
      <Label htmlFor="notification-header-plant" className="text-xs">Maintenance Plant</Label>
      <Input id="notification-header-plant" readOnly value={maintPlant} className="notification-header-text font-mono" />
    </div>
  </section>;
}

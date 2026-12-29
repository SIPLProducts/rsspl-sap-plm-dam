import { useAppBack } from '@/hooks/useAppBack';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { notificationModePath } from '@/components/shared/NotificationModeTabs';

/** Edit or Display opened without a number: ask for one, then open that mode. */
export default function NotificationNumberEntry({ mode }: { mode: 'edit' | 'display' }) {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/notifications');
  const [number, setNumber] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = number.trim();
    if (value) navigate(notificationModePath(mode, value));
  };
  return <div className="notification-screen min-w-0 space-y-5">
    <form onSubmit={submit} className="mx-auto mt-6 w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-foreground">{mode === 'edit' ? 'Change Notification' : 'Display Notification'}</h1>
        <p className="text-sm text-muted-foreground">{mode === 'edit' ? 'Enter a notification number to open it for changes.' : 'Enter a notification number to view it read-only.'}</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="notification-number-entry" className="text-xs">Notification number</Label>
        <Input id="notification-number-entry" value={number} onChange={event => setNumber(event.target.value)} placeholder="Enter notification number" />
      </div>
      <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,1fr)] gap-2">
        <Button type="submit" className="w-full" disabled={!number.trim()}>Open</Button>
        <Button type="button" variant="outline" className="w-full px-2" onClick={returnToPrevious}>Cancel</Button>
      </div>
    </form>
  </div>;
}

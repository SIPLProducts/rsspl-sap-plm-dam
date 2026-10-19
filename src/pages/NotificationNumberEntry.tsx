import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { NotificationModeTabs, notificationModePath } from '@/components/shared/NotificationModeTabs';

/** Edit or Display opened without a number: ask for one, then open that mode. */
export default function NotificationNumberEntry({ mode }: { mode: 'edit' | 'display' }) {
  const navigate = useNavigate();
  const [number, setNumber] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = number.trim();
    if (value) navigate(notificationModePath(mode, value));
  };
  return <div className="notification-screen min-w-0 space-y-5">
    <NotificationModeTabs mode={mode} />
    <form onSubmit={submit} className="max-w-md space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm">
      <h1 className="text-foreground">{mode === 'edit' ? 'Edit Notification' : 'Display Notification'}</h1>
      <div className="space-y-1.5">
        <Label htmlFor="notification-number-entry" className="text-xs">Notification number</Label>
        <Input id="notification-number-entry" value={number} onChange={event => setNumber(event.target.value)} placeholder="Enter notification number" />
      </div>
      <Button type="submit" disabled={!number.trim()}>Open</Button>
    </form>
  </div>;
}

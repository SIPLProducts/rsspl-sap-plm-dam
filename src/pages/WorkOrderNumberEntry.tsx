import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { WorkOrderModeTabs, workOrderModePath } from '@/components/shared/WorkOrderModeTabs';

export default function WorkOrderNumberEntry({ mode }: { mode: 'edit' | 'display' }) {
  const navigate = useNavigate();
  const [number, setNumber] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = number.trim();
    if (value) navigate(workOrderModePath(mode, value));
  };
  return <div className="min-w-0 space-y-5">
    <WorkOrderModeTabs mode={mode} />
    <form onSubmit={submit} className="max-w-md space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm">
      <h1 className="text-lg font-semibold text-foreground">{mode === 'edit' ? 'Edit Work Order' : 'Display Work Order'}</h1>
      <div className="space-y-1.5">
        <Label htmlFor="work-order-number-entry" className="text-xs">Work order number</Label>
        <Input id="work-order-number-entry" value={number} onChange={event => setNumber(event.target.value)} placeholder="Enter work order number" />
      </div>
      <Button type="submit" disabled={!number.trim()}>Open</Button>
    </form>
  </div>;
}

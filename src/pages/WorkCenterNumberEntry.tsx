import { useAppBack } from '@/hooks/useAppBack';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Factory } from 'lucide-react';

export default function WorkCenterNumberEntry({ mode }: { mode: 'edit' | 'display' }) {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/work-centres');
  const [arbpl, setArbpl] = useState('');
  const [werks, setWerks] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const id = arbpl.trim();
    if (!id) return;
    const plant = werks.trim();
    navigate(`/work-centres/${mode}/${encodeURIComponent(id)}${plant ? `?werks=${encodeURIComponent(plant)}` : ''}`);
  };
  return <div className="min-w-0 space-y-5">
    <form onSubmit={submit} className="mx-auto mt-6 w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-primary/10 p-2 text-primary"><Factory className="h-5 w-5" /></div>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-foreground">{mode === 'edit' ? 'Change Work Centre' : 'Display Work Centre'}</h1>
          <p className="text-sm text-muted-foreground">{mode === 'edit' ? 'Enter a work centre to open it for changes.' : 'Enter a work centre to view it read-only.'}</p>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="wc-entry" className="text-xs">Work Centre</Label>
        <Input id="wc-entry" value={arbpl} onChange={e => setArbpl(e.target.value)} placeholder="Enter work centre" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="wc-plant" className="text-xs">Plant — optional</Label>
        <Input id="wc-plant" value={werks} onChange={e => setWerks(e.target.value)} placeholder="Enter plant" />
      </div>
      <Button type="button" variant="outline" onClick={returnToPrevious}>Cancel</Button>
      <Button type="submit" className="w-full" disabled={!arbpl.trim()}>Open</Button>
    </form>
  </div>;
}

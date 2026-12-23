import { useAppBack } from '@/hooks/useAppBack';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { MapPin } from 'lucide-react';

export default function FunctionalLocationNumberEntry({ mode }: { mode: 'edit' | 'display' }) {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/functional-locations');
  const [value, setValue] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const id = value.trim();
    if (id) navigate(`/functional-locations/${encodeURIComponent(id)}${mode === 'display' ? '/display' : ''}`);
  };
  return <div className="min-w-0 space-y-5">
    <form onSubmit={submit} className="mx-auto mt-6 w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-primary/10 p-2 text-primary"><MapPin className="h-5 w-5" /></div>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-foreground">{mode === 'edit' ? 'Change Functional Location' : 'Display Functional Location'}</h1>
          <p className="text-sm text-muted-foreground">{mode === 'edit' ? 'Enter a functional location to open it for changes.' : 'Enter a functional location to view it read-only.'}</p>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="floc-entry" className="text-xs">Functional location</Label>
        <Input id="floc-entry" value={value} onChange={e => setValue(e.target.value)} placeholder="Enter functional location" />
      </div>
      <Button type="button" variant="outline" onClick={returnToPrevious}>Cancel</Button>
      <Button type="submit" className="w-full" disabled={!value.trim()}>Open</Button>
    </form>
  </div>;
}

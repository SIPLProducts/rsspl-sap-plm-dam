import { useAppBack } from '@/hooks/useAppBack';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export default function EquipmentNumberEntry({ mode }: { mode: 'edit' | 'display' }) {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/equipment');
  const [number, setNumber] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = number.trim();
    if (value) navigate(`/equipment/${encodeURIComponent(value)}${mode === 'display' ? '/display' : ''}`);
  };
  return <div className="min-w-0 space-y-5">
    <form onSubmit={submit} className="mx-auto mt-6 w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-foreground">{mode === 'edit' ? 'Change Equipment' : 'Display Equipment'}</h1>
        <p className="text-sm text-muted-foreground">{mode === 'edit' ? 'Enter an equipment number to open it for changes.' : 'Enter an equipment number to view it read-only.'}</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="equipment-number-entry" className="text-xs">Equipment number</Label>
        <Input id="equipment-number-entry" value={number} onChange={event => setNumber(event.target.value)} placeholder="Enter equipment number" />
      </div>
      <Button type="button" variant="outline" onClick={returnToPrevious}>Cancel</Button>
      <Button type="submit" className="w-full" disabled={!number.trim()}>Open</Button>
    </form>
  </div>;
}

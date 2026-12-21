import { useState } from 'react';
import { createUuid } from '@/lib/uuid';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { EmptyState } from './EmptyState';
import type { UmMaster } from '@/lib/userManagement';

export const MasterList = ({ title, icon, items, onChange, onDelete }: { title: string; icon: React.ElementType; items: UmMaster[]; onChange: (items: UmMaster[]) => void; onDelete: (m: UmMaster) => void }) => {
  const [name, setName] = useState(''); const [desc, setDesc] = useState(''); const [err, setErr] = useState('');
  const [edit, setEdit] = useState<UmMaster | null>(null);
  const dup = (n: string, id?: string) => items.some(i => i.id !== id && i.name.trim().toLowerCase() === n.trim().toLowerCase());
  const add = () => {
    if (!name.trim()) return setErr('Name is required');
    if (dup(name)) return setErr(`${title.slice(0, -1)} already exists`);
    onChange([...items, { id: createUuid(), name: name.trim(), description: desc.trim() }]); setName(''); setDesc(''); setErr('');
  };
  const save = () => { if (!edit || !edit.name.trim() || dup(edit.name, edit.id)) return; onChange(items.map(i => i.id === edit.id ? edit : i)); setEdit(null); };
  return (
    <Card><CardHeader className="pb-3"><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
          <Input placeholder="Name" value={name} onChange={e => { setName(e.target.value); setErr(''); }} aria-label={`${title} name`} />
          <Input placeholder="Description (optional)" value={desc} onChange={e => setDesc(e.target.value)} />
          <Button onClick={add}><Plus className="h-4 w-4 mr-1" />Add</Button>
        </div>
        {err && <p className="text-xs text-destructive">{err}</p>}
        {items.length === 0 ? <EmptyState icon={icon} title={`No ${title.toLowerCase()} yet`} hint="Add one above." /> : (
          <div className="rounded-md border overflow-x-auto"><Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Description</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>{items.map(i => edit?.id === i.id ? (
              <TableRow key={i.id}><TableCell><Input value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} /></TableCell>
                <TableCell><Input value={edit.description} onChange={e => setEdit({ ...edit, description: e.target.value })} /></TableCell>
                <TableCell className="text-right whitespace-nowrap"><Button size="icon" variant="ghost" aria-label="Save" onClick={save}><Check className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label="Cancel" onClick={() => setEdit(null)}><X className="h-4 w-4" /></Button></TableCell></TableRow>
            ) : (
              <TableRow key={i.id}><TableCell className="font-medium">{i.name}</TableCell><TableCell className="text-muted-foreground">{i.description}</TableCell>
                <TableCell className="text-right whitespace-nowrap"><Button size="icon" variant="ghost" aria-label="Edit" onClick={() => setEdit(i)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label="Delete" className="text-destructive" onClick={() => onDelete(i)}><Trash2 className="h-4 w-4" /></Button></TableCell></TableRow>
            ))}</TableBody></Table></div>)}
      </CardContent></Card>
  );
};

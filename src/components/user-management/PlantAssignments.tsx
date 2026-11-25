import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Factory, Search } from 'lucide-react';
import { EmptyState } from './EmptyState';
import { SAP_PLANTS } from '@/lib/sapPlantMaster';
import type { UmUser } from '@/lib/userManagement';

export const PlantAssignments = ({ users, onSet }: { users: UmUser[]; onSet: (u: UmUser, plants: string[]) => void }) => {
  const [id, setId] = useState<string>(''); const [q, setQ] = useState('');
  const user = users.find(u => u.id === id);
  const list = useMemo(() => { const s = q.trim().toLowerCase(); return SAP_PLANTS.filter(p => !s || p.code.includes(s) || p.name.toLowerCase().includes(s)); }, [q]);
  if (users.length === 0) return <Card><CardContent><EmptyState icon={Factory} title="No users yet" hint="Create a user first, then assign plants here." /></CardContent></Card>;
  return (
    <Card><CardHeader className="pb-3"><CardTitle className="text-base">Plant Assignments</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Select value={id || undefined} onValueChange={setId}><SelectTrigger><SelectValue placeholder="Select a user" /></SelectTrigger>
            <SelectContent>{users.map(u => <SelectItem key={u.id} value={u.id}>{u.userId} – {u.name}</SelectItem>)}</SelectContent></Select>
          <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search plants" value={q} onChange={e => setQ(e.target.value)} /></div>
        </div>
        {!user ? <EmptyState icon={Factory} title="Pick a user" hint="Choose a user to tick the plants they can use." /> : (<>
          <p className="text-sm text-muted-foreground">{user.plants.length} plant{user.plants.length === 1 ? '' : 's'} assigned</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-[55vh] overflow-auto pr-1">{list.map(p => {
            const on = user.plants.includes(p.code);
            return (<label key={p.code} className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm cursor-pointer hover:bg-muted/50">
              <Checkbox checked={on} onCheckedChange={() => onSet(user, on ? user.plants.filter(x => x !== p.code) : [...user.plants, p.code])} />
              <span className="font-mono text-xs">{p.code}</span><span className="truncate">{p.name}</span></label>);
          })}</div></>)}
      </CardContent></Card>
  );
};

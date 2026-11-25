import { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowUpDown, KeyRound, Pencil, Search, Trash2, Users, ChevronLeft, ChevronRight } from 'lucide-react';
import { EmptyState } from './EmptyState';
import type { UmUser, UmRole } from '@/lib/userManagement';

type SortKey = 'userId' | 'name' | 'email' | 'department' | 'designation' | 'status';
const PAGE = 10;

export const UserList = ({ users, roles, onEdit, onReset, onDelete }: { users: UmUser[]; roles: UmRole[]; onEdit: (u: UmUser) => void; onReset: (u: UmUser) => void; onDelete: (u: UmUser) => void }) => {
  const [q, setQ] = useState(''); const [role, setRole] = useState('all'); const [plant, setPlant] = useState('all'); const [status, setStatus] = useState('all');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'userId', dir: 1 }); const [page, setPage] = useState(0);
  const plants = useMemo(() => [...new Set(users.flatMap(u => u.plants))].sort(), [users]);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return users.filter(u => (!s || [u.userId, u.name, u.department, u.designation, u.email].some(x => x.toLowerCase().includes(s)))
      && (role === 'all' || u.roleIds.includes(role)) && (plant === 'all' || u.plants.includes(plant)) && (status === 'all' || u.status === status))
      .sort((a, b) => a[sort.key].localeCompare(b[sort.key]) * sort.dir);
  }, [users, q, role, plant, status, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE)); const cur = Math.min(page, pages - 1);
  const view = rows.slice(cur * PAGE, cur * PAGE + PAGE);
  const roleName = (id: string) => roles.find(r => r.id === id)?.name ?? id;
  const th = (k: SortKey, label: string) => (
    <TableHead><button className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => setSort(s => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : 1 }))}>{label}<ArrowUpDown className="h-3 w-3" /></button></TableHead>
  );
  return (
    <Card><CardContent className="p-4 space-y-4">
      <div className="grid gap-3 md:grid-cols-4">
        <div className="relative md:col-span-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="ID, name, department, email..." value={q} onChange={e => { setQ(e.target.value); setPage(0); }} /></div>
        <Select value={role} onValueChange={x => { setRole(x); setPage(0); }}><SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All roles</SelectItem>{roles.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent></Select>
        <Select value={plant} onValueChange={x => { setPlant(x); setPage(0); }}><SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All plants</SelectItem>{plants.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select>
        <Select value={status} onValueChange={x => { setStatus(x); setPage(0); }}><SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">Active & inactive</SelectItem><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectContent></Select>
      </div>
      {users.length === 0 ? <EmptyState icon={Users} title="No users yet" hint="Use Create User to add the first one." /> : (
        <>
          <div className="overflow-x-auto rounded-md border"><Table>
            <TableHeader><TableRow>{th('userId', 'User ID')}{th('name', 'Name')}{th('email', 'Email')}{th('department', 'Department')}{th('designation', 'Designation')}<TableHead>Roles</TableHead><TableHead>Plants</TableHead>{th('status', 'Status')}<TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {view.length === 0 && <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">No users match these filters</TableCell></TableRow>}
              {view.map(u => (
                <TableRow key={u.id}>
                  <TableCell className="font-mono text-xs">{u.userId}</TableCell><TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell><TableCell>{u.department}</TableCell><TableCell>{u.designation}</TableCell>
                  <TableCell><div className="flex flex-wrap gap-1">{u.roleIds.map(r => <Badge key={r} className="text-[10px]">{roleName(r)}</Badge>)}</div></TableCell>
                  <TableCell><div className="flex flex-wrap gap-1">{u.plants.map(p => <Badge key={p} variant="outline" className="text-[10px]">{p}</Badge>)}</div></TableCell>
                  <TableCell><Badge variant={u.status === 'Active' ? 'default' : 'secondary'}>{u.status}</Badge></TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button size="icon" variant="ghost" aria-label="Edit user" onClick={() => onEdit(u)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" aria-label="Reset password" onClick={() => onReset(u)}><KeyRound className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" aria-label="Delete user" className="text-destructive" onClick={() => onDelete(u)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>))}
            </TableBody></Table></div>
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{rows.length} user{rows.length === 1 ? '' : 's'}</span>
            <div className="flex items-center gap-2"><Button size="icon" variant="outline" disabled={cur === 0} onClick={() => setPage(cur - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
              <span>Page {cur + 1} of {pages}</span>
              <Button size="icon" variant="outline" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button></div>
          </div>
        </>)}
    </CardContent></Card>
  );
};

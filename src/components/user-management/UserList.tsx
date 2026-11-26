import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Eye, KeyRound, MoreHorizontal, Pencil, Search, Trash2, Users, ChevronLeft, ChevronRight } from 'lucide-react';
import { EmptyState } from './EmptyState';
import type { UmUser, UmRole } from '@/lib/userManagement';

const PAGE = 10;
const dash = (v?: string) => (v && v.trim() ? v : '—');

export const UserList = ({ users, roles, onView, onEdit, onReset, onDelete }: { users: UmUser[]; roles: UmRole[]; onView?: (u: UmUser) => void; onEdit: (u: UmUser) => void; onReset: (u: UmUser) => void; onDelete: (u: UmUser) => void }) => {
  const [q, setQ] = useState(''); const [role, setRole] = useState('all'); const [status, setStatus] = useState('all'); const [page, setPage] = useState(0);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return users.filter(u => (!s || [u.userId, u.name, u.sapUserId, u.email, ...u.plants].some(x => (x ?? '').toLowerCase().includes(s)))
      && (role === 'all' || u.roleIds.includes(role)) && (status === 'all' || u.status === status));
  }, [users, q, role, status]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE)); const cur = Math.min(page, pages - 1);
  const view = rows.slice(cur * PAGE, cur * PAGE + PAGE);
  const roleName = (id: string) => roles.find(r => r.id === id)?.name ?? id;
  return (
    <Card>
      <CardHeader className="pb-3"><CardTitle className="text-base">Application users ({users.length})</CardTitle></CardHeader>
      <CardContent className="space-y-4 p-0">
        <div className="grid gap-3 px-6 md:grid-cols-[1fr_15rem_17rem]">
          <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input className="pl-9 h-11" placeholder="Search name, user ID, SAP user, email or plant" value={q} onChange={e => { setQ(e.target.value); setPage(0); }} /></div>
          <Select value={role} onValueChange={x => { setRole(x); setPage(0); }}><SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All roles</SelectItem>{roles.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent></Select>
          <Select value={status} onValueChange={x => { setStatus(x); setPage(0); }}><SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All statuses</SelectItem><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectContent></Select>
        </div>
        {users.length === 0 ? <div className="px-6 pb-6"><EmptyState icon={Users} title="No users yet" hint="Use Create User to add the first one." /></div> : (
          <>
            <div className="overflow-x-auto border-t"><Table>
              <TableHeader className="bg-muted/50"><TableRow>
                {['Name', 'Application User ID', 'Role', 'Acting SAP User ID', 'Approval Level', 'Plants', 'Status', 'SAP Provisioning'].map(h => <TableHead key={h} className="whitespace-nowrap font-medium text-foreground">{h}</TableHead>)}
                <TableHead className="text-right font-medium text-foreground">Actions</TableHead></TableRow></TableHeader>
              <TableBody>
                {view.length === 0 && <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">No users match these filters</TableCell></TableRow>}
                {view.map(u => (
                  <TableRow key={u.id}>
                    <TableCell className="py-5">{u.name}</TableCell>
                    <TableCell className="font-mono">{dash(u.userId)}</TableCell>
                    <TableCell><div className="flex flex-wrap gap-1">{u.roleIds.length ? u.roleIds.map(r => <Badge key={r} variant="outline" className="font-normal">{roleName(r)}</Badge>) : '—'}</div></TableCell>
                    <TableCell className="font-mono">{dash(u.sapUserId)}</TableCell>
                    <TableCell>—</TableCell>
                    <TableCell>{u.plants.length ? u.plants.join(', ') : ''}</TableCell>
                    <TableCell><Badge variant={u.status === 'Active' ? 'default' : 'secondary'} className="font-normal">{u.status}</Badge></TableCell>
                    <TableCell><Badge variant="secondary" className="font-normal whitespace-normal">Not Provisioned</Badge></TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label={`Actions for ${u.userId}`}><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {onView && <DropdownMenuItem onClick={() => onView(u)}><Eye className="h-4 w-4 mr-2" />View</DropdownMenuItem>}
                          <DropdownMenuItem onClick={() => onEdit(u)}><Pencil className="h-4 w-4 mr-2" />Edit</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onReset(u)}><KeyRound className="h-4 w-4 mr-2" />Reset Password</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive" onClick={() => onDelete(u)}><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
                        </DropdownMenuContent></DropdownMenu>
                    </TableCell>
                  </TableRow>))}
              </TableBody></Table></div>
            <div className="flex items-center justify-between px-6 pb-4 text-sm text-muted-foreground">
              <span>{rows.length} user{rows.length === 1 ? '' : 's'}</span>
              <div className="flex items-center gap-2"><Button size="icon" variant="outline" disabled={cur === 0} onClick={() => setPage(cur - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
                <span>Page {cur + 1} of {pages}</span>
                <Button size="icon" variant="outline" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button></div>
            </div>
          </>)}
      </CardContent>
    </Card>
  );
};

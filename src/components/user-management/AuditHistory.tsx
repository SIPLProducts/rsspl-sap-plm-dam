import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { History, Search } from 'lucide-react';
import { EmptyState } from './EmptyState';
import type { UmAudit } from '@/lib/userManagement';

export const AuditHistory = ({ entries }: { entries: UmAudit[] }) => {
  const [q, setQ] = useState(''); const [action, setAction] = useState('all');
  const actions = useMemo(() => [...new Set(entries.map(e => e.action))], [entries]);
  const rows = entries.filter(e => (action === 'all' || e.action === action) && (!q.trim() || [e.operationId, e.targetUser, e.doneBy].some(x => x.toLowerCase().includes(q.trim().toLowerCase()))));
  return (
    <Card><CardHeader className="pb-3"><CardTitle className="text-base">Audit History</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="Operation ID or user" value={q} onChange={e => setQ(e.target.value)} /></div>
          <Select value={action} onValueChange={setAction}><SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All actions</SelectItem>{actions.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent></Select>
        </div>
        {entries.length === 0 ? <EmptyState icon={History} title="No history yet" hint="Every add, change, password reset and delete will be listed here." /> : (
          <div className="rounded-md border overflow-x-auto"><Table>
            <TableHeader><TableRow><TableHead>Operation ID</TableHead><TableHead>Action</TableHead><TableHead>User</TableHead><TableHead>Done by</TableHead><TableHead>Time</TableHead><TableHead>Status</TableHead><TableHead>SAP message</TableHead></TableRow></TableHeader>
            <TableBody>{rows.map(e => (
              <TableRow key={e.operationId}><TableCell className="font-mono text-xs">{e.operationId}</TableCell><TableCell>{e.action}</TableCell><TableCell>{e.targetUser}</TableCell>
                <TableCell>{e.doneBy}</TableCell><TableCell className="whitespace-nowrap text-xs">{new Date(e.timestamp).toLocaleString()}</TableCell>
                <TableCell><Badge variant={e.status === 'Failed' ? 'destructive' : e.status === 'Success' ? 'default' : 'secondary'}>{e.status}</Badge></TableCell>
                <TableCell className="text-muted-foreground text-xs">{e.sapMessage}</TableCell></TableRow>))}
            </TableBody></Table></div>)}
      </CardContent></Card>
  );
};

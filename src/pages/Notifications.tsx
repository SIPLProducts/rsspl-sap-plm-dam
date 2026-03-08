import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader, PriorityBadge, NotifStatusBadge } from '@/components/shared/StatusBadges';
import { mockNotifications } from '@/data/mockData';
import { Plus, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { getDashboardSummary } from '@/data/mockData';

const Notifications = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const summary = getDashboardSummary();

  const filtered = mockNotifications.filter(n =>
    n.Description.toLowerCase().includes(search.toLowerCase()) || n.NotificationNumber.includes(search)
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Notifications" description="Manage maintenance notifications">
        <Button onClick={() => navigate('/notifications/create')} className="gradient-primary border-0 text-white">
          <Plus className="h-4 w-4 mr-1" /> Create Notification
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summary.notifications.map(n => (
          <Card key={n.status} className="glass-card">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">{n.count}</p>
              <p className="text-xs text-muted-foreground mt-1">{n.status}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Notifications by Status</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={summary.notifications}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="status" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {summary.notifications.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search notifications..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Notif. No.</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="hidden md:table-cell">Type</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden lg:table-cell">Reported By</TableHead>
                <TableHead className="hidden lg:table-cell">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((n) => (
                <TableRow key={n.NotificationNumber} className="cursor-pointer hover:bg-muted/50">
                  <TableCell className="font-mono text-xs font-medium text-primary">{n.NotificationNumber}</TableCell>
                  <TableCell className="max-w-[200px] truncate text-sm">{n.Description}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs">{n.NotificationType}</TableCell>
                  <TableCell><PriorityBadge priority={n.Priority} /></TableCell>
                  <TableCell><NotifStatusBadge status={n.Status} /></TableCell>
                  <TableCell className="hidden lg:table-cell text-xs">{n.ReportedBy}</TableCell>
                  <TableCell className="hidden lg:table-cell text-xs">{n.ReportedDate}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Notifications;

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader, PriorityBadge, NotifStatusBadge } from '@/components/shared/StatusBadges';
import { mockNotifications } from '@/data/mockData';
import { Plus, Search, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { getDashboardSummary } from '@/data/mockData';

const notifTypes = [...new Set(mockNotifications.map(n => n.NotificationType))];
const plants = [...new Set(mockNotifications.map(n => n.Plant))];
const equipments = [...new Set(mockNotifications.map(n => n.Equipment))];
const funcLocations = [...new Set(mockNotifications.map(n => n.FunctionalLocation))];

const Notifications = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [plantFilter, setPlantFilter] = useState<string>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('all');
  const [funcLocFilter, setFuncLocFilter] = useState<string>('all');
  const summary = getDashboardSummary();

  const filtered = mockNotifications.filter(n => {
    const matchSearch = n.Description.toLowerCase().includes(search.toLowerCase()) || n.NotificationNumber.includes(search);
    const matchStatus = statusFilter === 'all' || n.Status === statusFilter;
    const matchPriority = priorityFilter === 'all' || n.Priority === priorityFilter;
    const matchType = typeFilter === 'all' || n.NotificationType === typeFilter;
    const matchPlant = plantFilter === 'all' || n.Plant === plantFilter;
    const matchEquipment = equipmentFilter === 'all' || n.Equipment === equipmentFilter;
    const matchFuncLoc = funcLocFilter === 'all' || n.FunctionalLocation === funcLocFilter;
    return matchSearch && matchStatus && matchPriority && matchType && matchPlant && matchEquipment && matchFuncLoc;
  });

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setTypeFilter('all');
    setPlantFilter('all');
    setEquipmentFilter('all');
    setFuncLocFilter('all');
  };

  const hasActiveFilters = search || statusFilter !== 'all' || priorityFilter !== 'all' || typeFilter !== 'all' || plantFilter !== 'all' || equipmentFilter !== 'all' || funcLocFilter !== 'all';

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

      {/* Filters */}
      <Card className="glass-card">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by notification number or description..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs text-muted-foreground">
                <RotateCcw className="h-3 w-3 mr-1" /> Reset
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="ORNO">Order Assigned</SelectItem>
                <SelectItem value="OSNO">Outstanding</SelectItem>
                <SelectItem value="NOCO">Completed</SelectItem>
                <SelectItem value="NOPR">In Process</SelectItem>
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Priority" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="1">Very High</SelectItem>
                <SelectItem value="2">High</SelectItem>
                <SelectItem value="3">Medium</SelectItem>
                <SelectItem value="4">Low</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Notif. Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {notifTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={plantFilter} onValueChange={setPlantFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Plant" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Plants</SelectItem>
                {plants.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={equipmentFilter} onValueChange={setEquipmentFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Equipment" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Equipment</SelectItem>
                {equipments.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={funcLocFilter} onValueChange={setFuncLocFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Func. Location" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {funcLocations.map(fl => <SelectItem key={fl} value={fl}>{fl}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Grid */}
      <Card className="glass-card">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] uppercase">Notif. No.</TableHead>
                <TableHead className="text-[10px] uppercase">Description</TableHead>
                <TableHead className="text-[10px] uppercase">Type</TableHead>
                <TableHead className="text-[10px] uppercase">Priority</TableHead>
                <TableHead className="text-[10px] uppercase">Status</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Plant</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Equipment</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Func. Location</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Reported By</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center text-sm text-muted-foreground py-8">
                    No notifications match the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((n) => (
                  <TableRow key={n.NotificationNumber} className="cursor-pointer hover:bg-muted/50">
                    <TableCell className="font-mono text-xs font-medium text-primary">{n.NotificationNumber}</TableCell>
                    <TableCell className="max-w-[200px] truncate text-xs">{n.Description}</TableCell>
                    <TableCell className="text-xs">{n.NotificationType}</TableCell>
                    <TableCell><PriorityBadge priority={n.Priority} /></TableCell>
                    <TableCell><NotifStatusBadge status={n.Status} /></TableCell>
                    <TableCell className="text-xs hidden md:table-cell">{n.Plant}</TableCell>
                    <TableCell className="font-mono text-xs hidden md:table-cell">{n.Equipment}</TableCell>
                    <TableCell className="font-mono text-xs hidden lg:table-cell">{n.FunctionalLocation}</TableCell>
                    <TableCell className="text-xs hidden lg:table-cell">{n.ReportedBy}</TableCell>
                    <TableCell className="text-xs hidden lg:table-cell">{n.ReportedDate}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Notifications;

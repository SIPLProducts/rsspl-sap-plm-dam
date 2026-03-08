import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader, StatusBadge, PriorityBadge } from '@/components/shared/StatusBadges';
import { mockWorkOrders } from '@/data/mockData';
import { Plus, Search, Filter } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { OrderStatus, Priority } from '@/types/sap';

const WorkOrders = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  const filtered = mockWorkOrders.filter(wo => {
    const matchSearch = wo.Description.toLowerCase().includes(search.toLowerCase()) || wo.OrderNumber.includes(search);
    const matchStatus = statusFilter === 'all' || wo.Status === statusFilter;
    const matchPriority = priorityFilter === 'all' || wo.Priority === priorityFilter;
    return matchSearch && matchStatus && matchPriority;
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Work Orders" description="Manage and track maintenance work orders">
        <Button onClick={() => navigate('/work-orders/create')} className="gradient-primary border-0 text-white">
          <Plus className="h-4 w-4 mr-1" /> Create Work Order
        </Button>
      </PageHeader>

      <Card className="glass-card">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by order number or description..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="CRTD">Created</SelectItem>
                <SelectItem value="REL">Released</SelectItem>
                <SelectItem value="CNF">Confirmed</SelectItem>
                <SelectItem value="TECO">Tech. Complete</SelectItem>
                <SelectItem value="CLSD">Closed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="Priority" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="1">Very High</SelectItem>
                <SelectItem value="2">High</SelectItem>
                <SelectItem value="3">Medium</SelectItem>
                <SelectItem value="4">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order No.</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="hidden md:table-cell">Type</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden lg:table-cell">Work Center</TableHead>
                <TableHead className="hidden lg:table-cell">Start Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((wo) => (
                <TableRow key={wo.OrderNumber} className="cursor-pointer hover:bg-muted/50">
                  <TableCell className="font-mono text-xs font-medium text-primary">{wo.OrderNumber}</TableCell>
                  <TableCell className="max-w-[200px] truncate text-sm">{wo.Description}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs">{wo.OrderType}</TableCell>
                  <TableCell><PriorityBadge priority={wo.Priority} /></TableCell>
                  <TableCell><StatusBadge status={wo.Status} /></TableCell>
                  <TableCell className="hidden lg:table-cell text-xs">{wo.WorkCenter}</TableCell>
                  <TableCell className="hidden lg:table-cell text-xs">{wo.StartDate}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default WorkOrders;

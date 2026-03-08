import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/shared/StatusBadges';
import { StatusBadge, PriorityBadge } from '@/components/shared/StatusBadges';
import { getDashboardSummary } from '@/data/mockData';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Plus, Wrench, Bell, TrendingUp, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const navigate = useNavigate();
  const summary = getDashboardSummary();

  const statCards = [
    { label: 'Total Work Orders', value: summary.workOrders.reduce((s, i) => s + i.count, 0), icon: Wrench, color: 'text-primary' },
    { label: 'Open Notifications', value: summary.notifications[0].count + summary.notifications[1].count, icon: AlertTriangle, color: 'text-warning' },
    { label: 'Completed Today', value: 7, icon: CheckCircle, color: 'text-success' },
    { label: 'Overdue', value: 3, icon: Clock, color: 'text-destructive' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Plant Maintenance Overview">
        <Button onClick={() => navigate('/work-orders/create')} className="gradient-primary border-0 text-white">
          <Plus className="h-4 w-4 mr-1" /> Work Order
        </Button>
        <Button onClick={() => navigate('/notifications/create')} variant="outline">
          <Plus className="h-4 w-4 mr-1" /> Notification
        </Button>
      </PageHeader>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Card key={s.label} className="glass-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="text-2xl font-bold mt-1">{s.value}</p>
                </div>
                <s.icon className={`h-8 w-8 ${s.color} opacity-80`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Work Orders Chart */}
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Wrench className="h-4 w-4 text-primary" /> Work Orders by Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="status">
              <TabsList className="mb-4 h-8">
                <TabsTrigger value="status" className="text-xs">By Status</TabsTrigger>
                <TabsTrigger value="priority" className="text-xs">By Priority</TabsTrigger>
              </TabsList>
              <TabsContent value="status">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={summary.workOrders}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {summary.workOrders.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </TabsContent>
              <TabsContent value="priority">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={summary.workOrdersByPriority} dataKey="count" nameKey="priority" cx="50%" cy="50%" outerRadius={80} label={({ priority, count }) => `${priority}: ${count}`}>
                      {summary.workOrdersByPriority.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Notifications Chart */}
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Bell className="h-4 w-4 text-warning" /> Notifications by Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="status">
              <TabsList className="mb-4 h-8">
                <TabsTrigger value="status" className="text-xs">By Status</TabsTrigger>
                <TabsTrigger value="priority" className="text-xs">By Priority</TabsTrigger>
              </TabsList>
              <TabsContent value="status">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={summary.notifications}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {summary.notifications.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </TabsContent>
              <TabsContent value="priority">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={summary.notificationsByPriority} dataKey="count" nameKey="priority" cx="50%" cy="50%" outerRadius={80} label={({ priority, count }) => `${priority}: ${count}`}>
                      {summary.notificationsByPriority.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* Recent Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Recent Work Orders</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/work-orders')} className="text-xs text-primary">View All</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {summary.recentWorkOrders.map((wo) => (
                <div key={wo.OrderNumber} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-medium text-primary">{wo.OrderNumber}</span>
                      <PriorityBadge priority={wo.Priority} />
                    </div>
                    <p className="text-sm text-foreground truncate mt-0.5">{wo.Description}</p>
                  </div>
                  <StatusBadge status={wo.Status} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Recent Notifications</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/notifications')} className="text-xs text-primary">View All</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {summary.recentNotifications.map((n) => (
                <div key={n.NotificationNumber} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-medium text-primary">{n.NotificationNumber}</span>
                      <PriorityBadge priority={n.Priority} />
                    </div>
                    <p className="text-sm text-foreground truncate mt-0.5">{n.Description}</p>
                  </div>
                  {n.BreakdownIndicator && (
                    <span className="status-badge bg-destructive/10 text-destructive mr-2">BD</span>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;

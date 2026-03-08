import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/StatusBadges';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { CalendarCheck, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

const maintenanceData = [
  { plan: 'MP-001', description: 'Quarterly Pump Inspection', nextDue: '2026-03-14', equipment: 'EQ-10003', location: 'FL-PUMP-001', frequency: 'Quarterly', lastExecuted: '2025-12-14', status: 'Due Soon', daysLeft: 6 },
  { plan: 'MP-005', description: 'Annual Boiler Certification', nextDue: '2026-03-11', equipment: 'EQ-10012', location: 'FL-BOIL-001', frequency: 'Annual', lastExecuted: '2025-03-11', status: 'Overdue', daysLeft: -3 },
  { plan: 'MP-008', description: 'Monthly Conveyor Belt Check', nextDue: '2026-03-18', equipment: 'EQ-10007', location: 'FL-CONV-002', frequency: 'Monthly', lastExecuted: '2026-02-18', status: 'Due Soon', daysLeft: 10 },
  { plan: 'MP-012', description: 'Semi-Annual Transformer Test', nextDue: '2026-03-22', equipment: 'EQ-10019', location: 'FL-ELEC-003', frequency: '6 Months', lastExecuted: '2025-09-22', status: 'Upcoming', daysLeft: 14 },
  { plan: 'MP-015', description: 'Weekly Safety Valve Test', nextDue: '2026-03-09', equipment: 'EQ-10025', location: 'FL-SAFE-001', frequency: 'Weekly', lastExecuted: '2026-03-02', status: 'Overdue', daysLeft: -1 },
  { plan: 'MP-018', description: 'Bi-Weekly Compressor Inspection', nextDue: '2026-03-16', equipment: 'EQ-10031', location: 'FL-COMP-001', frequency: 'Bi-Weekly', lastExecuted: '2026-03-02', status: 'Due Soon', daysLeft: 8 },
  { plan: 'MP-022', description: 'Annual Fire System Certification', nextDue: '2026-03-30', equipment: 'EQ-10040', location: 'FL-SAFE-003', frequency: 'Annual', lastExecuted: '2025-03-30', status: 'Upcoming', daysLeft: 22 },
  { plan: 'MP-025', description: 'Quarterly HVAC Filter Change', nextDue: '2026-03-05', equipment: 'EQ-10045', location: 'FL-HVAC-001', frequency: 'Quarterly', lastExecuted: '2025-12-05', status: 'Overdue', daysLeft: -3 },
  { plan: 'MP-028', description: 'Monthly Crane Load Test', nextDue: '2026-03-20', equipment: 'EQ-10052', location: 'FL-CRAN-001', frequency: 'Monthly', lastExecuted: '2026-02-20', status: 'Due Soon', daysLeft: 12 },
  { plan: 'MP-032', description: 'Daily Pressure Vessel Check', nextDue: '2026-03-08', equipment: 'EQ-10060', location: 'FL-TANK-002', frequency: 'Daily', lastExecuted: '2026-03-07', status: 'Overdue', daysLeft: 0 },
];

const MaintenanceDue = () => {
  const navigate = useNavigate();
  const overdue = maintenanceData.filter(m => m.daysLeft <= 0).length;
  const dueSoon = maintenanceData.filter(m => m.status === 'Due Soon').length;
  const upcoming = maintenanceData.filter(m => m.status === 'Upcoming').length;

  return (
    <div className="space-y-6">
      <PageHeader title="Scheduled Maintenance Due" description="Preventive maintenance schedule and due items">
        <Button variant="outline" onClick={() => navigate('/')}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Dashboard
        </Button>
      </PageHeader>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="glass-card border-l-4 border-l-destructive">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Overdue</p>
            <p className="text-2xl font-bold text-destructive">{overdue}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4 border-l-warning">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Due Soon</p>
            <p className="text-2xl font-bold text-warning">{dueSoon}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4 border-l-primary">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Upcoming</p>
            <p className="text-2xl font-bold text-primary">{upcoming}</p>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card className="glass-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <CalendarCheck className="h-4 w-4 text-success" /> Maintenance Schedule
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] uppercase">Plan</TableHead>
                <TableHead className="text-[10px] uppercase">Description</TableHead>
                <TableHead className="text-[10px] uppercase">Equipment</TableHead>
                <TableHead className="text-[10px] uppercase">Location</TableHead>
                <TableHead className="text-[10px] uppercase">Frequency</TableHead>
                <TableHead className="text-[10px] uppercase">Last Executed</TableHead>
                <TableHead className="text-[10px] uppercase">Next Due</TableHead>
                <TableHead className="text-[10px] uppercase">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {maintenanceData.map((item) => (
                <TableRow key={item.plan} className="text-sm hover:bg-muted/50">
                  <TableCell className="font-mono text-xs text-primary font-medium">{item.plan}</TableCell>
                  <TableCell className="text-xs">{item.description}</TableCell>
                  <TableCell className="font-mono text-xs">{item.equipment}</TableCell>
                  <TableCell className="font-mono text-xs">{item.location}</TableCell>
                  <TableCell><Badge variant="secondary" className="text-[10px]">{item.frequency}</Badge></TableCell>
                  <TableCell className="text-xs">{item.lastExecuted}</TableCell>
                  <TableCell className="text-xs font-medium">{item.nextDue}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn("text-[10px]",
                        item.status === 'Overdue' && 'border-destructive/50 text-destructive bg-destructive/5',
                        item.status === 'Due Soon' && 'border-warning/50 text-warning bg-warning/5',
                        item.status === 'Upcoming' && 'border-primary/50 text-primary bg-primary/5',
                      )}
                    >
                      {item.status} {item.daysLeft > 0 ? `(${item.daysLeft}d)` : item.daysLeft === 0 ? '(Today)' : `(${Math.abs(item.daysLeft)}d late)`}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default MaintenanceDue;

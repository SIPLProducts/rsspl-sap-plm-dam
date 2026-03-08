import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/StatusBadges';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Gauge, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

const calibrationData = [
  { equipment: 'EQ-10001', description: 'Pressure Transmitter PT-101', dueDate: '2026-03-15', plant: '1000', location: 'FL-PUMP-001', lastCalibrated: '2025-12-15', status: 'Due Soon', daysLeft: 7 },
  { equipment: 'EQ-10008', description: 'Temperature Sensor TS-205', dueDate: '2026-03-12', plant: '1000', location: 'FL-BOIL-002', lastCalibrated: '2025-09-12', status: 'Overdue', daysLeft: -4 },
  { equipment: 'EQ-10015', description: 'Flow Meter FM-310', dueDate: '2026-03-20', plant: '2000', location: 'FL-PIPE-003', lastCalibrated: '2025-12-20', status: 'Due Soon', daysLeft: 12 },
  { equipment: 'EQ-10022', description: 'Level Gauge LG-402', dueDate: '2026-03-10', plant: '1000', location: 'FL-TANK-001', lastCalibrated: '2025-09-10', status: 'Overdue', daysLeft: -2 },
  { equipment: 'EQ-10030', description: 'Vibration Analyzer VA-501', dueDate: '2026-03-25', plant: '3000', location: 'FL-TURB-002', lastCalibrated: '2025-12-25', status: 'Upcoming', daysLeft: 17 },
  { equipment: 'EQ-10035', description: 'Pressure Relief Valve PRV-102', dueDate: '2026-03-28', plant: '1000', location: 'FL-BOIL-001', lastCalibrated: '2025-12-28', status: 'Upcoming', daysLeft: 20 },
  { equipment: 'EQ-10042', description: 'Thermocouple TC-303', dueDate: '2026-03-08', plant: '2000', location: 'FL-FURN-001', lastCalibrated: '2025-09-08', status: 'Overdue', daysLeft: -8 },
  { equipment: 'EQ-10050', description: 'pH Meter PH-201', dueDate: '2026-03-18', plant: '1000', location: 'FL-CHEM-002', lastCalibrated: '2025-12-18', status: 'Due Soon', daysLeft: 10 },
  { equipment: 'EQ-10055', description: 'Ultrasonic Flow Sensor UFS-101', dueDate: '2026-04-02', plant: '3000', location: 'FL-PIPE-005', lastCalibrated: '2026-01-02', status: 'Upcoming', daysLeft: 25 },
  { equipment: 'EQ-10061', description: 'Gas Detector GD-401', dueDate: '2026-03-05', plant: '1000', location: 'FL-SAFE-001', lastCalibrated: '2025-09-05', status: 'Overdue', daysLeft: -3 },
];

const CalibrationDue = () => {
  const navigate = useNavigate();
  const overdue = calibrationData.filter(c => c.status === 'Overdue').length;
  const dueSoon = calibrationData.filter(c => c.status === 'Due Soon').length;
  const upcoming = calibrationData.filter(c => c.status === 'Upcoming').length;

  return (
    <div className="space-y-6">
      <PageHeader title="Calibration Due" description="Equipment calibration schedule and due items">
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
            <Gauge className="h-4 w-4 text-info" /> Calibration Schedule
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] uppercase">Equipment</TableHead>
                <TableHead className="text-[10px] uppercase">Description</TableHead>
                <TableHead className="text-[10px] uppercase">Plant</TableHead>
                <TableHead className="text-[10px] uppercase">Location</TableHead>
                <TableHead className="text-[10px] uppercase">Last Calibrated</TableHead>
                <TableHead className="text-[10px] uppercase">Due Date</TableHead>
                <TableHead className="text-[10px] uppercase">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {calibrationData.map((item) => (
                <TableRow key={item.equipment} className="text-sm hover:bg-muted/50">
                  <TableCell className="font-mono text-xs text-primary font-medium">{item.equipment}</TableCell>
                  <TableCell className="text-xs">{item.description}</TableCell>
                  <TableCell className="text-xs">{item.plant}</TableCell>
                  <TableCell className="font-mono text-xs">{item.location}</TableCell>
                  <TableCell className="text-xs">{item.lastCalibrated}</TableCell>
                  <TableCell className="text-xs font-medium">{item.dueDate}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn("text-[10px]",
                        item.status === 'Overdue' && 'border-destructive/50 text-destructive bg-destructive/5',
                        item.status === 'Due Soon' && 'border-warning/50 text-warning bg-warning/5',
                        item.status === 'Upcoming' && 'border-primary/50 text-primary bg-primary/5',
                      )}
                    >
                      {item.status} {item.daysLeft > 0 ? `(${item.daysLeft}d)` : `(${Math.abs(item.daysLeft)}d late)`}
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

export default CalibrationDue;

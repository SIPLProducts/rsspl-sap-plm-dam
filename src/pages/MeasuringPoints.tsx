import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/StatusBadges';
import { mockMeasuringPoints } from '@/data/mockData';
import { Plus, Gauge } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const typeColors: Record<string, string> = {
  Temperature: 'bg-red-100 text-red-700', Pressure: 'bg-blue-100 text-blue-700',
  'Flow Rate': 'bg-cyan-100 text-cyan-700', Vibration: 'bg-amber-100 text-amber-700',
  Level: 'bg-green-100 text-green-700', Speed: 'bg-purple-100 text-purple-700',
};

const MeasuringPoints = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Measuring Points" description="Manage equipment measuring positions">
        <Button onClick={() => navigate('/measuring-points/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create Point</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow>
          <TableHead>Point ID</TableHead><TableHead>Description</TableHead><TableHead>Type</TableHead>
          <TableHead className="hidden md:table-cell">Equipment</TableHead><TableHead className="hidden md:table-cell">Target</TableHead><TableHead className="hidden lg:table-cell">Position</TableHead>
        </TableRow></TableHeader><TableBody>
          {mockMeasuringPoints.map(mp => (
            <TableRow key={mp.MeasuringPointId} className="hover:bg-muted/50">
              <TableCell className="font-mono text-xs font-medium text-primary">{mp.MeasuringPointId}</TableCell>
              <TableCell className="text-sm">{mp.Description}</TableCell>
              <TableCell><Badge variant="outline" className={`text-[11px] ${typeColors[mp.PointType] || ''}`}>{mp.PointType}</Badge></TableCell>
              <TableCell className="hidden md:table-cell text-xs">{mp.Equipment}</TableCell>
              <TableCell className="hidden md:table-cell text-xs">{mp.TargetValue} {mp.Unit}</TableCell>
              <TableCell className="hidden lg:table-cell text-xs">{mp.MeasuringPosition}</TableCell>
            </TableRow>
          ))}
        </TableBody></Table>
      </CardContent></Card>
    </div>
  );
};
export default MeasuringPoints;

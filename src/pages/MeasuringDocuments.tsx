import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/StatusBadges';
import { mockMeasuringDocuments } from '@/data/mockData';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const MeasuringDocuments = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Measuring Documents" description="Record and view measurement readings">
        <Button onClick={() => navigate('/measuring-documents/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create Document</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow>
          <TableHead>Doc ID</TableHead><TableHead>Equipment</TableHead><TableHead>Characteristic</TableHead>
          <TableHead>Reading</TableHead><TableHead className="hidden md:table-cell">Date</TableHead><TableHead className="hidden md:table-cell">Description</TableHead>
        </TableRow></TableHeader><TableBody>
          {mockMeasuringDocuments.map(md => (
            <TableRow key={md.DocumentId} className="hover:bg-muted/50">
              <TableCell className="font-mono text-xs font-medium text-primary">{md.DocumentId}</TableCell>
              <TableCell className="text-xs">{md.Equipment}</TableCell>
              <TableCell className="text-xs">{md.Characteristic}</TableCell>
              <TableCell className="text-sm font-medium">{md.CountReading} {md.Unit}</TableCell>
              <TableCell className="hidden md:table-cell text-xs">{md.MeasurementDate}</TableCell>
              <TableCell className="hidden md:table-cell text-xs">{md.Description}</TableCell>
            </TableRow>
          ))}
        </TableBody></Table>
      </CardContent></Card>
    </div>
  );
};
export default MeasuringDocuments;

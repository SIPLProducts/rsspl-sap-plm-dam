import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/StatusBadges';
import { mockWorkCentres } from '@/data/mockData';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const WorkCentres = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Work Centres" description="Manage maintenance work centres">
        <Button onClick={() => navigate('/work-centres/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow>
          <TableHead>Work Centre</TableHead><TableHead>Description</TableHead><TableHead className="hidden md:table-cell">Plant</TableHead>
          <TableHead className="hidden md:table-cell">Category</TableHead><TableHead className="hidden lg:table-cell">Capacity</TableHead><TableHead className="hidden lg:table-cell">Responsibility</TableHead>
        </TableRow></TableHeader><TableBody>
          {mockWorkCentres.map(wc => (
            <TableRow key={wc.WorkCenterId} className="hover:bg-muted/50">
              <TableCell className="font-mono text-xs font-medium text-primary">{wc.WorkCenterId}</TableCell>
              <TableCell className="text-sm">{wc.Description}</TableCell>
              <TableCell className="hidden md:table-cell text-xs">{wc.Plant}</TableCell>
              <TableCell className="hidden md:table-cell text-xs">{wc.Category}</TableCell>
              <TableCell className="hidden lg:table-cell text-xs">{wc.Capacity}</TableCell>
              <TableCell className="hidden lg:table-cell text-xs">{wc.PersonalResponsibility}</TableCell>
            </TableRow>
          ))}
        </TableBody></Table>
      </CardContent></Card>
    </div>
  );
};
export default WorkCentres;

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/StatusBadges';
import { mockFunctionalLocations } from '@/data/mockData';
import { Plus, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const FunctionalLocations = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Functional Locations" description="Manage functional location hierarchy">
        <Button onClick={() => navigate('/functional-locations/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create Location</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow>
          <TableHead>Location ID</TableHead><TableHead>Description</TableHead>
          <TableHead className="hidden md:table-cell">Type</TableHead><TableHead className="hidden md:table-cell">Plant</TableHead>
          <TableHead className="hidden lg:table-cell">Parent</TableHead><TableHead className="hidden lg:table-cell">Cost Centre</TableHead>
        </TableRow></TableHeader><TableBody>
          {mockFunctionalLocations.map(fl => (
            <TableRow key={fl.LocationId} className="cursor-pointer hover:bg-muted/50">
              <TableCell className="font-mono text-xs font-medium text-primary flex items-center gap-1.5"><MapPin className="h-3 w-3" />{fl.LocationId}</TableCell>
              <TableCell className="text-sm">{fl.Description}</TableCell>
              <TableCell className="hidden md:table-cell text-xs">{fl.ObjectType}</TableCell>
              <TableCell className="hidden md:table-cell text-xs">{fl.MaintenancePlant}</TableCell>
              <TableCell className="hidden lg:table-cell text-xs">{fl.ParentLocation}</TableCell>
              <TableCell className="hidden lg:table-cell text-xs">{fl.CostCenter}</TableCell>
            </TableRow>
          ))}
        </TableBody></Table>
      </CardContent></Card>
    </div>
  );
};
export default FunctionalLocations;

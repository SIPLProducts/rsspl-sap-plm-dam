import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/StatusBadges';
import { Badge } from '@/components/ui/badge';
import { mockEquipment } from '@/data/mockData';
import { Plus, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const EquipmentPage = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const filtered = mockEquipment.filter(e =>
    e.Description.toLowerCase().includes(search.toLowerCase()) || e.EquipmentNumber.includes(search)
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Equipment" description="Equipment master data management">
        <Button onClick={() => navigate('/equipment/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create Equipment</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="p-4">
        <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Search equipment..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" /></div>
      </CardContent></Card>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow>
          <TableHead>Equipment No.</TableHead><TableHead>Description</TableHead><TableHead className="hidden md:table-cell">Type</TableHead>
          <TableHead className="hidden md:table-cell">Manufacturer</TableHead><TableHead>Status</TableHead><TableHead className="hidden lg:table-cell">Location</TableHead>
        </TableRow></TableHeader><TableBody>
          {filtered.map(e => (
            <TableRow key={e.EquipmentNumber} className="cursor-pointer hover:bg-muted/50">
              <TableCell className="font-mono text-xs font-medium text-primary">{e.EquipmentNumber}</TableCell>
              <TableCell className="text-sm max-w-[200px] truncate">{e.Description}</TableCell>
              <TableCell className="hidden md:table-cell text-xs">{e.ObjectType}</TableCell>
              <TableCell className="hidden md:table-cell text-xs">{e.Manufacturer}</TableCell>
              <TableCell><Badge variant="outline" className={e.Status === 'ACTIVE' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-gray-100 text-gray-600 border-gray-200'}>{e.Status}</Badge></TableCell>
              <TableCell className="hidden lg:table-cell text-xs">{e.FunctionalLocation}</TableCell>
            </TableRow>
          ))}
        </TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

export default EquipmentPage;

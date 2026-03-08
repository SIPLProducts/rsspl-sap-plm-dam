import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { Save, X } from 'lucide-react';
import { toast } from 'sonner';

const CreateEquipment = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Create Equipment" description="Register new equipment in the system">
        <Button onClick={() => { toast.success('Equipment created (mock)'); navigate('/equipment'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/equipment')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardHeader><CardTitle className="text-base">Equipment Details</CardTitle></CardHeader><CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Category</Label>
            <Select><SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger><SelectContent><SelectItem value="M">M - Machine</SelectItem><SelectItem value="E">E - Electrical</SelectItem><SelectItem value="I">I - Instrument</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Object Type</Label><Input placeholder="Object Type" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Maintenance Plant</Label><Select><SelectTrigger><SelectValue placeholder="Plant" /></SelectTrigger><SelectContent><SelectItem value="1000">1000</SelectItem><SelectItem value="2000">2000</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Planning Plant</Label><Select><SelectTrigger><SelectValue placeholder="Plant" /></SelectTrigger><SelectContent><SelectItem value="1000">1000</SelectItem><SelectItem value="2000">2000</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Storage Location</Label><Input placeholder="Storage Location" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Work Centre</Label><Input placeholder="Work Centre" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Functional Location</Label><Input placeholder="Functional Location" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Status</Label><Select><SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger><SelectContent><SelectItem value="ACTIVE">Active</SelectItem><SelectItem value="INACTIVE">Inactive</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Manufacturer</Label><Input placeholder="Manufacturer" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Manufacturing Date</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Warranty End Date</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Cost Centre</Label><Input placeholder="Cost Centre" /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Description</Label><Textarea placeholder="Equipment description" rows={3} /></div>
        </div>
      </CardContent></Card>
    </div>
  );
};
export default CreateEquipment;

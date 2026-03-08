import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { Save, X, Upload } from 'lucide-react';
import { toast } from 'sonner';

const CreateFunctionalLocation = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Create Functional Location" description="Add a new location to the hierarchy">
        <Button onClick={() => { toast.success('Location created (mock)'); navigate('/functional-locations'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/functional-locations')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardHeader><CardTitle className="text-base">Location Details</CardTitle></CardHeader><CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Location ID</Label><Input placeholder="FL-XXX-XXX" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Object Type</Label><Input placeholder="Object Type" /></div>
          <div className="space-y-1.5"><Label className="text-xs">FL Category</Label><Select><SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger><SelectContent><SelectItem value="A">A</SelectItem><SelectItem value="B">B</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Start From</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Cost Centre</Label><Input placeholder="Cost Centre" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Maintenance Plant</Label><Select><SelectTrigger><SelectValue placeholder="Plant" /></SelectTrigger><SelectContent><SelectItem value="1000">1000</SelectItem><SelectItem value="2000">2000</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Planning Plant</Label><Select><SelectTrigger><SelectValue placeholder="Plant" /></SelectTrigger><SelectContent><SelectItem value="1000">1000</SelectItem><SelectItem value="2000">2000</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Description</Label><Textarea placeholder="Description" rows={2} /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Notes</Label><Textarea placeholder="Notes" rows={2} /></div>
          <div className="space-y-1.5"><Label className="text-xs">File Attachment</Label>
            <div className="flex items-center gap-2 p-3 border border-dashed rounded-lg text-muted-foreground"><Upload className="h-4 w-4" /><span className="text-xs">Upload files</span></div>
          </div>
        </div>
      </CardContent></Card>
    </div>
  );
};
export default CreateFunctionalLocation;

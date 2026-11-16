import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { Save, X, Upload } from 'lucide-react';
import { toast } from 'sonner';

const CreateMeasuringDocument = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Create Measuring Document" description="Record a new measurement reading">
        <Button variant="success" onClick={() => { toast.success('Document created (mock)'); navigate('/measuring-documents'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/measuring-documents')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardHeader><CardTitle className="text-base">Measurement Details</CardTitle></CardHeader><CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Measuring Point</Label><Input placeholder="Point ID" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Equipment</Label><Input placeholder="Equipment" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Characteristic</Label><Input placeholder="Characteristic" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Count Reading</Label><Input type="number" placeholder="Reading" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Unit</Label><Input placeholder="Unit" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Date</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Total Count</Label><Input type="number" placeholder="Total" /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label className="text-xs">Description</Label><Textarea placeholder="Description" rows={2} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Attachment</Label>
            <div className="flex items-center gap-2 p-3 border border-dashed rounded-lg text-muted-foreground"><Upload className="h-4 w-4" /><span className="text-xs">Upload</span></div></div>
        </div>
      </CardContent></Card>
    </div>
  );
};
export default CreateMeasuringDocument;

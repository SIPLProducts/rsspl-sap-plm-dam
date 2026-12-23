import { useAppBack } from '@/hooks/useAppBack';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { Save, X } from 'lucide-react';
import { toast } from 'sonner';

const CreateMeasuringPoint = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/measuring-points');
  return (
    <div className="space-y-6">
      <PageHeader title="Create Measuring Point" description="Add a new measuring point">
        <Button variant="success" onClick={() => { toast.success('Measuring point created (mock)'); navigate('/measuring-points'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={returnToPrevious}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardHeader><CardTitle className="text-base">Measuring Point Details</CardTitle></CardHeader><CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Measuring Object</Label><Input placeholder="Object ID" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Functional Location</Label><Input placeholder="Location" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Equipment</Label><Input placeholder="Equipment" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Characteristic</Label><Input placeholder="Characteristic" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Target Value</Label><Input type="number" placeholder="Value" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Measuring Category</Label>
            <Select><SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger><SelectContent>
              <SelectItem value="Temperature">Temperature</SelectItem><SelectItem value="Pressure">Pressure</SelectItem>
              <SelectItem value="Flow">Flow Rate</SelectItem><SelectItem value="Vibration">Vibration</SelectItem>
            </SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Position</Label><Input placeholder="Measuring Position" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Decimal Places</Label><Input type="number" defaultValue={2} /></div>
        </div>
      </CardContent></Card>
    </div>
  );
};
export default CreateMeasuringPoint;

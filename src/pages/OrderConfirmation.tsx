import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { Save, X } from 'lucide-react';
import { toast } from 'sonner';

const OrderConfirmation = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <PageHeader title="Order Confirmation" description="Confirm completed work order operations">
        <Button onClick={() => { toast.success('Confirmation saved (mock)'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Confirm</Button>
        <Button variant="outline" onClick={() => navigate('/work-orders')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Confirmation Details</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5"><Label className="text-xs">Order Number</Label><Input placeholder="Order Number" /></div>
            <div className="space-y-1.5"><Label className="text-xs">Operation</Label><Input placeholder="Operation Number" /></div>
            <div className="space-y-1.5"><Label className="text-xs">Posting Date</Label><Input type="date" /></div>
            <div className="space-y-1.5"><Label className="text-xs">Actual Work Hours</Label><Input type="number" placeholder="Hours" /></div>
            <div className="space-y-1.5"><Label className="text-xs">Activity Type</Label><Input placeholder="Activity Type" /></div>
            <div className="space-y-1.5"><Label className="text-xs">Work Center</Label><Input placeholder="Work Center" /></div>
            <div className="flex items-center gap-3 pt-6">
              <Switch id="final" />
              <Label htmlFor="final" className="text-xs">Final Confirmation</Label>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default OrderConfirmation;

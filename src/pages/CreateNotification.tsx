import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Save, X, Plus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import type { NotificationItem } from '@/types/sap';

const CreateNotification = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [breakdown, setBreakdown] = useState(false);

  const addItem = () => {
    setItems([...items, { ItemNumber: String((items.length + 1) * 10).padStart(4, '0'), ItemText: '', DamageCode: '', CauseCode: '', PartNumber: '' }]);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Create Notification" description="Create a new maintenance notification">
        <Button onClick={() => { toast.success('Notification created (mock)'); navigate('/notifications'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/notifications')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Notification Details</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5"><Label className="text-xs">Notification Type</Label>
              <Select><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="M1">M1 - Malfunction</SelectItem>
                  <SelectItem value="M2">M2 - Maintenance Request</SelectItem>
                  <SelectItem value="M3">M3 - Activity Report</SelectItem>
                </SelectContent></Select>
            </div>
            <div className="space-y-1.5"><Label className="text-xs">Functional Location</Label><Input placeholder="Functional Location" /></div>
            <div className="space-y-1.5"><Label className="text-xs">Equipment</Label><Input placeholder="Equipment Number" /></div>
            <div className="space-y-1.5"><Label className="text-xs">Plant</Label>
              <Select><SelectTrigger><SelectValue placeholder="Plant" /></SelectTrigger>
                <SelectContent><SelectItem value="1000">1000 - Main</SelectItem><SelectItem value="2000">2000 - Sub</SelectItem></SelectContent></Select>
            </div>
            <div className="space-y-1.5"><Label className="text-xs">Required Start Date</Label><Input type="date" /></div>
            <div className="space-y-1.5"><Label className="text-xs">Required End Date</Label><Input type="date" /></div>
            <div className="space-y-1.5"><Label className="text-xs">Work Centre</Label><Input placeholder="Work Centre" /></div>
            <div className="space-y-1.5"><Label className="text-xs">Planner Group</Label>
              <Select><SelectTrigger><SelectValue placeholder="Group" /></SelectTrigger>
                <SelectContent><SelectItem value="PG1">PG1</SelectItem><SelectItem value="PG2">PG2</SelectItem><SelectItem value="PG3">PG3</SelectItem></SelectContent></Select>
            </div>
            <div className="space-y-1.5"><Label className="text-xs">Priority</Label>
              <Select><SelectTrigger><SelectValue placeholder="Priority" /></SelectTrigger>
                <SelectContent><SelectItem value="1">1 - Very High</SelectItem><SelectItem value="2">2 - High</SelectItem><SelectItem value="3">3 - Medium</SelectItem><SelectItem value="4">4 - Low</SelectItem></SelectContent></Select>
            </div>
            <div className="space-y-1.5"><Label className="text-xs">Reported By</Label><Input placeholder="Reporter name" /></div>
            <div className="flex items-center gap-2 pt-6">
              <Checkbox id="breakdown" checked={breakdown} onCheckedChange={(v) => setBreakdown(!!v)} />
              <Label htmlFor="breakdown" className="text-xs">Breakdown Indicator</Label>
            </div>
            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Description</Label><Textarea placeholder="Describe the issue" rows={3} /></div>
            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Additional Notes</Label><Textarea placeholder="Additional notes" rows={2} /></div>
            <div className="space-y-1.5">
              <Label className="text-xs">File Attachment</Label>
              <div className="flex items-center gap-2 p-3 border border-dashed rounded-lg text-muted-foreground">
                <Upload className="h-4 w-4" /><span className="text-xs">Drop files here or click to upload</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Item Parts, Damage & Cause</CardTitle>
            <Button size="sm" variant="outline" onClick={addItem}><Plus className="h-3 w-3 mr-1" /> Add Item</Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow>
              <TableHead className="w-16">Item</TableHead><TableHead>Item Text</TableHead>
              <TableHead className="w-24">Damage</TableHead><TableHead className="w-24">Cause</TableHead>
              <TableHead className="w-24">Part No.</TableHead><TableHead className="w-12"></TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">No items added.</TableCell></TableRow>
              ) : items.map((item, idx) => (
                <TableRow key={idx}>
                  <TableCell className="font-mono text-xs">{item.ItemNumber}</TableCell>
                  <TableCell><Input className="h-8 text-sm" placeholder="Description" /></TableCell>
                  <TableCell><Input className="h-8 text-sm" placeholder="Code" /></TableCell>
                  <TableCell><Input className="h-8 text-sm" placeholder="Code" /></TableCell>
                  <TableCell><Input className="h-8 text-sm" placeholder="Part" /></TableCell>
                  <TableCell><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setItems(items.filter((_, i) => i !== idx))}><Trash2 className="h-3 w-3 text-destructive" /></Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default CreateNotification;

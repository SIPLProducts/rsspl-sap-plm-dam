import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { Save, X, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Operation, Component } from '@/types/sap';

const CreateWorkOrder = () => {
  const navigate = useNavigate();
  const [operations, setOperations] = useState<Operation[]>([
    { OperationNumber: '0010', OperationText: '', ActivityType: '', WorkHours: 0, NumberOfPersons: 1, Unit: 'HR' },
  ]);
  const [components, setComponents] = useState<Component[]>([]);

  const addOperation = () => {
    const num = String((operations.length + 1) * 10).padStart(4, '0');
    setOperations([...operations, { OperationNumber: num, OperationText: '', ActivityType: '', WorkHours: 0, NumberOfPersons: 1, Unit: 'HR' }]);
  };

  const addComponent = () => {
    const num = String((components.length + 1) * 10).padStart(4, '0');
    setComponents([...components, { ItemNumber: num, ComponentNumber: '', Description: '', Quantity: 1, Unit: 'EA', ProductType: '', StorageLocation: '' }]);
  };

  const handleSave = () => {
    toast.success('Work Order created successfully (mock)');
    navigate('/work-orders');
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Create Work Order" description="Create a new maintenance work order">
        <Button onClick={handleSave} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/work-orders')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Order Details</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Order Number</Label>
              <Input placeholder="Auto-generated" disabled className="bg-muted" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Notification</Label>
              <Input placeholder="Notification Number" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Order Type</Label>
              <Select><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PM01">PM01 - Corrective</SelectItem>
                  <SelectItem value="PM02">PM02 - Preventive</SelectItem>
                  <SelectItem value="PM03">PM03 - Inspection</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Planning Plant</Label>
              <Select><SelectTrigger><SelectValue placeholder="Select plant" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1000">1000 - Main Plant</SelectItem>
                  <SelectItem value="2000">2000 - Sub Plant</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Priority</Label>
              <Select><SelectTrigger><SelectValue placeholder="Select priority" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 - Very High</SelectItem>
                  <SelectItem value="2">2 - High</SelectItem>
                  <SelectItem value="3">3 - Medium</SelectItem>
                  <SelectItem value="4">4 - Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Planner Group</Label>
              <Select><SelectTrigger><SelectValue placeholder="Select group" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PG1">PG1 - Mechanical</SelectItem>
                  <SelectItem value="PG2">PG2 - HVAC</SelectItem>
                  <SelectItem value="PG3">PG3 - Electrical</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Work Center</Label>
              <Input placeholder="Work Center" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Functional Location</Label>
              <Input placeholder="Functional Location" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Equipment</Label>
              <Input placeholder="Equipment Number" />
            </div>
            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
              <Label className="text-xs">Description</Label>
              <Textarea placeholder="Work order description" rows={3} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="operations">
        <TabsList>
          <TabsTrigger value="operations">Operations</TabsTrigger>
          <TabsTrigger value="components">Components</TabsTrigger>
        </TabsList>

        <TabsContent value="operations">
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Operations</CardTitle>
                <Button size="sm" variant="outline" onClick={addOperation}><Plus className="h-3 w-3 mr-1" /> Add</Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Op. No</TableHead>
                    <TableHead>Operation Text</TableHead>
                    <TableHead className="w-24">Activity</TableHead>
                    <TableHead className="w-20">Hours</TableHead>
                    <TableHead className="w-20">Persons</TableHead>
                    <TableHead className="w-16">Unit</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {operations.map((op, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-mono text-xs">{op.OperationNumber}</TableCell>
                      <TableCell><Input placeholder="Operation text" className="h-8 text-sm" /></TableCell>
                      <TableCell><Input placeholder="Activity" className="h-8 text-sm" /></TableCell>
                      <TableCell><Input type="number" placeholder="0" className="h-8 text-sm" /></TableCell>
                      <TableCell><Input type="number" defaultValue={1} className="h-8 text-sm" /></TableCell>
                      <TableCell className="text-xs">HR</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setOperations(operations.filter((_, i) => i !== idx))}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="components">
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Components</CardTitle>
                <Button size="sm" variant="outline" onClick={addComponent}><Plus className="h-3 w-3 mr-1" /> Add</Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Item</TableHead>
                    <TableHead>Component</TableHead>
                    <TableHead className="w-16">Qty</TableHead>
                    <TableHead className="w-24">Type</TableHead>
                    <TableHead className="w-24">Stor. Loc.</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {components.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">No components added. Click "Add" to add components.</TableCell></TableRow>
                  ) : components.map((comp, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-mono text-xs">{comp.ItemNumber}</TableCell>
                      <TableCell><Input placeholder="Component number" className="h-8 text-sm" /></TableCell>
                      <TableCell><Input type="number" defaultValue={1} className="h-8 text-sm" /></TableCell>
                      <TableCell><Input placeholder="Type" className="h-8 text-sm" /></TableCell>
                      <TableCell><Input placeholder="Location" className="h-8 text-sm" /></TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setComponents(components.filter((_, i) => i !== idx))}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CreateWorkOrder;

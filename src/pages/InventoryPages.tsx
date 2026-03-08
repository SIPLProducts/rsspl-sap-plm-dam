// Inventory & Procurement pages
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/StatusBadges';
import { mockPermits, mockGoodsReceipts, mockPurchaseRequisitions, mockStock, mockPhysicalInventory } from '@/data/mockData';
import { useNavigate } from 'react-router-dom';
import { Plus, Save, X, Search, Trash2, Printer, RotateCcw, Package, AlertTriangle, Ban } from 'lucide-react';
import { toast } from 'sonner';
import { useState, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

// ============ PERMITS ============
export const Permits = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Permits" description="Work permits management">
        <Button onClick={() => navigate('/permits/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Add Permit</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow><TableHead>Permit No.</TableHead><TableHead>Description</TableHead><TableHead>Category</TableHead><TableHead className="hidden md:table-cell">Order Release</TableHead><TableHead className="hidden md:table-cell">Completion</TableHead></TableRow></TableHeader>
          <TableBody>{mockPermits.map(p => (
            <TableRow key={p.PermitNumber} className="hover:bg-muted/50">
              <TableCell className="font-mono text-xs font-medium text-primary">{p.PermitNumber}</TableCell>
              <TableCell className="text-sm">{p.PermitText}</TableCell>
              <TableCell><Badge variant="outline" className="text-[11px]">{p.PermitCategory}</Badge></TableCell>
              <TableCell className="hidden md:table-cell"><Checkbox checked={p.OrderRelease} disabled /></TableCell>
              <TableCell className="hidden md:table-cell"><Checkbox checked={p.OrderCompletion} disabled /></TableCell>
            </TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

export const CreatePermit = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Create Permit">
        <Button variant="outline"><Printer className="h-4 w-4 mr-1" /> Print</Button>
        <Button onClick={() => { toast.success('Permit created (mock)'); navigate('/permits'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/permits')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Permit Number</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Permit Text</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Category</Label><Select><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Hot Work">Hot Work</SelectItem><SelectItem value="Confined Space">Confined Space</SelectItem><SelectItem value="Electrical">Electrical</SelectItem></SelectContent></Select></div>
          <div className="flex items-center gap-3 pt-6"><Checkbox id="release" /><Label htmlFor="release" className="text-xs">Order Release</Label></div>
          <div className="flex items-center gap-3 pt-6"><Checkbox id="completion" /><Label htmlFor="completion" className="text-xs">Order Completion</Label></div>
        </div>
      </CardContent></Card>
    </div>
  );
};

// ============ GOODS RECEIPT ============
export const GoodsReceipt = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Goods Receipt" description="Receive goods against purchase orders">
        <Button onClick={() => navigate('/goods-receipt/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create</Button>
      </PageHeader>
      {mockGoodsReceipts.map(gr => (
        <Card key={gr.DocumentNumber} className="glass-card">
          <CardHeader><CardTitle className="text-base">{gr.DocumentNumber} <span className="text-xs text-muted-foreground ml-2">PO: {gr.PONumber} | {gr.VendorName}</span></CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table><TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Material</TableHead><TableHead>Description</TableHead><TableHead>Mov. Type</TableHead><TableHead>Qty</TableHead><TableHead className="hidden md:table-cell">Stor. Loc.</TableHead></TableRow></TableHeader>
              <TableBody>{gr.Materials.map(m => (
                <TableRow key={m.ItemNumber}><TableCell className="font-mono text-xs">{m.ItemNumber}</TableCell><TableCell className="text-xs">{m.MaterialNumber}</TableCell><TableCell className="text-sm">{m.Description}</TableCell><TableCell className="text-xs">{m.MovementType}</TableCell><TableCell>{m.Quantity} {m.Unit}</TableCell><TableCell className="hidden md:table-cell text-xs">{m.StorageLocation}</TableCell></TableRow>
              ))}</TableBody></Table>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export const CreateGoodsReceipt = () => {
  const navigate = useNavigate();
  const [materials, setMaterials] = useState([{ ItemNumber: '0010', MaterialNumber:'', MovementType:'101', Description:'', StorageLocation:'', Quantity:0, Unit:'EA' }]);
  return (
    <div className="space-y-6">
      <PageHeader title="Create Goods Receipt">
        <Button onClick={() => { toast.success('GR posted (mock)'); navigate('/goods-receipt'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Post</Button>
        <Button variant="outline" onClick={() => navigate('/goods-receipt')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">PO Number</Label><div className="flex gap-2"><Input /><Button size="icon" variant="outline"><Search className="h-4 w-4" /></Button></div></div>
          <div className="space-y-1.5"><Label className="text-xs">Document Date</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Posting Date</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Vendor Number</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Vendor Name</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Description</Label><Input /></div>
        </div>
      </CardContent></Card>
      <Card className="glass-card"><CardHeader className="pb-2"><div className="flex items-center justify-between"><CardTitle className="text-base">Materials</CardTitle>
        <Button size="sm" variant="outline" onClick={() => setMaterials([...materials, { ItemNumber:String((materials.length+1)*10).padStart(4,'0'), MaterialNumber:'', MovementType:'101', Description:'', StorageLocation:'', Quantity:0, Unit:'EA' }])}><Plus className="h-3 w-3 mr-1" /> Add</Button>
      </div></CardHeader><CardContent className="p-0">
        <Table><TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Material No.</TableHead><TableHead>Mov. Type</TableHead><TableHead>Description</TableHead><TableHead>Stor. Loc.</TableHead><TableHead>Qty</TableHead><TableHead className="w-12"></TableHead></TableRow></TableHeader>
          <TableBody>{materials.map((_, idx) => (
            <TableRow key={idx}><TableCell className="font-mono text-xs">{materials[idx].ItemNumber}</TableCell><TableCell><Input className="h-8 text-sm" /></TableCell><TableCell><Input className="h-8 text-sm w-16" defaultValue="101" /></TableCell><TableCell><Input className="h-8 text-sm" /></TableCell><TableCell><Input className="h-8 text-sm w-16" /></TableCell><TableCell><Input type="number" className="h-8 text-sm w-16" /></TableCell>
              <TableCell><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setMaterials(materials.filter((_,i)=>i!==idx))}><Trash2 className="h-3 w-3 text-destructive" /></Button></TableCell></TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

// ============ PURCHASE REQUISITION ============
export const PurchaseRequisitionPage = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Purchase Requisitions" description="Material procurement requests">
        <Button onClick={() => navigate('/purchase-requisition/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create PR</Button>
      </PageHeader>
      {mockPurchaseRequisitions.map(pr => (
        <Card key={pr.PRNumber} className="glass-card">
          <CardHeader><CardTitle className="text-base">{pr.PRNumber} <span className="text-xs text-muted-foreground ml-2">Type: {pr.DocumentType}</span></CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table><TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Material</TableHead><TableHead>Description</TableHead><TableHead>Qty</TableHead><TableHead className="hidden md:table-cell">Price</TableHead><TableHead className="hidden md:table-cell">Delivery</TableHead></TableRow></TableHeader>
              <TableBody>{pr.Items.map(i => (
                <TableRow key={i.ItemNumber}><TableCell className="font-mono text-xs">{i.ItemNumber}</TableCell><TableCell className="text-xs">{i.MaterialNumber}</TableCell><TableCell className="text-sm">{i.Description}</TableCell><TableCell>{i.Quantity}</TableCell><TableCell className="hidden md:table-cell">{i.Currency} {i.ValuationPrice.toFixed(2)}</TableCell><TableCell className="hidden md:table-cell text-xs">{i.DeliveryDate}</TableCell></TableRow>
              ))}</TableBody></Table>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export const CreatePurchaseRequisition = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState([{ num: '0010' }]);
  return (
    <div className="space-y-6">
      <PageHeader title="Create Purchase Requisition">
        <Button onClick={() => { toast.success('PR created (mock)'); navigate('/purchase-requisition'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/purchase-requisition')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="pt-6">
        <div className="space-y-1.5 max-w-xs"><Label className="text-xs">Document Type</Label><Select><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="NB">NB - Standard</SelectItem></SelectContent></Select></div>
      </CardContent></Card>
      <Card className="glass-card"><CardHeader className="pb-2"><div className="flex items-center justify-between"><CardTitle className="text-base">Items</CardTitle>
        <Button size="sm" variant="outline" onClick={() => setItems([...items, { num: String((items.length+1)*10).padStart(4,'0') }])}><Plus className="h-3 w-3 mr-1" /> Add</Button>
      </div></CardHeader><CardContent className="p-0">
        <Table><TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Material No.</TableHead><TableHead>PR Group</TableHead><TableHead>Currency</TableHead><TableHead>Qty</TableHead><TableHead>Batch No.</TableHead><TableHead className="w-12"></TableHead></TableRow></TableHeader>
          <TableBody>{items.map((item, idx) => (
            <TableRow key={idx}><TableCell className="font-mono text-xs">{item.num}</TableCell><TableCell><Input className="h-8 text-sm" /></TableCell><TableCell><Input className="h-8 text-sm w-20" /></TableCell><TableCell><Input className="h-8 text-sm w-16" defaultValue="USD" /></TableCell><TableCell><Input type="number" className="h-8 text-sm w-16" /></TableCell><TableCell><Input className="h-8 text-sm w-20" /></TableCell>
              <TableCell><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setItems(items.filter((_,i)=>i!==idx))}><Trash2 className="h-3 w-3 text-destructive" /></Button></TableCell></TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

// ============ STOCK LOOKUP ============
export const StockLookup = () => {
  const [search, setSearch] = useState('');
  const filtered = mockStock.filter(s => s.Description.toLowerCase().includes(search.toLowerCase()) || s.MaterialNumber.includes(search));
  return (
    <div className="space-y-6">
      <PageHeader title="Stock Lookup" description="Check material availability" />
      <Card className="glass-card"><CardContent className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-0">
          <div className="space-y-1.5"><Label className="text-xs">Plant</Label><Select><SelectTrigger><SelectValue placeholder="Plant" /></SelectTrigger><SelectContent><SelectItem value="1000">1000</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Material Number</Label><Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." /></div>
          <div className="flex items-end"><Button className="w-full"><Search className="h-4 w-4 mr-1" /> Fetch</Button></div>
        </div>
      </CardContent></Card>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow><TableHead>Material</TableHead><TableHead>Description</TableHead><TableHead>Unrestricted</TableHead><TableHead className="hidden md:table-cell">QI</TableHead><TableHead className="hidden md:table-cell">Blocked</TableHead><TableHead className="hidden lg:table-cell">Stor. Loc.</TableHead><TableHead>Unit</TableHead></TableRow></TableHeader>
          <TableBody>{filtered.map(s => (
            <TableRow key={s.MaterialNumber} className="hover:bg-muted/50"><TableCell className="font-mono text-xs font-medium text-primary">{s.MaterialNumber}</TableCell><TableCell className="text-sm">{s.Description}</TableCell><TableCell className="font-medium">{s.UnrestrictedStock}</TableCell><TableCell className="hidden md:table-cell">{s.QualityInspection}</TableCell><TableCell className="hidden md:table-cell">{s.BlockedStock}</TableCell><TableCell className="hidden lg:table-cell text-xs">{s.StorageLocation}</TableCell><TableCell className="text-xs">{s.Unit}</TableCell></TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

// ============ STOCK TRANSFER / PHYSICAL INVENTORY ============
export const StockTransfer = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Stock Transfer / Physical Inventory" description="Manage stock movements and inventory counts">
        <Button onClick={() => navigate('/stock-transfer/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow><TableHead>Doc No.</TableHead><TableHead>Plant</TableHead><TableHead>Material</TableHead><TableHead className="hidden md:table-cell">Stor. Loc.</TableHead><TableHead className="hidden md:table-cell">Type</TableHead><TableHead className="hidden lg:table-cell">Date</TableHead></TableRow></TableHeader>
          <TableBody>{mockPhysicalInventory.map(pi => (
            <TableRow key={pi.DocumentNumber} className="hover:bg-muted/50"><TableCell className="font-mono text-xs font-medium text-primary">{pi.DocumentNumber}</TableCell><TableCell className="text-xs">{pi.Plant}</TableCell><TableCell className="text-xs">{pi.MaterialNumber}</TableCell><TableCell className="hidden md:table-cell text-xs">{pi.StorageLocation}</TableCell><TableCell className="hidden md:table-cell text-xs">{pi.RequirementType}</TableCell><TableCell className="hidden lg:table-cell text-xs">{pi.DocumentDate}</TableCell></TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

export const CreatePhysicalInventory = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Create Physical Inventory">
        <Button onClick={() => { toast.success('PI document created (mock)'); navigate('/stock-transfer'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/stock-transfer')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Plant</Label><Select><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="1000">1000</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Storage Location</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Special Stock</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Document Date</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Goods Issue Date</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Material Number</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Requirement Type</Label><Select><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Cycle Count">Cycle Count</SelectItem><SelectItem value="Annual">Annual</SelectItem></SelectContent></Select></div>
        </div>
      </CardContent></Card>
    </div>
  );
};

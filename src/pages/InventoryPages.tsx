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

// ============ STOCK LOOKUP (MB52) ============
const stockPlants = [...new Set(mockStock.map(s => s.Plant))];
const stockLocations = [...new Set(mockStock.map(s => s.StorageLocation))];
const materialTypes = [...new Set(mockStock.map(s => s.MaterialType))];
const materialGroups = [...new Set(mockStock.map(s => s.MaterialGroup))];
const chartColors = ['hsl(210, 70%, 55%)', 'hsl(250, 70%, 55%)', 'hsl(170, 70%, 45%)', 'hsl(30, 80%, 55%)', 'hsl(340, 70%, 55%)', 'hsl(90, 60%, 45%)', 'hsl(0, 70%, 55%)', 'hsl(280, 60%, 55%)'];

export const StockLookup = () => {
  const [search, setSearch] = useState('');
  const [plantFilter, setPlantFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [matTypeFilter, setMatTypeFilter] = useState<string>('all');
  const [matGroupFilter, setMatGroupFilter] = useState<string>('all');
  const [stockTypeFilter, setStockTypeFilter] = useState<string>('all');

  const filtered = mockStock.filter(s => {
    const matchSearch = s.Description.toLowerCase().includes(search.toLowerCase()) || s.MaterialNumber.toLowerCase().includes(search.toLowerCase());
    const matchPlant = plantFilter === 'all' || s.Plant === plantFilter;
    const matchLocation = locationFilter === 'all' || s.StorageLocation === locationFilter;
    const matchMatType = matTypeFilter === 'all' || s.MaterialType === matTypeFilter;
    const matchMatGroup = matGroupFilter === 'all' || s.MaterialGroup === matGroupFilter;
    const matchStockType = stockTypeFilter === 'all' ||
      (stockTypeFilter === 'unrestricted' && s.UnrestrictedStock > 0) ||
      (stockTypeFilter === 'qi' && s.QualityInspection > 0) ||
      (stockTypeFilter === 'blocked' && s.BlockedStock > 0) ||
      (stockTypeFilter === 'intransit' && s.InTransitStock > 0) ||
      (stockTypeFilter === 'zero' && s.TotalStock === 0);
    return matchSearch && matchPlant && matchLocation && matchMatType && matchMatGroup && matchStockType;
  });

  const resetFilters = () => { setSearch(''); setPlantFilter('all'); setLocationFilter('all'); setMatTypeFilter('all'); setMatGroupFilter('all'); setStockTypeFilter('all'); };
  const hasActiveFilters = search || plantFilter !== 'all' || locationFilter !== 'all' || matTypeFilter !== 'all' || matGroupFilter !== 'all' || stockTypeFilter !== 'all';

  const totals = useMemo(() => ({
    unrestricted: filtered.reduce((a, s) => a + s.UnrestrictedStock, 0),
    qi: filtered.reduce((a, s) => a + s.QualityInspection, 0),
    blocked: filtered.reduce((a, s) => a + s.BlockedStock, 0),
    inTransit: filtered.reduce((a, s) => a + s.InTransitStock, 0),
    totalValue: filtered.reduce((a, s) => a + s.TotalValue, 0),
    materials: filtered.length,
  }), [filtered]);

  const plantData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(s => { counts[`Plant ${s.Plant}`] = (counts[`Plant ${s.Plant}`] || 0) + s.TotalStock; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  const groupData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(s => { counts[s.MaterialGroup] = (counts[s.MaterialGroup] || 0) + s.TotalStock; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: chartColors[i % chartColors.length] }));
  }, [filtered]);

  const stockTypeData = useMemo(() => [
    { name: 'Unrestricted', count: totals.unrestricted, fill: 'hsl(142, 71%, 45%)' },
    { name: 'QI', count: totals.qi, fill: 'hsl(40, 80%, 50%)' },
    { name: 'Blocked', count: totals.blocked, fill: 'hsl(0, 70%, 55%)' },
    { name: 'In Transit', count: totals.inTransit, fill: 'hsl(210, 70%, 55%)' },
  ].filter(d => d.count > 0), [totals]);

  return (
    <div className="space-y-6">
      <PageHeader title="Warehouse Stocks (MB52)" description="Display warehouse stocks for material — SAP Transaction MB52" />

      {/* Selection Screen */}
      <Card className="glass-card">
        <CardHeader className="pb-2"><CardTitle className="text-sm">Selection Criteria</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Material number or description..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs text-muted-foreground">
                <RotateCcw className="h-3 w-3 mr-1" /> Reset
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <Select value={plantFilter} onValueChange={setPlantFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Plant" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Plants</SelectItem>
                {stockPlants.map(p => <SelectItem key={p} value={p}>Plant {p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Stor. Location" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {stockLocations.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={matTypeFilter} onValueChange={setMatTypeFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Material Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {materialTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={matGroupFilter} onValueChange={setMatGroupFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Material Group" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Groups</SelectItem>
                {materialGroups.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={stockTypeFilter} onValueChange={setStockTypeFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Stock Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Stock</SelectItem>
                <SelectItem value="unrestricted">Unrestricted</SelectItem>
                <SelectItem value="qi">Quality Inspection</SelectItem>
                <SelectItem value="blocked">Blocked</SelectItem>
                <SelectItem value="intransit">In Transit</SelectItem>
                <SelectItem value="zero">Zero Stock</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="glass-card border-l-4 border-l-primary">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Materials</p>
            <p className="text-2xl font-bold text-primary">{totals.materials}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4" style={{ borderLeftColor: 'hsl(142, 71%, 45%)' }}>
          <CardContent className="p-3">
            <div className="flex items-center gap-1"><Package className="h-3 w-3 text-muted-foreground" /><p className="text-[10px] text-muted-foreground uppercase tracking-wider">Unrestricted</p></div>
            <p className="text-2xl font-bold" style={{ color: 'hsl(142, 71%, 45%)' }}>{totals.unrestricted}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4 border-l-warning">
          <CardContent className="p-3">
            <div className="flex items-center gap-1"><AlertTriangle className="h-3 w-3 text-muted-foreground" /><p className="text-[10px] text-muted-foreground uppercase tracking-wider">Quality Insp.</p></div>
            <p className="text-2xl font-bold text-warning">{totals.qi}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4 border-l-destructive">
          <CardContent className="p-3">
            <div className="flex items-center gap-1"><Ban className="h-3 w-3 text-muted-foreground" /><p className="text-[10px] text-muted-foreground uppercase tracking-wider">Blocked</p></div>
            <p className="text-2xl font-bold text-destructive">{totals.blocked}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4" style={{ borderLeftColor: 'hsl(210, 70%, 55%)' }}>
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">In Transit</p>
            <p className="text-2xl font-bold" style={{ color: 'hsl(210, 70%, 55%)' }}>{totals.inTransit}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4 border-l-primary">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total Value</p>
            <p className="text-lg font-bold text-primary">${totals.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Stock by Type</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={stockTypeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 11, fontWeight: 600 }}>
                  {stockTypeData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Stock by Plant</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={plantData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 11, fontWeight: 600 }}>
                  {plantData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Stock by Material Group</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={groupData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={60} label={({ name, count }) => `${name.substring(0, 6)}… (${count})`}>
                  {groupData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* MB52 Stock Table */}
      <Card className="glass-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Package className="h-4 w-4 text-primary" /> Warehouse Stocks — {filtered.length} Material(s)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[10px] uppercase">Material</TableHead>
                  <TableHead className="text-[10px] uppercase">Description</TableHead>
                  <TableHead className="text-[10px] uppercase">Plant</TableHead>
                  <TableHead className="text-[10px] uppercase">SLoc</TableHead>
                  <TableHead className="text-[10px] uppercase hidden md:table-cell">Type</TableHead>
                  <TableHead className="text-[10px] uppercase hidden md:table-cell">Group</TableHead>
                  <TableHead className="text-[10px] uppercase hidden lg:table-cell">Batch</TableHead>
                  <TableHead className="text-[10px] uppercase text-right">Unrest.</TableHead>
                  <TableHead className="text-[10px] uppercase text-right">QI</TableHead>
                  <TableHead className="text-[10px] uppercase text-right">Blocked</TableHead>
                  <TableHead className="text-[10px] uppercase text-right hidden md:table-cell">Transit</TableHead>
                  <TableHead className="text-[10px] uppercase text-right font-semibold">Total</TableHead>
                  <TableHead className="text-[10px] uppercase">UoM</TableHead>
                  <TableHead className="text-[10px] uppercase text-right hidden lg:table-cell">Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={14} className="text-center text-sm text-muted-foreground py-8">
                      No materials found matching the selection criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  <>
                    {filtered.map(s => (
                      <TableRow key={`${s.MaterialNumber}-${s.Plant}-${s.StorageLocation}`} className="hover:bg-muted/50">
                        <TableCell className="font-mono text-xs font-medium text-primary">{s.MaterialNumber}</TableCell>
                        <TableCell className="text-xs max-w-[200px] truncate">{s.Description}</TableCell>
                        <TableCell className="text-xs">{s.Plant}</TableCell>
                        <TableCell className="text-xs">{s.StorageLocation}</TableCell>
                        <TableCell className="hidden md:table-cell"><Badge variant="outline" className="text-[10px]">{s.MaterialType}</Badge></TableCell>
                        <TableCell className="hidden md:table-cell text-[11px]">{s.MaterialGroup}</TableCell>
                        <TableCell className="hidden lg:table-cell text-xs font-mono">{s.Batch || '—'}</TableCell>
                        <TableCell className={cn("text-right text-xs font-medium", s.UnrestrictedStock > 0 && "text-green-600")}>{s.UnrestrictedStock}</TableCell>
                        <TableCell className={cn("text-right text-xs", s.QualityInspection > 0 && "text-warning font-medium")}>{s.QualityInspection}</TableCell>
                        <TableCell className={cn("text-right text-xs", s.BlockedStock > 0 && "text-destructive font-medium")}>{s.BlockedStock}</TableCell>
                        <TableCell className={cn("hidden md:table-cell text-right text-xs", s.InTransitStock > 0 && "text-blue-500 font-medium")}>{s.InTransitStock}</TableCell>
                        <TableCell className="text-right text-xs font-bold">{s.TotalStock}</TableCell>
                        <TableCell className="text-xs">{s.Unit}</TableCell>
                        <TableCell className="hidden lg:table-cell text-right text-xs font-mono">{s.Currency} {s.TotalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                      </TableRow>
                    ))}
                    {/* Totals Row */}
                    <TableRow className="bg-muted/30 font-semibold border-t-2">
                      <TableCell colSpan={7} className="text-xs text-right">Totals:</TableCell>
                      <TableCell className="text-right text-xs text-green-600">{totals.unrestricted}</TableCell>
                      <TableCell className="text-right text-xs text-warning">{totals.qi}</TableCell>
                      <TableCell className="text-right text-xs text-destructive">{totals.blocked}</TableCell>
                      <TableCell className="hidden md:table-cell text-right text-xs text-blue-500">{totals.inTransit}</TableCell>
                      <TableCell className="text-right text-xs">{filtered.reduce((a, s) => a + s.TotalStock, 0)}</TableCell>
                      <TableCell></TableCell>
                      <TableCell className="hidden lg:table-cell text-right text-xs font-mono">USD {totals.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                    </TableRow>
                  </>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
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

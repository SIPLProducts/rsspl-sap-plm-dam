import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { differenceInDays, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/StatusBadges';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { mockEquipment } from '@/data/mockData';
import { Plus, Search, RotateCcw, QrCode, Download, Printer, RefreshCw, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import { findActiveConfig, callSapViaProxy } from '@/lib/sapConfig';
import { useRole } from '@/lib/roles';
import type { Equipment } from '@/types/sap';

const pick = (obj: Record<string, unknown>, keys: string[]): string => {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v);
  }
  return '';
};

const mapSapToEquipment = (item: Record<string, unknown>): Equipment => ({
  EquipmentNumber: pick(item, ['EquipmentNumber', 'EQUNR', 'Equipment']),
  Description: pick(item, ['Description', 'KTX01', 'EQKTX', 'SHORTTEXT', 'ShortText']),
  ObjectType: pick(item, ['ObjectType', 'EQART']) || 'GENERAL',
  Category: pick(item, ['Category', 'EQTYP']) || 'M',
  Manufacturer: pick(item, ['Manufacturer', 'HERST']),
  MaintenancePlant: pick(item, ['MaintenancePlant', 'SWERK', 'PLANT']),
  PlanningPlant: pick(item, ['PlanningPlant', 'IWERK']),
  FunctionalLocation: pick(item, ['FunctionalLocation', 'TPLNR']),
  WorkCenter: pick(item, ['WorkCenter', 'WorkCentre', 'LGWID', 'ARBPL']),
  CostCenter: pick(item, ['CostCenter', 'CostCentre', 'KOSTL']),
  StorageLocation: pick(item, ['StorageLocation', 'STORT']),
  WarrantyEndDate: pick(item, ['WarrantyEndDate', 'WARRANTY', 'GWLEN']) || '2099-12-31',
  ManufacturingDate: pick(item, ['ManufacturingDate', 'HERLD', 'INBDT']) || '',
  Status: ((pick(item, ['Status', 'STATUS']) || 'ACTIVE').toUpperCase() as Equipment['Status']),
});

const typeColors = ['hsl(210, 70%, 55%)', 'hsl(250, 70%, 55%)', 'hsl(170, 70%, 45%)', 'hsl(30, 80%, 55%)', 'hsl(340, 70%, 55%)', 'hsl(90, 60%, 45%)'];

const EquipmentPage = () => {
  const navigate = useNavigate();
  const { isReadOnly } = useRole();
  const qrRef = useRef<HTMLDivElement>(null);
  const [equipment, setEquipment] = useState<Equipment[]>(mockEquipment);
  const [usingSap, setUsingSap] = useState(false);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [plantFilter, setPlantFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [manufacturerFilter, setManufacturerFilter] = useState<string>('all');
  const [selectedQREquipment, setSelectedQREquipment] = useState<Equipment | null>(null);

  const objectTypes = useMemo(() => [...new Set(equipment.map(e => e.ObjectType).filter(Boolean))], [equipment]);
  const plants = useMemo(() => [...new Set(equipment.map(e => e.MaintenancePlant).filter(Boolean))], [equipment]);
  const funcLocations = useMemo(() => [...new Set(equipment.map(e => e.FunctionalLocation).filter(Boolean))], [equipment]);
  const statuses = useMemo(() => [...new Set(equipment.map(e => e.Status).filter(Boolean))], [equipment]);
  const manufacturers = useMemo(() => [...new Set(equipment.map(e => e.Manufacturer).filter(Boolean))], [equipment]);

  const fetchEquipment = useCallback(async (showToast = true) => {
    const config =
      findActiveConfig('Get Equipment', 'GET') ||
      findActiveConfig('equipment', 'GET') ||
      findActiveConfig('equi', 'GET') ||
      findActiveConfig('equnr', 'GET');
    if (!config) {
      if (showToast) toast.info('No GET Equipment API configured — showing mock data');
      setUsingSap(false);
      setEquipment(mockEquipment);
      return;
    }
    setLoading(true);
    try {
      const res = await callSapViaProxy(config);
      let parsed: unknown;
      try { parsed = JSON.parse(res.body); } catch { parsed = res.body; }
      let list: Record<string, unknown>[] = [];
      if (Array.isArray(parsed)) list = parsed as Record<string, unknown>[];
      else if (parsed && typeof parsed === 'object') {
        const p = parsed as Record<string, unknown>;
        const d = p.d as Record<string, unknown> | undefined;
        if (d?.results && Array.isArray(d.results)) list = d.results as Record<string, unknown>[];
        else if (Array.isArray(p.results)) list = p.results as Record<string, unknown>[];
        else if (Array.isArray(p.data)) list = p.data as Record<string, unknown>[];
        else if (Array.isArray(p.ITEMS)) list = p.ITEMS as Record<string, unknown>[];
        else list = [p];
      }
      const mapped = list.map(mapSapToEquipment).filter(e => e.EquipmentNumber);
      if (mapped.length === 0) {
        if (showToast) toast.warning('SAP returned no equipment — showing mock data');
        setUsingSap(false);
        setEquipment(mockEquipment);
      } else {
        setEquipment(mapped);
        setUsingSap(true);
        if (showToast) toast.success(`Loaded ${mapped.length} equipment from SAP`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch equipment';
      toast.error(msg);
      setUsingSap(false);
      setEquipment(mockEquipment);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEquipment(false); }, [fetchEquipment]);

  const filtered = equipment.filter(e => {
    const matchSearch = e.Description.toLowerCase().includes(search.toLowerCase()) || e.EquipmentNumber.toLowerCase().includes(search.toLowerCase());
    const matchPlant = plantFilter === 'all' || e.MaintenancePlant === plantFilter;
    const matchType = typeFilter === 'all' || e.ObjectType === typeFilter;
    const matchLocation = locationFilter === 'all' || e.FunctionalLocation === locationFilter;
    const matchStatus = statusFilter === 'all' || e.Status === statusFilter;
    const matchManufacturer = manufacturerFilter === 'all' || e.Manufacturer === manufacturerFilter;
    return matchSearch && matchPlant && matchType && matchLocation && matchStatus && matchManufacturer;
  });

  const resetFilters = () => {
    setSearch('');
    setPlantFilter('all');
    setTypeFilter('all');
    setLocationFilter('all');
    setStatusFilter('all');
    setManufacturerFilter('all');
  };

  const hasActiveFilters = search || plantFilter !== 'all' || typeFilter !== 'all' || locationFilter !== 'all' || statusFilter !== 'all' || manufacturerFilter !== 'all';

  const downloadQR = (equipment: Equipment) => {
    if (!qrRef.current) return;
    const svg = qrRef.current.querySelector('svg');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      ctx?.drawImage(img, 0, 0, 300, 300);
      const a = document.createElement('a');
      a.download = `QR-${equipment.EquipmentNumber}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
      toast.success('QR Code downloaded');
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  const printQR = (equipment: Equipment) => {
    if (!qrRef.current) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html><head><title>QR - ${equipment.EquipmentNumber}</title>
      <style>body{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;font-family:sans-serif;margin:0}
      .label{margin-top:12px;font-size:14px;font-weight:600}.sub{font-size:11px;color:#666;margin-top:4px}</style></head>
      <body>${qrRef.current.innerHTML}
      <div class="label">${equipment.EquipmentNumber}</div>
      <div class="sub">${equipment.FunctionalLocation} | Plant ${equipment.MaintenancePlant}</div>
      <script>setTimeout(()=>{window.print();window.close()},500)</script></body></html>
    `);
  };

  const typeData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(e => { counts[e.ObjectType] = (counts[e.ObjectType] || 0) + 1; });
    return Object.entries(counts).map(([type, count], i) => ({
      name: type, count, fill: typeColors[i % typeColors.length],
    }));
  }, [filtered]);

  const statusData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(e => { counts[e.Status] = (counts[e.Status] || 0) + 1; });
    return Object.entries(counts).map(([status, count]) => ({
      name: status, count,
      fill: status === 'ACTIVE' ? 'hsl(var(--success, 142 71% 45%))' : 'hsl(var(--muted-foreground))',
    }));
  }, [filtered]);

  const locationData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(e => {
      const loc = e.FunctionalLocation?.trim() || 'Unassigned';
      counts[loc] = (counts[loc] || 0) + 1;
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const TOP_N = 8;
    const top = sorted.slice(0, TOP_N);
    const rest = sorted.slice(TOP_N);
    const restTotal = rest.reduce((s, [, c]) => s + c, 0);
    const result = top.map(([loc, count], i) => ({
      name: loc.length > 22 ? loc.slice(0, 20) + '…' : loc,
      fullName: loc,
      count,
      fill: typeColors[i % typeColors.length],
    }));
    if (restTotal > 0) {
      result.push({
        name: `Other (${rest.length})`,
        fullName: `Other (${rest.length} locations)`,
        count: restTotal,
        fill: 'hsl(220, 10%, 60%)',
      });
    }
    return result;
  }, [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader title="Equipment" description="Equipment master data management">
        <Badge variant="outline" className={usingSap ? 'bg-success/10 text-success border-success/30' : 'bg-muted text-muted-foreground border-border'}>
          {usingSap ? 'Live SAP' : 'Mock Data'}
        </Badge>
        <Button variant="outline" onClick={() => fetchEquipment(true)} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1" />}
          Refresh
        </Button>
        {!isReadOnly && (
          <Button onClick={() => navigate('/equipment/create')} className="gradient-primary border-0 text-white">
            <Plus className="h-4 w-4 mr-1" /> Create Equipment
          </Button>
        )}
      </PageHeader>

      {/* Filters */}
      <Card className="glass-card">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by equipment number or description..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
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
                {plants.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {objectTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Func. Location" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {funcLocations.map(fl => <SelectItem key={fl} value={fl}>{fl}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={manufacturerFilter} onValueChange={setManufacturerFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Manufacturer" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Manufacturers</SelectItem>
                {manufacturers.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Summary Count Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="glass-card border-l-4 border-l-primary">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total</p>
            <p className="text-2xl font-bold text-primary">{filtered.length}</p>
          </CardContent>
        </Card>
        {typeData.map(t => (
          <Card key={t.name} className="glass-card">
            <CardContent className="p-3">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{t.name}</p>
              <p className="text-2xl font-bold" style={{ color: t.fill }}>{t.count}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Type ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={typeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 11, fontWeight: 600 }}>
                  {typeData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Status ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={statusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 11, fontWeight: 600 }}>
                  {statusData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Func. Location ({filtered.length})</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={locationData} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={110} interval={0} />
                <Tooltip
                  formatter={(value: number) => [value, 'Equipment']}
                  labelFormatter={(label, payload) => (payload && payload[0]?.payload?.fullName) || label}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} label={{ position: 'right', fontSize: 10, fontWeight: 600 }}>
                  {locationData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Grid */}
      <Card className="glass-card">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] uppercase">Equipment No.</TableHead>
                <TableHead className="text-[10px] uppercase">Description</TableHead>
                <TableHead className="text-[10px] uppercase">Type</TableHead>
                <TableHead className="text-[10px] uppercase">Status</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Plant</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Manufacturer</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Func. Location</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Warranty Start</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Warranty End</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Warranty</TableHead>
                <TableHead className="text-[10px] uppercase">QR Code</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} className="text-center text-sm text-muted-foreground py-8">
                    No equipment matches the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map(e => {
                  const today = new Date();
                  const warrantyEnd = parseISO(e.WarrantyEndDate);
                  const daysLeft = differenceInDays(warrantyEnd, today);
                  const isExpired = daysLeft < 0;
                  const isExpiringSoon = !isExpired && daysLeft <= 90;

                  return (
                    <TableRow key={e.EquipmentNumber} className="hover:bg-muted/50">
                      <TableCell>
                        <Button
                          variant="link"
                          className="h-auto p-0 font-mono text-xs font-medium text-primary"
                          onClick={() => navigate(`/equipment/${encodeURIComponent(e.EquipmentNumber)}`, { state: { equipment: e } })}
                          disabled={isReadOnly}
                        >
                          {e.EquipmentNumber}
                        </Button>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-xs">{e.Description}</TableCell>
                      <TableCell className="text-xs">{e.ObjectType}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={e.Status === 'ACTIVE' ? 'bg-success/10 text-success border-success/30' : 'bg-muted text-muted-foreground border-border'}>
                          {e.Status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs hidden md:table-cell">{e.MaintenancePlant}</TableCell>
                      <TableCell className="text-xs hidden md:table-cell">{e.Manufacturer}</TableCell>
                      <TableCell className="font-mono text-xs hidden lg:table-cell">{e.FunctionalLocation}</TableCell>
                      <TableCell className="text-xs hidden lg:table-cell">{e.ManufacturingDate}</TableCell>
                      <TableCell className="text-xs hidden lg:table-cell">{e.WarrantyEndDate}</TableCell>
                       <TableCell className="hidden lg:table-cell">
                         <Badge
                           variant="outline"
                           className={
                             isExpired
                               ? 'border-destructive/50 text-destructive bg-destructive/5 text-[10px]'
                               : isExpiringSoon
                               ? 'border-warning/50 text-warning bg-warning/5 text-[10px]'
                               : 'border-success/50 text-success bg-success/5 text-[10px]'
                           }
                         >
                           {isExpired
                             ? `Expired (${Math.abs(daysLeft)}d ago)`
                             : isExpiringSoon
                             ? `Expiring (${daysLeft}d)`
                             : `Valid (${daysLeft}d)`}
                         </Badge>
                       </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={(event) => { event.stopPropagation(); setSelectedQREquipment(e); }}>
                           <QrCode className="h-4 w-4" />
                         </Button>
                       </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* QR Code Modal */}
      <Dialog open={!!selectedQREquipment} onOpenChange={(open) => !open && setSelectedQREquipment(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Equipment QR Code</DialogTitle>
          </DialogHeader>
          {selectedQREquipment && (
            <div className="flex flex-col items-center gap-4 py-4">
              <div ref={qrRef} className="p-4 bg-white rounded-xl shadow-sm border border-border">
                <QRCodeSVG
                  value={JSON.stringify({
                    eq: selectedQREquipment.EquipmentNumber,
                    fl: selectedQREquipment.FunctionalLocation,
                    plant: selectedQREquipment.MaintenancePlant,
                  })}
                  size={200}
                  level="H"
                  includeMargin
                />
              </div>
              <div className="text-center space-y-1 w-full">
                <p className="text-sm font-bold text-foreground">{selectedQREquipment.EquipmentNumber}</p>
                <p className="text-[10px] text-muted-foreground">{selectedQREquipment.FunctionalLocation} | Plant {selectedQREquipment.MaintenancePlant}</p>
              </div>
              <div className="flex gap-2 w-full">
                <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => downloadQR(selectedQREquipment)}>
                  <Download className="h-3 w-3 mr-1" /> Download
                </Button>
                <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => printQR(selectedQREquipment)}>
                  <Printer className="h-3 w-3 mr-1" /> Print
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EquipmentPage;

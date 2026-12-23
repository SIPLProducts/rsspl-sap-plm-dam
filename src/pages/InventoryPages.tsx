import { useAppBack } from '@/hooks/useAppBack';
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
import { mockPermits, mockPurchaseRequisitions, mockStock } from '@/data/mockData';
import { useNavigate } from 'react-router-dom';
import { Plus, Save, X, Search, Trash2, Printer, RotateCcw, Package, AlertTriangle, Ban, Eye, CheckCircle2, XCircle } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { useState, useMemo, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { fetchStockLookupFromSap, loadLatestStockLookupPayload, saveLatestStockLookupPayload } from '@/lib/sapStockLookup';
import { findActiveConfig } from '@/lib/sapConfig';
import { buildPRListPayload, callPRList, cacheLivePRs, getCachedLivePR, type PRGrouped, type PRListFilters } from '@/lib/sapPurchaseRequisitionList';
import { fetchPRDetail, savePRChanges, findPRChangeConfig, type PRChangeDetail, type PRChangeItem } from '@/lib/sapPurchaseRequisitionChange';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

// ============ PERMITS ============
export const Permits = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Permits" description="Work permits management">
        <Button variant="success" onClick={() => navigate('/permits/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Add Permit</Button>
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
  const returnToPrevious = useAppBack('/permits');
  return (
    <div className="space-y-6">
      <PageHeader title="Create Permit">
        <Button variant="teal"><Printer className="h-4 w-4 mr-1" /> Print</Button>
        <Button variant="success" onClick={() => { toast.success('Permit created (mock)'); navigate('/permits'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={returnToPrevious}><X className="h-4 w-4 mr-1" /> Cancel</Button>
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



// ============ PURCHASE REQUISITION (ME51N / ME52N / ME53N) ============
const prPlants = [...new Set(mockPurchaseRequisitions.map(p => p.Plant))];
const prStatuses = [...new Set(mockPurchaseRequisitions.map(p => p.Status))];
const prPurchGroups = [...new Set(mockPurchaseRequisitions.map(p => p.PurchasingGroup))];
const prDocTypes = [...new Set(mockPurchaseRequisitions.map(p => p.DocumentType))];
const prMaterials = [...new Set(mockPurchaseRequisitions.flatMap(p => p.Items.map(i => i.MaterialNumber)))];
const prChartColors = ['hsl(210, 70%, 55%)', 'hsl(250, 70%, 55%)', 'hsl(170, 70%, 45%)', 'hsl(30, 80%, 55%)', 'hsl(340, 70%, 55%)', 'hsl(90, 60%, 45%)'];

import { PR_STATUS_LABELS, type PRStatus } from '@/types/sap';
import { PriorityBadge } from '@/components/shared/StatusBadges';
import { useParams } from 'react-router-dom';

const prStatusColors: Record<string, string> = {
  N: 'bg-blue-100 text-blue-700', A: 'bg-green-100 text-green-700', B: 'bg-purple-100 text-purple-700',
  R: 'bg-red-100 text-red-700', C: 'bg-muted text-muted-foreground',
};
const prStatusChartColors: Record<string, string> = {
  N: 'hsl(210, 70%, 55%)', A: 'hsl(142, 71%, 45%)', B: 'hsl(270, 60%, 55%)', R: 'hsl(0, 70%, 55%)', C: 'hsl(215, 15%, 60%)',
};

export const PurchaseRequisitionPage = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [plantFilter, setPlantFilter] = useState<string>('all');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [docTypeFilter, setDocTypeFilter] = useState<string>('all');
  const [materialFilter, setMaterialFilter] = useState<string>('all');

  const [liveRows, setLiveRows] = useState<PRGrouped[] | null>(null);
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [usingLive, setUsingLive] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Build filters payload
  const filtersPayload = useMemo<PRListFilters>(() => ({
    WERKS: plantFilter !== 'all' ? plantFilter : '1710',
    EKGRP: groupFilter !== 'all' ? groupFilter : '',
    BANFN: '',
    MATNR: materialFilter !== 'all' ? materialFilter : '',
    BLART: docTypeFilter !== 'all' ? docTypeFilter : 'VNB',
  }), [plantFilter, groupFilter, materialFilter, docTypeFilter]);

  // Fetch live PR list (debounced) when filters change or refresh triggered
  useEffect(() => {
    const config = findActiveConfig('PR List', 'POST') || findActiveConfig('PR', 'POST');
    if (!config) {
      setUsingLive(false);
      setLiveRows(null);
      return;
    }
    setUsingLive(true);
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const payload = buildPRListPayload(filtersPayload, 'all');
        const res = await callPRList(config, payload);
        if (res.status >= 200 && res.status < 300) {
          setLiveRows(res.rows);
          cacheLivePRs(res.rows);
        } else {
          toast.error(`PR List failed: ${res.status}`);
          setLiveRows([]);
        }
      } catch (e) {
        toast.error(`PR List error: ${e instanceof Error ? e.message : 'Unknown'}`);
        setLiveRows([]);
      } finally {
        setLoading(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [filtersPayload, refreshKey]);

  // Fetch pending count (also re-fetched on manual refresh)
  const fetchPending = async () => {
    const config = findActiveConfig('Pending PR', 'POST') || findActiveConfig('Pending', 'POST');
    if (!config) return;
    try {
      const payload = buildPRListPayload({ WERKS: '1710' }, 'pending');
      const res = await callPRList(config, payload);
      if (res.status >= 200 && res.status < 300) {
        setPendingCount(res.rows.length);
      }
    } catch (e) {
      console.warn('Pending PR fetch failed:', e);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleRefresh = () => {
    if (!usingLive) return;
    setRefreshKey(k => k + 1);
    fetchPending();
    toast.info('Refreshing PR data from SAP…');
  };

  // ===== Choose data source =====
  type Row = {
    key: string;
    PRNumber: string;
    Description: string;
    Status: string;          // raw code
    StatusLabel: string;
    StatusClass: string;
    Plant: string;
    EKGRP: string;
    BSART: string;
    Requester: string;
    CreatedDate: string;
    DeliveryDate?: string;
    ItemCount: number;
    TotalValue?: number;
    Currency?: string;
    EBELN_PO?: string;
    isLive: boolean;
  };

  const liveStatusClass = (s: PRGrouped['ReleaseStatus']): string => {
    if (s === 'Released') return 'bg-green-100 text-green-700';
    if (s === 'Converted to PO') return 'bg-purple-100 text-purple-700';
    if (s === 'Deleted') return 'bg-red-100 text-red-700';
    return 'bg-blue-100 text-blue-700';
  };

  const rows: Row[] = useMemo(() => {
    if (usingLive && liveRows) {
      return liveRows.map(r => ({
        key: r.BANFN,
        PRNumber: r.BANFN,
        Description: r.Description,
        Status: r.ReleaseStatus,
        StatusLabel: r.ReleaseStatus,
        StatusClass: liveStatusClass(r.ReleaseStatus),
        Plant: r.WERKS,
        EKGRP: r.EKGRP,
        BSART: r.BSART,
        Requester: r.AFNAM,
        CreatedDate: r.BADAT,
        DeliveryDate: r.Items[0]?.EEIND,
        ItemCount: r.ItemCount,
        EBELN_PO: r.EBELN_PO,
        isLive: true,
      }));
    }
    return mockPurchaseRequisitions.map(pr => ({
      key: pr.PRNumber,
      PRNumber: pr.PRNumber,
      Description: pr.Description,
      Status: pr.Status,
      StatusLabel: PR_STATUS_LABELS[pr.Status],
      StatusClass: prStatusColors[pr.Status],
      Plant: pr.Plant,
      EKGRP: pr.PurchasingGroup,
      BSART: pr.DocumentType,
      Requester: pr.CreatedBy,
      CreatedDate: pr.CreatedDate,
      ItemCount: pr.Items.length,
      TotalValue: pr.TotalValue,
      Currency: pr.Currency,
      isLive: false,
    }));
  }, [usingLive, liveRows]);

  const filtered = rows.filter(r => {
    const matchSearch = !search ||
      r.Description.toLowerCase().includes(search.toLowerCase()) ||
      r.PRNumber.toLowerCase().includes(search.toLowerCase()) ||
      (r.Requester || '').toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || r.Status === statusFilter;
    const matchPlant = plantFilter === 'all' || r.Plant === plantFilter;
    const matchGroup = groupFilter === 'all' || r.EKGRP === groupFilter;
    const matchDocType = docTypeFilter === 'all' || r.BSART === docTypeFilter;
    return matchSearch && matchStatus && matchPlant && matchGroup && matchDocType;
  });

  const resetFilters = () => { setSearch(''); setStatusFilter('all'); setPlantFilter('all'); setGroupFilter('all'); setDocTypeFilter('all'); setMaterialFilter('all'); };
  const hasActiveFilters = search || statusFilter !== 'all' || plantFilter !== 'all' || groupFilter !== 'all' || docTypeFilter !== 'all' || materialFilter !== 'all';

  const totalValue = filtered.reduce((a, r) => a + (r.TotalValue || 0), 0);
  const totalItems = filtered.reduce((a, r) => a + r.ItemCount, 0);
  const pendingDisplay = pendingCount !== null
    ? pendingCount
    : (usingLive
        ? filtered.filter(r => r.Status === 'Not Released').length
        : filtered.filter(r => r.Status === 'N').length);

  const statusData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(r => { counts[r.StatusLabel] = (counts[r.StatusLabel] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: prChartColors[i % prChartColors.length] }));
  }, [filtered]);

  const plantData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach(r => { const k = `Plant ${r.Plant}`; counts[k] = (counts[k] || 0) + 1; });
    return Object.entries(counts).map(([name, count], i) => ({ name, count, fill: prChartColors[i % prChartColors.length] }));
  }, [filtered]);

  // Filter option lists – derive from current rows when live, else from mock
  const optionPlants = useMemo(() => [...new Set(rows.map(r => r.Plant).filter(Boolean))], [rows]);
  const optionGroups = useMemo(() => [...new Set(rows.map(r => r.EKGRP).filter(Boolean))], [rows]);
  const optionDocTypes = useMemo(() => [...new Set(rows.map(r => r.BSART).filter(Boolean))], [rows]);
  const optionMaterials = usingLive
    ? [...new Set((liveRows || []).flatMap(r => r.Items.map(i => i.MATNR)).filter(Boolean))]
    : prMaterials;
  const statusOptions = useMemo(() => [...new Set(rows.map(r => ({ value: r.Status, label: r.StatusLabel })).map(s => JSON.stringify(s)))].map(s => JSON.parse(s) as { value: string; label: string }), [rows]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase Requisitions"
        description={usingLive ? 'Display and manage purchase requisitions (Live SAP)' : 'Display and manage purchase requisitions'}
      >
        <Badge variant="outline" className={cn('text-[10px] mr-2', usingLive ? 'bg-green-50 text-green-700 border-green-200' : 'bg-muted text-muted-foreground')}>
          {usingLive ? (loading ? 'Loading…' : 'Live SAP') : 'Mock Data'}
        </Badge>
        {usingLive && (
          <Button variant="warning" size="sm" onClick={handleRefresh} disabled={loading} className="text-xs mr-2">
            <RotateCcw className={cn("h-3.5 w-3.5 mr-1", loading && "animate-spin")} /> Refresh
          </Button>
        )}
        <Button variant="success" onClick={() => navigate('/purchase-requisition/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create PR</Button>
      </PageHeader>

      {/* Filters */}
      <Card className="glass-card">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by PR number, description, or requester..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs text-muted-foreground">
                <RotateCcw className="h-3 w-3 mr-1" /> Reset
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {statusOptions.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={docTypeFilter} onValueChange={setDocTypeFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Doc Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Doc Types</SelectItem>
                {optionDocTypes.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={plantFilter} onValueChange={setPlantFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Plant" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Plants</SelectItem>
                {optionPlants.map(p => <SelectItem key={p} value={p}>Plant {p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={groupFilter} onValueChange={setGroupFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Purch. Group" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Groups</SelectItem>
                {optionGroups.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={materialFilter} onValueChange={setMaterialFilter}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Material" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Materials</SelectItem>
                {optionMaterials.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="glass-card border-l-4 border-l-primary">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">PRs</p>
            <p className="text-2xl font-bold text-primary">{filtered.length}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4" style={{ borderLeftColor: 'hsl(142, 71%, 45%)' }}>
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Line Items</p>
            <p className="text-2xl font-bold" style={{ color: 'hsl(142, 71%, 45%)' }}>{totalItems}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4 border-l-warning">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Pending Approval</p>
            <p className="text-2xl font-bold text-warning">{pendingDisplay}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4 border-l-primary">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{usingLive ? 'Total Qty' : 'Total Value'}</p>
            <p className="text-lg font-bold text-primary">
              {usingLive
                ? filtered.reduce((s, r) => s + (rows.find(x => x.key === r.key)?.ItemCount ? 0 : 0), 0) || liveRows?.reduce((s, r) => s + r.TotalQty, 0).toLocaleString()
                : `$${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Status</CardTitle></CardHeader>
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
          <CardHeader className="pb-2"><CardTitle className="text-sm">By Plant</CardTitle></CardHeader>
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
      </div>

      {/* PR List Table */}
      <Card className="glass-card">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] uppercase">PR Number</TableHead>
                <TableHead className="text-[10px] uppercase">Description</TableHead>
                <TableHead className="text-[10px] uppercase">Status</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Doc Type</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Plant</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Purch. Grp</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Requester</TableHead>
                <TableHead className="text-[10px] uppercase hidden md:table-cell">Created</TableHead>
                <TableHead className="text-[10px] uppercase hidden lg:table-cell">Items</TableHead>
                {!usingLive && <TableHead className="text-[10px] uppercase text-right">Value</TableHead>}
                <TableHead className="text-[10px] uppercase w-20">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && (
                <TableRow><TableCell colSpan={11} className="text-center text-sm text-muted-foreground py-8">Loading PRs from SAP…</TableCell></TableRow>
              )}
              {!loading && filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} className="text-center text-sm text-muted-foreground py-8">No purchase requisitions match the selected filters.</TableCell>
                </TableRow>
              ) : !loading && (
                filtered.map(r => (
                  <TableRow key={r.key} className="hover:bg-muted/50 cursor-pointer" onClick={() => navigate(`/purchase-requisition/${r.PRNumber}`)}>
                    <TableCell className="font-mono text-xs font-medium text-primary">{r.PRNumber}</TableCell>
                    <TableCell className="text-xs max-w-[200px] truncate">{r.Description}</TableCell>
                    <TableCell><Badge variant="outline" className={cn("text-[10px]", r.StatusClass)}>{r.StatusLabel}</Badge></TableCell>
                    <TableCell className="hidden md:table-cell text-xs">{r.BSART}</TableCell>
                    <TableCell className="hidden md:table-cell text-xs">{r.Plant}</TableCell>
                    <TableCell className="hidden md:table-cell text-xs">{r.EKGRP}</TableCell>
                    <TableCell className="hidden md:table-cell text-xs">{r.Requester}</TableCell>
                    <TableCell className="hidden md:table-cell text-xs">{r.CreatedDate}</TableCell>
                    <TableCell className="hidden lg:table-cell text-xs text-center">{r.ItemCount}</TableCell>
                    {!usingLive && (
                      <TableCell className="text-right text-xs font-mono font-medium">{r.Currency} {(r.TotalValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                    )}
                    <TableCell>
                      <Button size="sm" variant="outline" className="text-[10px] h-7" onClick={e => { e.stopPropagation(); navigate(`/purchase-requisition/${r.PRNumber}`); }}>
                        Change
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};


interface PRRowState {
  num: string;
  MATNR: string;
  Description: string;
  MENGE: string;
  Unit: string;
  DeliveryDate: string;
  SLoc: string;
  EKGRP: string;
  PREIS: string;
  WAERS: string;
}

const blankPRRow = (idx: number): PRRowState => ({
  num: String((idx + 1) * 10).padStart(4, '0'),
  MATNR: '', Description: '', MENGE: '', Unit: 'EA', DeliveryDate: '', SLoc: '',
  EKGRP: '001', PREIS: '', WAERS: 'USD',
});

export const CreatePurchaseRequisition = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/purchase-requisition');
  const [bsart, setBsart] = useState('VNB');
  const [items, setItems] = useState<PRRowState[]>([blankPRRow(0)]);
  const [saving, setSaving] = useState(false);

  const updateItem = (idx: number, patch: Partial<PRRowState>) => {
    setItems(prev => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const handleSave = async () => {
    if (!bsart) { toast.error('Select Document Type'); return; }
    const validItems = items.filter(it => it.MATNR && it.MENGE);
    if (validItems.length === 0) { toast.error('Add at least one item with Material and Quantity'); return; }

    const { findActiveConfig } = await import('@/lib/sapConfig');
    const { buildCreatePRPayload, callCreatePR, extractCreatedPRNumber } = await import('@/lib/sapPurchaseRequisitionCreate');

    const config = findActiveConfig('Create PR', 'POST') || findActiveConfig('PR', 'POST') || findActiveConfig('purchase requisition', 'POST');
    if (!config) {
      toast.error('No active "Create PR" API found. Configure it in API Settings.');
      return;
    }

    const payload = buildCreatePRPayload(
      { BSART: bsart },
      validItems.map(it => ({
        BNFPO: String(parseInt(it.num, 10) || 0),
        MATNR: it.MATNR, MENGE: it.MENGE, WERKS: '1710',
        EKGRP: it.EKGRP, PREIS: it.PREIS, WAERS: it.WAERS,
      })),
    );

    setSaving(true);
    try {
      const result = await callCreatePR(config, payload);
      const prNum = extractCreatedPRNumber(result.body);
      if (result.business.success) {
        toast.success(prNum ? `PR ${prNum} created` : (result.business.message || 'PR created'));
        navigate('/purchase-requisition');
      } else {
        toast.error(result.business.message || `Failed (HTTP ${result.status})`);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'PR creation failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Create Purchase Requisition" description="Create a new purchase requisition">
        <Button variant="success" onClick={handleSave} disabled={saving}><Save className="h-4 w-4 mr-1" /> {saving ? 'Saving...' : 'Save'}</Button>
        <Button variant="outline" onClick={returnToPrevious}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardHeader className="pb-2"><CardTitle className="text-sm">Header Data</CardTitle></CardHeader><CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Document Type</Label>
            <Select value={bsart} onValueChange={setBsart}>
              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="NB">NB - Standard</SelectItem>
                <SelectItem value="ZNB">ZNB - MRO</SelectItem>
                <SelectItem value="VNB">VNB</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label className="text-xs">Plant</Label>
            <Select defaultValue="1710"><SelectTrigger><SelectValue placeholder="Select plant" /></SelectTrigger><SelectContent><SelectItem value="1710">1710</SelectItem></SelectContent></Select>
          </div>
        </div>
      </CardContent></Card>
      <Card className="glass-card"><CardHeader className="pb-2"><div className="flex items-center justify-between"><CardTitle className="text-sm">Item Overview</CardTitle>
        <Button variant="success" size="sm" onClick={() => setItems([...items, blankPRRow(items.length)])}><Plus className="h-3 w-3 mr-1" /> Add Item</Button>
      </div></CardHeader><CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table><TableHeader><TableRow>
            <TableHead className="text-[10px] uppercase">Item</TableHead>
            <TableHead className="text-[10px] uppercase">Material No.</TableHead>
            <TableHead className="text-[10px] uppercase">Description</TableHead>
            <TableHead className="text-[10px] uppercase">Quantity</TableHead>
            <TableHead className="text-[10px] uppercase">Unit</TableHead>
            <TableHead className="text-[10px] uppercase">Delivery Date</TableHead>
            <TableHead className="text-[10px] uppercase">Stor. Loc.</TableHead>
            <TableHead className="text-[10px] uppercase">Purch. Group</TableHead>
            <TableHead className="text-[10px] uppercase">Price</TableHead>
            <TableHead className="text-[10px] uppercase">Currency</TableHead>
            <TableHead className="w-10"></TableHead>
          </TableRow></TableHeader>
            <TableBody>{items.map((item, idx) => (
              <TableRow key={idx}>
                <TableCell className="font-mono text-xs">{item.num}</TableCell>
                <TableCell><Input className="h-8 text-xs w-28" placeholder="MAT-..." value={item.MATNR} onChange={e => updateItem(idx, { MATNR: e.target.value })} /></TableCell>
                <TableCell><Input className="h-8 text-xs" placeholder="Description" value={item.Description} onChange={e => updateItem(idx, { Description: e.target.value })} /></TableCell>
                <TableCell><Input type="number" className="h-8 text-xs w-16" placeholder="Qty" value={item.MENGE} onChange={e => updateItem(idx, { MENGE: e.target.value })} /></TableCell>
                <TableCell><Input className="h-8 text-xs w-14" value={item.Unit} onChange={e => updateItem(idx, { Unit: e.target.value })} /></TableCell>
                <TableCell><Input type="date" className="h-8 text-xs" value={item.DeliveryDate} onChange={e => updateItem(idx, { DeliveryDate: e.target.value })} /></TableCell>
                <TableCell><Input className="h-8 text-xs w-16" placeholder="SLoc" value={item.SLoc} onChange={e => updateItem(idx, { SLoc: e.target.value })} /></TableCell>
                <TableCell>
                  <Select value={item.EKGRP} onValueChange={(v) => updateItem(idx, { EKGRP: v })}>
                    <SelectTrigger className="h-8 text-xs w-24"><SelectValue placeholder="Group" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="001">001</SelectItem>
                      <SelectItem value="PG-MRO">PG-MRO</SelectItem>
                      <SelectItem value="PG-ELEC">PG-ELEC</SelectItem>
                      <SelectItem value="PG-INST">PG-INST</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell><Input type="number" className="h-8 text-xs w-20" placeholder="0.00" value={item.PREIS} onChange={e => updateItem(idx, { PREIS: e.target.value })} /></TableCell>
                <TableCell><Input className="h-8 text-xs w-14" value={item.WAERS} onChange={e => updateItem(idx, { WAERS: e.target.value })} /></TableCell>
                <TableCell><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setItems(items.filter((_, i) => i !== idx))}><Trash2 className="h-3 w-3 text-destructive" /></Button></TableCell>
              </TableRow>
            ))}</TableBody></Table>
        </div>
      </CardContent></Card>
    </div>
  );
};


const emptyDetailFromCache = (livePR: PRGrouped): PRChangeDetail => ({
  HEADER: { BANFN: livePR.BANFN, BSART: livePR.BSART || 'NB' },
  ITEM: livePR.Items.map((it, idx) => ({
    EBELP: Number(it.BNFPO) || (idx + 1) * 10,
    MATNR: it.MATNR || '',
    TXZ01: it.TXZ01 || '',
    MENGE: Number(it.MENGE) || 0,
    MEINS: it.MEINS || 'EA',
    LFDAT: it.EEIND || '',
    WERKS: it.WERKS || livePR.WERKS || '',
    EKGRP: it.EKGRP || livePR.EKGRP || '',
    PREIS: 0,
    WAERS: 'USD',
  })),
});

const LiveChangePR = ({ initialDetail, onClose, onSaved }: {
  initialDetail: PRChangeDetail;
  onClose: () => void;
  onSaved?: (banfn: string) => void;
}) => {
  const [header, setHeader] = useState({ ...initialDetail.HEADER });
  const [items, setItems] = useState<PRChangeItem[]>(initialDetail.ITEM.map(i => ({ ...i })));
  const [saving, setSaving] = useState(false);

  const updateItem = (idx: number, patch: Partial<PRChangeItem>) =>
    setItems(prev => prev.map((it, i) => i === idx ? { ...it, ...patch } : it));

  const removeItem = (idx: number) =>
    setItems(prev => prev.filter((_, i) => i !== idx));

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await savePRChanges({ HEADER: header, ITEM: items });
      if (res.ok) {
        toast.success(res.message || `PR ${header.BANFN} saved`);
        onSaved?.(header.BANFN);
      } else {
        toast.error(res.message || `Save failed (HTTP ${res.status})`);
      }
    } catch (e: any) {
      toast.error(`Save failed: ${e?.message || e}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={`Change PR: ${header.BANFN} (ME52N)`} description="Live SAP — edit header & items, then Save">
        <Badge variant="outline" className="text-xs bg-blue-100 text-blue-700">Live SAP</Badge>
        <Button variant="success" onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4 mr-1" /> {saving ? 'Saving…' : 'Save'}
        </Button>
        <Button variant="outline" onClick={onClose}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      <Card className="glass-card"><CardHeader className="pb-2"><CardTitle className="text-sm">Header Data</CardTitle></CardHeader><CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">PR Number</Label><Input value={header.BANFN} disabled className="font-mono" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Document Type</Label><Input value={header.BSART} onChange={e => setHeader({ ...header, BSART: e.target.value })} /></div>
        </div>
      </CardContent></Card>

      <Card className="glass-card"><CardHeader className="pb-2"><CardTitle className="text-sm">Item Overview ({items.length})</CardTitle></CardHeader><CardContent>
        <div className="overflow-x-auto">
          <Table><TableHeader><TableRow>
            <TableHead className="text-[10px] uppercase">Item</TableHead>
            <TableHead className="text-[10px] uppercase">Material</TableHead>
            <TableHead className="text-[10px] uppercase">Description</TableHead>
            <TableHead className="text-[10px] uppercase">Qty</TableHead>
            <TableHead className="text-[10px] uppercase">Unit</TableHead>
            <TableHead className="text-[10px] uppercase">Delivery Date</TableHead>
            <TableHead className="text-[10px] uppercase">Plant</TableHead>
            <TableHead className="text-[10px] uppercase">Pur. Grp</TableHead>
            <TableHead className="text-[10px] uppercase">Price</TableHead>
            <TableHead className="text-[10px] uppercase">Curr.</TableHead>
            <TableHead className="text-[10px] uppercase"></TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {items.map((item, idx) => (
              <TableRow key={`${item.EBELP}-${idx}`} className="hover:bg-muted/50">
                <TableCell><Input className="h-8 text-xs w-16 font-mono" value={String(item.EBELP)} onChange={e => updateItem(idx, { EBELP: Number(e.target.value) || item.EBELP })} /></TableCell>
                <TableCell><Input className="h-8 text-xs w-24 font-mono" value={item.MATNR} onChange={e => updateItem(idx, { MATNR: e.target.value })} /></TableCell>
                <TableCell><Input className="h-8 text-xs min-w-[180px]" value={item.TXZ01} onChange={e => updateItem(idx, { TXZ01: e.target.value })} /></TableCell>
                <TableCell><Input type="number" className="h-8 text-xs w-20 text-center" value={String(item.MENGE)} onChange={e => updateItem(idx, { MENGE: Number(e.target.value) })} /></TableCell>
                <TableCell><Input className="h-8 text-xs w-14" value={item.MEINS} onChange={e => updateItem(idx, { MEINS: e.target.value })} /></TableCell>
                <TableCell><Input type="date" className="h-8 text-xs" value={item.LFDAT} onChange={e => updateItem(idx, { LFDAT: e.target.value })} /></TableCell>
                <TableCell><Input className="h-8 text-xs w-16" value={item.WERKS} onChange={e => updateItem(idx, { WERKS: e.target.value })} /></TableCell>
                <TableCell><Input className="h-8 text-xs w-16" value={item.EKGRP} onChange={e => updateItem(idx, { EKGRP: e.target.value })} /></TableCell>
                <TableCell><Input type="number" className="h-8 text-xs w-24 text-right" value={String(item.PREIS)} onChange={e => updateItem(idx, { PREIS: Number(e.target.value) })} /></TableCell>
                <TableCell><Input className="h-8 text-xs w-14" value={item.WAERS} onChange={e => updateItem(idx, { WAERS: e.target.value })} /></TableCell>
                <TableCell><Button size="icon" variant="ghost" onClick={() => removeItem(idx)} className="h-7 w-7 text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button></TableCell>
              </TableRow>
            ))}
            {items.length === 0 && (
              <TableRow><TableCell colSpan={11} className="text-center text-xs text-muted-foreground py-6">No items.</TableCell></TableRow>
            )}
          </TableBody></Table>
        </div>
      </CardContent></Card>
    </div>
  );
};

export const ChangePurchaseRequisition = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/purchase-requisition');
  const { prNumber } = useParams();
  const pr = mockPurchaseRequisitions.find(p => p.PRNumber === prNumber);
  const [status, setStatus] = useState(pr?.Status || 'N');

  // Live PR loading state
  const [liveDetail, setLiveDetail] = useState<PRChangeDetail | null>(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string>('');

  const reloadLive = async () => {
    if (!prNumber) return;
    setLiveLoading(true);
    setLiveError('');
    const res = await fetchPRDetail(prNumber);
    if (res.ok && res.detail) {
      setLiveDetail(res.detail);
    } else if (res.configMissing) {
      // Fallback to cache from PR List
      const cached = getCachedLivePR(prNumber);
      if (cached) setLiveDetail(emptyDetailFromCache(cached));
      else setLiveError(res.error || 'API not configured');
    } else {
      setLiveError(res.error || 'Failed to load PR');
      const cached = getCachedLivePR(prNumber);
      if (cached) setLiveDetail(emptyDetailFromCache(cached));
    }
    setLiveLoading(false);
  };

  useEffect(() => {
    if (!pr && prNumber) {
      reloadLive();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pr, prNumber]);

  if (!pr && liveLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title={`Loading PR ${prNumber}…`} description="Fetching from SAP">
          <Button variant="outline" onClick={returnToPrevious}>Back</Button>
        </PageHeader>
      </div>
    );
  }

  if (!pr && liveDetail) {
    return (
      <LiveChangePR
        initialDetail={liveDetail}
        onClose={returnToPrevious}
        onSaved={() => reloadLive()}
      />
    );
  }

  if (!pr) return (
    <div className="space-y-6">
      <PageHeader title="PR Not Found" description={liveError || `Purchase requisition ${prNumber} not found`}>
        <Button variant="outline" onClick={returnToPrevious}>Back to List</Button>
      </PageHeader>
    </div>
  );


  const handleApprove = () => {
    setStatus('A');
    pr.Status = 'A' as PRStatus;
    toast.success(`PR ${pr.PRNumber} approved successfully`);
  };

  const handleReject = () => {
    setStatus('R');
    pr.Status = 'R' as PRStatus;
    toast.error(`PR ${pr.PRNumber} rejected`);
  };

  const canApprove = status === 'N';
  const canReject = status === 'N' || status === 'A';

  return (
    <div className="space-y-6">
      <PageHeader title={`Change PR: ${pr.PRNumber} (ME52N)`} description={pr.Description}>
        <Badge variant="outline" className={cn("text-xs", prStatusColors[status])}>{PR_STATUS_LABELS[status as PRStatus]}</Badge>
        {canApprove && <Button onClick={handleApprove} className="bg-green-600 hover:bg-green-700 text-white border-0 text-xs h-9">✓ Approve</Button>}
        {canReject && <Button onClick={handleReject} variant="destructive" className="text-xs h-9">✗ Reject</Button>}
        <Button variant="success" onClick={() => { toast.success(`PR ${pr.PRNumber} saved (mock)`); navigate('/purchase-requisition'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={returnToPrevious}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      {/* Header Data */}
      <Card className="glass-card"><CardHeader className="pb-2"><CardTitle className="text-sm">Header Data</CardTitle></CardHeader><CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">PR Number</Label><Input defaultValue={pr.PRNumber} disabled className="font-mono" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Document Type</Label><Input defaultValue={pr.DocumentType} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Status</Label><Input defaultValue={PR_STATUS_LABELS[pr.Status]} disabled /></div>
          <div className="space-y-1.5"><Label className="text-xs">Priority</Label>
            <Select defaultValue={pr.Priority}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>
              <SelectItem value="1">1 - Emergency</SelectItem><SelectItem value="2">2 - Urgent</SelectItem><SelectItem value="3">3 - Normal</SelectItem><SelectItem value="4">4 - Low</SelectItem>
            </SelectContent></Select>
          </div>
          <div className="space-y-1.5"><Label className="text-xs">Plant</Label><Input defaultValue={pr.Plant} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Purchasing Group</Label><Input defaultValue={pr.PurchasingGroup} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Created By</Label><Input defaultValue={pr.CreatedBy} disabled /></div>
          <div className="space-y-1.5"><Label className="text-xs">Created Date</Label><Input defaultValue={pr.CreatedDate} disabled /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-4"><Label className="text-xs">Description</Label><Input defaultValue={pr.Description} /></div>
        </div>
      </CardContent></Card>

      {/* Totals */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="glass-card border-l-4 border-l-primary">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Line Items</p>
            <p className="text-2xl font-bold text-primary">{pr.Items.length}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4" style={{ borderLeftColor: 'hsl(142, 71%, 45%)' }}>
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total Quantity</p>
            <p className="text-2xl font-bold" style={{ color: 'hsl(142, 71%, 45%)' }}>{pr.Items.reduce((a, i) => a + i.Quantity, 0)}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-l-4 border-l-primary">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total Value</p>
            <p className="text-lg font-bold text-primary">{pr.Currency} {pr.TotalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          </CardContent>
        </Card>
      </div>

      {/* Item Overview */}
      <Card className="glass-card"><CardHeader className="pb-2"><CardTitle className="text-sm">Item Overview</CardTitle></CardHeader><CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table><TableHeader><TableRow>
            <TableHead className="text-[10px] uppercase">Item</TableHead>
            <TableHead className="text-[10px] uppercase">Material</TableHead>
            <TableHead className="text-[10px] uppercase">Description</TableHead>
            <TableHead className="text-[10px] uppercase">Qty</TableHead>
            <TableHead className="text-[10px] uppercase">Unit</TableHead>
            <TableHead className="text-[10px] uppercase hidden md:table-cell">PR Group</TableHead>
            <TableHead className="text-[10px] uppercase hidden md:table-cell">Stor. Loc.</TableHead>
            <TableHead className="text-[10px] uppercase hidden md:table-cell">Delivery Date</TableHead>
            <TableHead className="text-[10px] uppercase text-right">Unit Price</TableHead>
            <TableHead className="text-[10px] uppercase text-right">Total Price</TableHead>
            <TableHead className="text-[10px] uppercase hidden lg:table-cell">Released</TableHead>
          </TableRow></TableHeader>
            <TableBody>
              {pr.Items.map(item => (
                <TableRow key={item.ItemNumber} className="hover:bg-muted/50">
                  <TableCell className="font-mono text-xs">{item.ItemNumber}</TableCell>
                  <TableCell className="font-mono text-xs text-primary font-medium">{item.MaterialNumber}</TableCell>
                  <TableCell><Input defaultValue={item.Description} className="h-8 text-xs border-0 bg-transparent p-0 focus-visible:ring-1" /></TableCell>
                  <TableCell><Input type="number" defaultValue={item.Quantity} className="h-8 text-xs w-16 border-0 bg-transparent p-0 text-center focus-visible:ring-1" /></TableCell>
                  <TableCell className="text-xs">{item.Unit}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs">{item.PRGroup}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs">{item.StorageLocation}</TableCell>
                  <TableCell className="hidden md:table-cell"><Input type="date" defaultValue={item.DeliveryDate} className="h-8 text-xs border-0 bg-transparent p-0 focus-visible:ring-1" /></TableCell>
                  <TableCell className="text-right text-xs font-mono">{item.Currency} {item.ValuationPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                  <TableCell className="text-right text-xs font-mono font-medium">{item.Currency} {item.TotalPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                  <TableCell className="hidden lg:table-cell text-center">{item.ReleaseIndicator ? <Badge variant="outline" className="text-[10px] bg-green-100 text-green-700">✓</Badge> : <span className="text-muted-foreground text-xs">—</span>}</TableCell>
                </TableRow>
              ))}
              {/* Totals row */}
              <TableRow className="bg-muted/30 font-semibold border-t-2">
                <TableCell colSpan={3} className="text-xs text-right">Totals:</TableCell>
                <TableCell className="text-xs text-center font-bold">{pr.Items.reduce((a, i) => a + i.Quantity, 0)}</TableCell>
                <TableCell colSpan={4}></TableCell>
                <TableCell className="text-right text-xs font-mono"></TableCell>
                <TableCell className="text-right text-xs font-mono font-bold">{pr.Currency} {pr.TotalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                <TableCell></TableCell>
              </TableRow>
            </TableBody></Table>
        </div>
      </CardContent></Card>
    </div>
  );
};

// ============ STOCK LOOKUP (MB52) ============
const chartColors = ['hsl(210, 70%, 55%)', 'hsl(250, 70%, 55%)', 'hsl(170, 70%, 45%)', 'hsl(30, 80%, 55%)', 'hsl(340, 70%, 55%)', 'hsl(90, 60%, 45%)', 'hsl(0, 70%, 55%)', 'hsl(280, 60%, 55%)'];

export const StockLookup = () => {
  const [stockItems, setStockItems] = useState<typeof mockStock>([]);
  const [isLoadingStock, setIsLoadingStock] = useState(false);
  const [search, setSearch] = useState('');
  const [requestPlant, setRequestPlant] = useState(() => loadLatestStockLookupPayload().werks);
  const [requestLocation, setRequestLocation] = useState(() => loadLatestStockLookupPayload().lgort);
  const [requestMaterialType, setRequestMaterialType] = useState(() => loadLatestStockLookupPayload().matart);
  const [matTypeFilter, setMatTypeFilter] = useState<string>('all');
  const [matGroupFilter, setMatGroupFilter] = useState<string>('all');
  const [stockTypeFilter, setStockTypeFilter] = useState<string>('all');
  const [currentSapRequest, setCurrentSapRequest] = useState(() => loadLatestStockLookupPayload());
  const [hasRequestedStock, setHasRequestedStock] = useState(false);

  const loadStockFromSap = async () => {
    const requestPayload = {
      werks: requestPlant.trim(),
      lgort: requestLocation.trim(),
      matnr: search.trim(),
      matart: requestMaterialType.trim(),
    };
    setCurrentSapRequest(requestPayload);
    setMatTypeFilter('all');
    setMatGroupFilter('all');
    setStockTypeFilter('all');

    if (!requestPayload.werks && !requestPayload.lgort && !requestPayload.matnr && !requestPayload.matart) {
      setStockItems([]);
      setHasRequestedStock(false);
      toast.warning('Enter Plant, Storage Location, Material, or Material Type before displaying stock');
      return;
    }

    setIsLoadingStock(true);
    try {
      const rows = await fetchStockLookupFromSap(requestPayload);
      const exactRows = rows.filter(row => {
        const rowMaterialType = row.MaterialType?.trim().toUpperCase();
        const matchesPlant = !requestPayload.werks || row.Plant.toUpperCase() === requestPayload.werks.toUpperCase();
        const matchesLocation = !requestPayload.lgort || row.StorageLocation.toUpperCase() === requestPayload.lgort.toUpperCase();
        const matchesMaterial = !requestPayload.matnr || row.MaterialNumber.toUpperCase() === requestPayload.matnr.toUpperCase();
        const matchesType = !requestPayload.matart || !rowMaterialType || rowMaterialType === requestPayload.matart.toUpperCase();
        return matchesPlant && matchesLocation && matchesMaterial && matchesType;
      });
      saveLatestStockLookupPayload(requestPayload);
      setHasRequestedStock(true);
      setStockItems(exactRows);
      toast.success(`Loaded ${exactRows.length} stock record(s) from SAP`);
    } catch (error) {
      console.error('Stock Lookup SAP fetch failed:', error);
      setHasRequestedStock(true);
      setStockItems([]);
      toast.error(error instanceof Error ? error.message : 'Failed to fetch stock data from SAP');
    } finally {
      setIsLoadingStock(false);
    }
  };

  const materialTypes = useMemo(() => [...new Set(stockItems.map(s => s.MaterialType).filter(Boolean))], [stockItems]);
  const materialGroups = useMemo(() => [...new Set(stockItems.map(s => s.MaterialGroup).filter(Boolean))], [stockItems]);

  const filtered = stockItems.filter(s => {
    const matchSearch = s.Description.toLowerCase().includes(search.toLowerCase()) || s.MaterialNumber.toLowerCase().includes(search.toLowerCase());
    const matchMatType = matTypeFilter === 'all' || s.MaterialType === matTypeFilter;
    const matchMatGroup = matGroupFilter === 'all' || s.MaterialGroup === matGroupFilter;
    const matchStockType = stockTypeFilter === 'all' ||
      (stockTypeFilter === 'unrestricted' && s.UnrestrictedStock > 0) ||
      (stockTypeFilter === 'qi' && s.QualityInspection > 0) ||
      (stockTypeFilter === 'blocked' && s.BlockedStock > 0) ||
      (stockTypeFilter === 'intransit' && s.InTransitStock > 0) ||
      (stockTypeFilter === 'zero' && s.TotalStock === 0);
    return matchSearch && matchMatType && matchMatGroup && matchStockType;
  });

  const resetFilters = () => { setSearch(''); setRequestPlant(''); setRequestLocation(''); setRequestMaterialType(''); setMatTypeFilter('all'); setMatGroupFilter('all'); setStockTypeFilter('all'); setStockItems([]); setHasRequestedStock(false); setCurrentSapRequest({ werks: '', lgort: '', matnr: '', matart: '' }); };
  const hasActiveFilters = search || requestPlant || requestLocation || requestMaterialType || matTypeFilter !== 'all' || matGroupFilter !== 'all' || stockTypeFilter !== 'all';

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

  const stockTypeData = useMemo(() => [
    { name: 'Unrestricted', count: totals.unrestricted, fill: 'hsl(142, 71%, 45%)' },
    { name: 'QI', count: totals.qi, fill: 'hsl(40, 80%, 50%)' },
    { name: 'Blocked', count: totals.blocked, fill: 'hsl(0, 70%, 55%)' },
    { name: 'In Transit', count: totals.inTransit, fill: 'hsl(210, 70%, 55%)' },
  ].filter(d => d.count > 0), [totals]);

  return (
    <div className="space-y-6">
      <PageHeader title="Warehouse Stocks" description="Display warehouse stocks for material — SAP Transaction MB52">
        <Button variant="warning" onClick={loadStockFromSap} disabled={isLoadingStock}>
          <RotateCcw className={cn("h-4 w-4 mr-1", isLoadingStock && "animate-spin")} />
          {isLoadingStock ? 'Loading SAP...' : 'Display Stock'}
        </Button>
      </PageHeader>

      {/* Selection Screen */}
      <Card className="glass-card">
        <CardHeader className="pb-2"><CardTitle className="text-sm">Selection Criteria</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Material number..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs text-muted-foreground">
                <RotateCcw className="h-3 w-3 mr-1" /> Reset
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input placeholder="Plant e.g. 1710" value={requestPlant} onChange={e => setRequestPlant(e.target.value)} />
            <Input placeholder="Storage Location e.g. 171B" value={requestLocation} onChange={e => setRequestLocation(e.target.value)} />
            <Input placeholder="SAP Material Type e.g. ROH" value={requestMaterialType} onChange={e => setRequestMaterialType(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
          <div className="rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Current SAP Request:</span>{' '}
            werks={currentSapRequest.werks || 'blank'}, lgort={currentSapRequest.lgort || 'blank'}, matnr={currentSapRequest.matnr || 'blank'}, matart={currentSapRequest.matart || 'blank'}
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
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      {hasRequestedStock ? 'No materials found for this selection.' : 'Enter Plant, Storage Location, Material, or Material Type and click Display Stock.'}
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

// ============ PR APPROVALS ============
type ApprovalRow = {
  BANFN: string;
  AFNAM: string;
  WERKS: string;
  ItemCount: number;
  Created: string;
  Total: number;
  Currency: string;
};

export const PRApprovals = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<ApprovalRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [usingLive, setUsingLive] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [pending, setPending] = useState<{ type: 'release' | 'reject'; row: ApprovalRow } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const mapLive = (g: PRGrouped): ApprovalRow => ({
    BANFN: g.BANFN,
    AFNAM: g.AFNAM || '—',
    WERKS: g.WERKS || '',
    ItemCount: g.ItemCount,
    Created: g.BADAT || '',
    Total: g.TotalQty || 0,
    Currency: '',
  });

  const mapMock = (): ApprovalRow[] =>
    mockPurchaseRequisitions
      .filter(p => p.Status === 'N')
      .map(p => ({
        BANFN: p.PRNumber,
        AFNAM: p.CreatedBy,
        WERKS: p.Plant,
        ItemCount: p.Items.length,
        Created: p.CreatedDate,
        Total: p.TotalValue,
        Currency: p.Currency || 'USD',
      }));

  useEffect(() => {
    const config = findActiveConfig('Pending PR', 'POST') || findActiveConfig('PR List', 'POST') || findActiveConfig('PR', 'POST');
    if (!config) {
      setUsingLive(false);
      setRows(mapMock());
      return;
    }
    setUsingLive(true);
    setLoading(true);
    (async () => {
      try {
        const payload = buildPRListPayload({ WERKS: '1710' }, 'pending');
        const res = await callPRList(config, payload);
        if (res.status >= 200 && res.status < 300) {
          cacheLivePRs(res.rows);
          setRows(res.rows.map(mapLive));
        } else {
          toast.error(`Pending PR fetch failed (${res.status})`);
          setRows([]);
        }
      } catch (e) {
        toast.error(`Pending PR error: ${e instanceof Error ? e.message : 'Unknown'}`);
        setRows([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshKey]);

  const handleRefresh = () => setRefreshKey(k => k + 1);

  const confirmAction = async () => {
    if (!pending) return;
    const { type, row } = pending;
    setBusy(row.BANFN);
    setPending(null);
    // TODO: wire to SAP "PR Release" / "PR Reject" API configs once available.
    await new Promise(r => setTimeout(r, 400));
    setRows(prev => prev.filter(r => r.BANFN !== row.BANFN));
    setBusy(null);
    if (type === 'release') toast.success(`PR ${row.BANFN} released`);
    else toast.success(`PR ${row.BANFN} rejected`);
  };

  const fmtDate = (s: string) => {
    if (!s) return '—';
    const d = new Date(s);
    if (isNaN(d.getTime())) return s;
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const fmtTotal = (r: ApprovalRow) => {
    if (usingLive) return r.Total.toLocaleString(undefined, { maximumFractionDigits: 2 });
    const cur = r.Currency || 'USD';
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(r.Total);
    } catch {
      return `${cur} ${r.Total.toLocaleString()}`;
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-xs text-muted-foreground">
        Procurement <span className="mx-1">/</span> <span className="text-foreground">Purchase Requisitions</span>
      </div>
      <PageHeader
        title="Pending Approvals"
        description={`${rows.length} requisition${rows.length === 1 ? '' : 's'} awaiting decision`}
      >
        <Badge variant="outline" className={cn('text-[10px] mr-2', usingLive ? 'bg-green-50 text-green-700 border-green-200' : 'bg-muted text-muted-foreground')}>
          {usingLive ? (loading ? 'Loading…' : 'Live SAP') : 'Mock Data'}
        </Badge>
        <Button variant="warning" size="sm" onClick={handleRefresh} disabled={loading}>
          <RotateCcw className={cn('h-4 w-4 mr-1', loading && 'animate-spin')} /> Refresh
        </Button>
      </PageHeader>

      <Card className="glass-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Queue</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[11px] uppercase">PR</TableHead>
                  <TableHead className="text-[11px] uppercase">Requested By</TableHead>
                  <TableHead className="text-[11px] uppercase">Plant</TableHead>
                  <TableHead className="text-[11px] uppercase">Items</TableHead>
                  <TableHead className="text-[11px] uppercase">Created</TableHead>
                  <TableHead className="text-[11px] uppercase text-right">{usingLive ? 'Total Qty' : 'Total'}</TableHead>
                  <TableHead className="text-[11px] uppercase text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && rows.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-10 text-sm text-muted-foreground">Loading pending requisitions…</TableCell></TableRow>
                ) : rows.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-10 text-sm text-muted-foreground">No requisitions awaiting decision.</TableCell></TableRow>
                ) : rows.map(r => (
                  <TableRow key={r.BANFN} className="hover:bg-muted/50">
                    <TableCell className="font-mono text-xs font-medium text-primary">{r.BANFN}</TableCell>
                    <TableCell className="text-sm">{r.AFNAM}</TableCell>
                    <TableCell className="text-sm">{r.WERKS || '—'}</TableCell>
                    <TableCell className="text-sm">{r.ItemCount}</TableCell>
                    <TableCell className="text-sm">{fmtDate(r.Created)}</TableCell>
                    <TableCell className="text-sm text-right tabular-nums">{fmtTotal(r)}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost" size="icon"
                          className="h-8 w-8"
                          onClick={() => navigate(`/purchase-requisition/${r.BANFN}`)}
                          aria-label="View"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="danger" size="sm"
                          disabled={busy === r.BANFN}
                          onClick={() => setPending({ type: 'reject', row: r })}
                        >
                          <XCircle className="h-4 w-4 mr-1" /> Reject
                        </Button>
                        <Button
                          size="sm"
                          className="gradient-primary border-0 text-white"
                          disabled={busy === r.BANFN}
                          onClick={() => setPending({ type: 'release', row: r })}
                        >
                          <CheckCircle2 className="h-4 w-4 mr-1" /> Release
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending?.type === 'release' ? 'Release PR' : 'Reject PR'} {pending?.row.BANFN}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.type === 'release'
                ? 'This will approve and release the purchase requisition for further processing.'
                : 'This will reject the purchase requisition and remove it from the approval queue.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmAction}>
              {pending?.type === 'release' ? 'Release' : 'Reject'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

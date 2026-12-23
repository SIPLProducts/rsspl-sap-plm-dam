import { useAppBack } from '@/hooks/useAppBack';
import { RingSpinner } from '@/components/shared/RingSpinner';
// Planning & Configuration pages - combined for brevity
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/shared/StatusBadges';
import { Badge } from '@/components/ui/badge';
import { mockCharacteristics, mockBOMs, mockMaintenancePlans, mockTaskLists, mockCatalog } from '@/data/mockData';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Save, X, Search, Trash2, AlertTriangle, ChevronDown, ChevronRight, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useEffect, useMemo, useState } from 'react';
import { callSapViaProxy, loadSapConfigs, type SapApiConfig } from '@/lib/sapConfig';
import { callCreateTaskList, extractCreatedTaskListNumber, loadCreateTaskListTemplate, normalizeCreateTaskListPayload } from '@/lib/sapTaskListCreate';
import type { TaskList } from '@/types/sap';
import {
  fetchClassMasterFromSap,
  formatClassMasterValue,
  getClassCharacteristicColumns,
  getClassMasterColumns,
  getClassMasterFieldLabels,
  type SapClassMaster,
} from '@/lib/sapClassMaster';
import type { SapFieldMapping } from '@/lib/sapConfig';
import {
  createClassMasterInSap,
  formatCreateClassMasterResponseValue,
  getCreateClassMasterResponseColumns,
  getCreateClassMasterResponseLabels,
  type ClassMasterCreateResponseRow,
  type CreateClassMasterInput,
} from '@/lib/sapClassMasterCreate';
import {
  changeClassMasterInSap,
  formatChangeClassMasterResponseValue,
  getChangeClassMasterResponseColumns,
  getChangeClassMasterResponseLabels,
  type ChangeClassMasterInput,
} from '@/lib/sapClassMasterChange';

// ============ CHARACTERISTICS ============
export const Characteristics = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Characteristics" description="Manage measurement characteristics">
        <Button variant="success" onClick={() => navigate('/characteristics/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow><TableHead>ID</TableHead><TableHead>Description</TableHead><TableHead>Group</TableHead><TableHead>Data Type</TableHead><TableHead className="hidden md:table-cell">Status</TableHead></TableRow></TableHeader>
          <TableBody>{mockCharacteristics.map(c => (
            <TableRow key={c.CharacteristicId} className="hover:bg-muted/50">
              <TableCell className="font-mono text-xs font-medium text-primary">{c.CharacteristicId}</TableCell>
              <TableCell className="text-sm">{c.Description}</TableCell><TableCell className="text-xs">{c.Group}</TableCell>
              <TableCell className="text-xs">{c.DataType}</TableCell>
              <TableCell className="hidden md:table-cell"><Badge variant="outline" className="bg-green-100 text-green-700 text-[11px]">{c.Status}</Badge></TableCell>
            </TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

export const CreateCharacteristic = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/characteristics');
  return (
    <div className="space-y-6">
      <PageHeader title="Create Characteristic">
        <Button variant="success" onClick={() => { toast.success('Created (mock)'); navigate('/characteristics'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={returnToPrevious}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Group</Label><Input placeholder="Group" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Valid From</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Valid To</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Status</Label><Select><SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger><SelectContent><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Data Type</Label><Select><SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger><SelectContent><SelectItem value="NUM">Numeric</SelectItem><SelectItem value="CHAR">Character</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Length</Label><Input type="number" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Decimal Places</Label><Input type="number" /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label className="text-xs">Description</Label><Textarea rows={2} /></div>
        </div>
      </CardContent></Card>
    </div>
  );
};

// ============ BOM ============
export const BOMPage = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Bill of Materials" description="Equipment BOM management">
        <Button variant="success" onClick={() => navigate('/bom/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create BOM</Button>
      </PageHeader>
      <Card className="glass-card"><CardHeader><CardTitle className="text-base">Equipment BOM Lookup</CardTitle></CardHeader><CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div className="space-y-1.5"><Label className="text-xs">Date</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Equipment</Label><Input placeholder="Equipment" /></div>
          <div className="space-y-1.5"><Label className="text-xs">BOM Usage</Label><Input placeholder="Usage" /></div>
          <div className="flex items-end"><Button variant="info" className="w-full"><Search className="h-4 w-4 mr-1" /> Fetch</Button></div>
        </div>
      </CardContent></Card>
      {mockBOMs.map(bom => (
        <Card key={bom.BOMId} className="glass-card">
          <CardHeader><CardTitle className="text-base">{bom.Description} <span className="text-xs text-muted-foreground ml-2">({bom.Equipment})</span></CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table><TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Material</TableHead><TableHead>Description</TableHead><TableHead>Qty</TableHead><TableHead>UOM</TableHead></TableRow></TableHeader>
              <TableBody>{bom.Items.map(i => (
                <TableRow key={i.ItemNumber}><TableCell className="font-mono text-xs">{i.ItemNumber}</TableCell><TableCell className="text-xs">{i.Material}</TableCell><TableCell className="text-sm">{i.Description}</TableCell><TableCell>{i.Quantity}</TableCell><TableCell className="text-xs">{i.UOM}</TableCell></TableRow>
              ))}</TableBody></Table>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export const CreateBOM = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/bom');
  const [items, setItems] = useState([{ ItemNumber: '0010', ItemCategory: '', Material: '', Description: '', UOM: 'EA', Quantity: 1 }]);
  return (
    <div className="space-y-6">
      <PageHeader title="Create BOM">
        <Button variant="success" onClick={() => { toast.success('BOM created (mock)'); navigate('/bom'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={returnToPrevious}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Equipment</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Plant</Label><Select defaultValue="1710"><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="1710">1710</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Usage</Label><Input /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Description</Label><Textarea rows={2} /></div>
        </div>
      </CardContent></Card>
      <Card className="glass-card"><CardHeader className="pb-2"><div className="flex items-center justify-between"><CardTitle className="text-base">Items</CardTitle>
        <Button variant="success" size="sm" onClick={() => setItems([...items, { ItemNumber: String((items.length+1)*10).padStart(4,'0'), ItemCategory:'', Material:'', Description:'', UOM:'EA', Quantity:1 }])}><Plus className="h-3 w-3 mr-1" /> Add</Button>
      </div></CardHeader><CardContent className="p-0">
        <Table><TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Category</TableHead><TableHead>Material</TableHead><TableHead>UOM</TableHead><TableHead>Qty</TableHead><TableHead className="w-12"></TableHead></TableRow></TableHeader>
          <TableBody>{items.map((_, idx) => (
            <TableRow key={idx}><TableCell className="font-mono text-xs">{items[idx].ItemNumber}</TableCell><TableCell><Input className="h-8 text-sm" /></TableCell><TableCell><Input className="h-8 text-sm" /></TableCell><TableCell><Input className="h-8 text-sm w-16" defaultValue="EA" /></TableCell><TableCell><Input type="number" className="h-8 text-sm w-16" defaultValue={1} /></TableCell>
              <TableCell><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setItems(items.filter((_,i)=>i!==idx))}><Trash2 className="h-3 w-3 text-destructive" /></Button></TableCell></TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

// ============ CLASS MANAGEMENT ============
export const ClassManagement = () => {
  const navigate = useNavigate();
  const [classNumber, setClassNumber] = useState('');
  const [classType, setClassType] = useState('');
  const [rows, setRows] = useState<SapClassMaster[]>([]);
  const [fieldMappings, setFieldMappings] = useState<SapFieldMapping[]>([]);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tableColumns = useMemo(() => getClassMasterColumns(rows), [rows]);
  const characteristicColumns = useMemo(() => getClassCharacteristicColumns(rows), [rows]);
  const tableLabels = useMemo(() => getClassMasterFieldLabels(tableColumns, fieldMappings), [tableColumns, fieldMappings]);
  const characteristicLabels = useMemo(
    () => getClassMasterFieldLabels(characteristicColumns, fieldMappings, true),
    [characteristicColumns, fieldMappings],
  );
  const columnCount = Math.max(tableColumns.length + 1, 1);

  const searchClasses = async () => {
    if (!classNumber.trim() || !classType.trim()) {
      toast.error('Enter both Class Number and Class Type.');
      return;
    }
    setLoading(true);
    setSearched(true);
    setError(null);
    try {
      const result = await fetchClassMasterFromSap(classNumber, classType);
      setRows(result.rows);
      setFieldMappings(result.fields);
      setExpandedRows(new Set());
    } catch (caught) {
      setRows([]);
      setFieldMappings([]);
      setError(caught instanceof Error ? caught.message : 'Failed to load class master data from SAP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Class Management" description="Manage classification system">
        {searched && (
          <Button variant="info" onClick={searchClasses} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} /> Refresh SAP
          </Button>
        )}
        <Button variant="success" onClick={() => navigate('/classes/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create Class</Button>
      </PageHeader>

      <Card className="glass-card">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
            <div className="space-y-1.5">
              <Label className="text-xs" htmlFor="class-number">Class Number</Label>
              <Input id="class-number" value={classNumber} onChange={event => setClassNumber(event.target.value)} placeholder="Enter class number" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs" htmlFor="class-type">Class Type</Label>
              <Input id="class-type" value={classType} onChange={event => setClassType(event.target.value)} placeholder="Enter class type" />
            </div>
            <Button onClick={searchClasses} disabled={loading}>
              {loading ? <RingSpinner className="h-4 w-4 mr-1 " /> : <Search className="h-4 w-4 mr-1" />}
              Search
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && !loading && (
        <Card className="glass-card border-l-4 border-l-destructive">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
            <p className="text-sm text-muted-foreground flex-1 break-all">{error}</p>
            <Button variant="outline" size="sm" onClick={searchClasses}>Retry</Button>
          </CardContent>
        </Card>
      )}

      <Card className="glass-card">
        <CardContent className="p-0">
          <Table className="min-w-max">
            <TableHeader>
              <TableRow>
                <TableHead className="w-12" />
                {tableColumns.map(column => (
                  <TableHead key={column} className="whitespace-nowrap text-[10px] uppercase">{tableLabels[column]}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={columnCount} className="py-8 text-center text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-2"><RingSpinner className="h-4 w-4 " /> Loading class data from SAP...</span>
                </TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={columnCount} className="py-8 text-center text-sm text-muted-foreground">
                  {error ? 'Could not load class data from SAP.' : searched ? 'SAP returned no class data.' : 'Enter a Class Number and Class Type to search SAP.'}
                </TableCell></TableRow>
              ) : rows.flatMap((row, index) => {
                const rowKey = `${row.ClassNumber}-${row.ClassType}-${index}`;
                const expanded = expandedRows.has(rowKey);
                return [
                  <TableRow key={rowKey} className="hover:bg-muted/50">
                    <TableCell className="px-2">
                      {row.characteristics.length > 0 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={`${expanded ? 'Hide' : 'Show'} characteristics for ${row.ClassNumber}`}
                          onClick={() => setExpandedRows(previous => {
                            const next = new Set(previous);
                            if (next.has(rowKey)) next.delete(rowKey); else next.add(rowKey);
                            return next;
                          })}
                        >
                          {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </Button>
                      )}
                    </TableCell>
                    {tableColumns.map(column => (
                      <TableCell key={column} className="max-w-72 whitespace-nowrap text-xs">
                        {column.toUpperCase() === 'KLASSE_D' ? (
                          <Button
                            variant="link"
                            className="h-auto p-0 font-mono text-xs"
                            onClick={() => navigate(`/classes/change?classNumber=${encodeURIComponent(row.ClassNumber)}&classType=${encodeURIComponent(row.ClassType)}`)}
                          >
                            {formatClassMasterValue(row.SapFields[column])}
                          </Button>
                        ) : formatClassMasterValue(row.SapFields[column])}
                      </TableCell>
                    ))}
                  </TableRow>,
                  expanded && (
                    <TableRow key={`${rowKey}-characteristics`}>
                      <TableCell colSpan={columnCount} className="bg-muted/30 p-4">
                        <div className="mb-2 text-xs font-semibold text-foreground">Characteristics</div>
                        <Table className="min-w-max border">
                          <TableHeader><TableRow>{characteristicColumns.map(column => (
                            <TableHead key={column} className="whitespace-nowrap text-[10px] uppercase">{characteristicLabels[column]}</TableHead>
                          ))}</TableRow></TableHeader>
                          <TableBody>{row.characteristics.map((characteristic, characteristicIndex) => (
                            <TableRow key={`${rowKey}-characteristic-${characteristicIndex}`}>
                              {characteristicColumns.map(column => (
                                <TableCell key={column} className="whitespace-nowrap text-xs">{formatClassMasterValue(characteristic[column])}</TableCell>
                              ))}
                            </TableRow>
                          ))}</TableBody>
                        </Table>
                      </TableCell>
                    </TableRow>
                  ),
                ];
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export const CreateClass = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/classes');
  const [form, setForm] = useState<CreateClassMasterInput>({
    KLASSE_D: '', KLASSENART: '', KLSTATUS: '', KLASSENGR: '',
    VALID_FROM: '', VALID_TO: '', DESC: '', char: [{ NAME_CHAR: '' }],
  });
  const [responseRows, setResponseRows] = useState<ClassMasterCreateResponseRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const responseColumns = useMemo(() => getCreateClassMasterResponseColumns(responseRows), [responseRows]);
  const responseLabels = useMemo(() => getCreateClassMasterResponseLabels(responseColumns), [responseColumns]);

  const updateField = (key: keyof Omit<CreateClassMasterInput, 'char'>, value: string) => {
    setForm(previous => ({ ...previous, [key]: value }));
  };

  const updateCharacteristic = (index: number, value: string) => {
    setForm(previous => ({
      ...previous,
      char: (previous.char ?? []).map((item, itemIndex) => itemIndex === index ? { NAME_CHAR: value } : item),
    }));
  };

  const submitClass = async () => {
    if (!form.KLASSE_D?.trim() || !form.KLASSENART?.trim()) {
      toast.error('Enter both Class number and Class type.');
      return;
    }
    setSaving(true);
    setError(null);
    setResponseRows([]);
    try {
      const result = await createClassMasterInSap(form);
      setResponseRows(result.rows);
      if (result.business.success) {
        toast.success(result.business.message || 'Class created successfully');
      } else {
        const message = result.business.message || 'SAP did not confirm that the class was created';
        setError(message);
        toast.error(message);
      }
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Failed to create class in SAP';
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Create Class">
        <Button variant="success" onClick={submitClass} disabled={saving}>{saving ? <RingSpinner className="h-4 w-4 mr-1 " /> : <Save className="h-4 w-4 mr-1" />} Save</Button>
        <Button variant="outline" onClick={returnToPrevious} disabled={saving}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs" htmlFor="create-class-number">Class number</Label><Input id="create-class-number" value={form.KLASSE_D} onChange={event => updateField('KLASSE_D', event.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs" htmlFor="create-class-type">Class type</Label><Input id="create-class-type" value={form.KLASSENART} onChange={event => updateField('KLASSENART', event.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs" htmlFor="create-class-status">Class status</Label><Input id="create-class-status" value={form.KLSTATUS} onChange={event => updateField('KLSTATUS', event.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs" htmlFor="create-class-group">Class group</Label><Input id="create-class-group" value={form.KLASSENGR} onChange={event => updateField('KLASSENGR', event.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs" htmlFor="create-class-valid-from">VALID FROM</Label><Input id="create-class-valid-from" type="date" value={form.VALID_FROM} onChange={event => updateField('VALID_FROM', event.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs" htmlFor="create-class-valid-to">VALID TO</Label><Input id="create-class-valid-to" type="date" value={form.VALID_TO} onChange={event => updateField('VALID_TO', event.target.value)} /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs" htmlFor="create-class-description">Description</Label><Textarea id="create-class-description" rows={2} value={form.DESC} onChange={event => updateField('DESC', event.target.value)} /></div>
        </div>
      </CardContent></Card>
      <Card className="glass-card"><CardHeader className="pb-2"><div className="flex items-center justify-between"><CardTitle className="text-base">Characteristics</CardTitle><Button variant="success" size="sm" onClick={() => setForm(previous => ({ ...previous, char: [...(previous.char ?? []), { NAME_CHAR: '' }] }))}><Plus className="h-3 w-3 mr-1" /> Add</Button></div></CardHeader><CardContent className="space-y-3">
        {(form.char ?? []).map((item, index) => <div key={index} className="flex items-end gap-2"><div className="flex-1 space-y-1.5"><Label className="text-xs" htmlFor={`class-characteristic-${index}`}>Characteristics</Label><Input id={`class-characteristic-${index}`} value={item.NAME_CHAR} onChange={event => updateCharacteristic(index, event.target.value)} /></div><Button variant="ghost" size="icon" aria-label={`Remove characteristic ${index + 1}`} disabled={(form.char ?? []).length === 1} onClick={() => setForm(previous => ({ ...previous, char: (previous.char ?? []).filter((_, itemIndex) => itemIndex !== index) }))}><Trash2 className="h-4 w-4 text-destructive" /></Button></div>)}
      </CardContent></Card>
      {error && <Card className="glass-card border-l-4 border-l-destructive"><CardContent className="p-4 flex items-start gap-3"><AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" /><p className="text-sm text-muted-foreground whitespace-pre-line break-all">{error}</p></CardContent></Card>}
      {responseRows.length > 0 && <Card className="glass-card"><CardHeader><CardTitle className="text-base">SAP Response</CardTitle></CardHeader><CardContent className="p-0"><Table className="min-w-max"><TableHeader><TableRow>{responseColumns.map(column => <TableHead key={column} className="whitespace-nowrap text-[10px] uppercase">{responseLabels[column]}</TableHead>)}</TableRow></TableHeader><TableBody>{responseRows.map((row, rowIndex) => <TableRow key={rowIndex}>{responseColumns.map(column => <TableCell key={column} className="whitespace-nowrap text-xs">{formatCreateClassMasterResponseValue(row[column])}</TableCell>)}</TableRow>)}</TableBody></Table></CardContent></Card>}
    </div>
  );
};

export const ChangeClass = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/classes');
  const [searchParams] = useSearchParams();
  const classNumber = searchParams.get('classNumber') ?? '';
  const classType = searchParams.get('classType') ?? '';
  const [form, setForm] = useState<ChangeClassMasterInput>({
    KLASSE_D: classNumber, KLASSENART: classType, KLSTATUS: '', KLASSENGR: '',
    VALID_FROM: '', VALID_TO: '', DESC: '', CHAR: [{ NAME_CHAR: '' }],
  });
  const [responseRows, setResponseRows] = useState<ClassMasterCreateResponseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const responseColumns = useMemo(() => getChangeClassMasterResponseColumns(responseRows), [responseRows]);
  const responseLabels = useMemo(() => getChangeClassMasterResponseLabels(responseColumns), [responseColumns]);

  const loadClass = async () => {
    if (!classNumber.trim() || !classType.trim()) {
      setError('Class Number and Class Type are required to change a class.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await fetchClassMasterFromSap(classNumber, classType);
      const row = result.rows[0];
      if (!row) throw new Error('SAP returned no class data.');
      const field = (key: string) => String(Object.entries(row.SapFields).find(([name]) => name.toUpperCase() === key)?.[1] ?? '');
      setForm({
        KLASSE_D: row.ClassNumber,
        KLASSENART: row.ClassType,
        KLSTATUS: field('KLSTATUS'),
        KLASSENGR: field('KLASSENGR'),
        VALID_FROM: field('VALID_FROM'),
        VALID_TO: field('VALID_TO'),
        DESC: field('DESC'),
        CHAR: row.characteristics.length > 0
          ? row.characteristics.map(item => ({ NAME_CHAR: String(Object.entries(item).find(([name]) => name.toUpperCase() === 'NAME_CHAR')?.[1] ?? '') }))
          : [{ NAME_CHAR: '' }],
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load class data from SAP');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadClass(); }, [classNumber, classType]);

  const updateField = (key: keyof Omit<ChangeClassMasterInput, 'CHAR'>, value: string) => {
    setForm(previous => ({ ...previous, [key]: value }));
  };

  const submitChange = async () => {
    if (!form.KLASSE_D?.trim() || !form.KLASSENART?.trim()) {
      toast.error('Class number and Class type are required.');
      return;
    }
    setSaving(true);
    setError(null);
    setResponseRows([]);
    try {
      const result = await changeClassMasterInSap(form);
      setResponseRows(result.rows);
      if (result.business.success) toast.success(result.business.message || 'Class updated successfully');
      else {
        const message = result.business.message || 'SAP did not confirm that the class was updated';
        setError(message);
        toast.error(message);
      }
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Failed to update class in SAP';
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Change Class">
        <Button variant="success" onClick={submitChange} disabled={loading || saving}>{saving ? <RingSpinner className="h-4 w-4 mr-1 " /> : <Save className="h-4 w-4 mr-1" />} Save</Button>
        <Button variant="outline" onClick={returnToPrevious} disabled={saving}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      {loading ? <Card className="glass-card"><CardContent className="p-8 text-center text-sm"><RingSpinner className="h-4 w-4 mr-2 inline " />Loading class data from SAP...</CardContent></Card> : <>
        <Card className="glass-card"><CardContent className="pt-6"><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs" htmlFor="change-class-number">Class number</Label><Input id="change-class-number" value={form.KLASSE_D} readOnly /></div>
          <div className="space-y-1.5"><Label className="text-xs" htmlFor="change-class-type">Class type</Label><Input id="change-class-type" value={form.KLASSENART} readOnly /></div>
          <div className="space-y-1.5"><Label className="text-xs" htmlFor="change-class-status">Class status</Label><Input id="change-class-status" value={form.KLSTATUS} onChange={event => updateField('KLSTATUS', event.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs" htmlFor="change-class-group">Class group</Label><Input id="change-class-group" value={form.KLASSENGR} onChange={event => updateField('KLASSENGR', event.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs" htmlFor="change-class-valid-from">VALID FROM</Label><Input id="change-class-valid-from" type="date" value={form.VALID_FROM} onChange={event => updateField('VALID_FROM', event.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs" htmlFor="change-class-valid-to">VALID TO</Label><Input id="change-class-valid-to" type="date" value={form.VALID_TO} onChange={event => updateField('VALID_TO', event.target.value)} /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs" htmlFor="change-class-description">Description</Label><Textarea id="change-class-description" rows={2} value={form.DESC} onChange={event => updateField('DESC', event.target.value)} /></div>
        </div></CardContent></Card>
        <Card className="glass-card"><CardHeader className="pb-2"><div className="flex items-center justify-between"><CardTitle className="text-base">Characteristics</CardTitle><Button variant="success" size="sm" onClick={() => setForm(previous => ({ ...previous, CHAR: [...(previous.CHAR ?? []), { NAME_CHAR: '' }] }))}><Plus className="h-3 w-3 mr-1" /> Add</Button></div></CardHeader><CardContent className="space-y-3">
          {(form.CHAR ?? []).map((item, index) => <div key={index} className="flex items-end gap-2"><div className="flex-1 space-y-1.5"><Label className="text-xs" htmlFor={`change-class-characteristic-${index}`}>Characteristics</Label><Input id={`change-class-characteristic-${index}`} value={item.NAME_CHAR} onChange={event => setForm(previous => ({ ...previous, CHAR: (previous.CHAR ?? []).map((entry, itemIndex) => itemIndex === index ? { NAME_CHAR: event.target.value } : entry) }))} /></div><Button variant="ghost" size="icon" aria-label={`Remove characteristic ${index + 1}`} disabled={(form.CHAR ?? []).length === 1} onClick={() => setForm(previous => ({ ...previous, CHAR: (previous.CHAR ?? []).filter((_, itemIndex) => itemIndex !== index) }))}><Trash2 className="h-4 w-4 text-destructive" /></Button></div>)}
        </CardContent></Card>
      </>}
      {error && <Card className="glass-card border-l-4 border-l-destructive"><CardContent className="p-4 flex items-start gap-3"><AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" /><p className="text-sm text-muted-foreground whitespace-pre-line break-all flex-1">{error}</p>{!loading && responseRows.length === 0 && <Button variant="outline" size="sm" onClick={loadClass}>Retry</Button>}</CardContent></Card>}
      {responseRows.length > 0 && <Card className="glass-card"><CardHeader><CardTitle className="text-base">SAP Response</CardTitle></CardHeader><CardContent className="p-0"><Table className="min-w-max"><TableHeader><TableRow>{responseColumns.map(column => <TableHead key={column} className="whitespace-nowrap text-[10px] uppercase">{responseLabels[column]}</TableHead>)}</TableRow></TableHeader><TableBody>{responseRows.map((row, rowIndex) => <TableRow key={rowIndex}>{responseColumns.map(column => <TableCell key={column} className="whitespace-nowrap text-xs">{formatChangeClassMasterResponseValue(row[column])}</TableCell>)}</TableRow>)}</TableBody></Table></CardContent></Card>}
    </div>
  );
};

// ============ MAINTENANCE PLANS ============
export const MaintenancePlans = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader title="Maintenance Plans" description="Preventive maintenance scheduling">
        <Button variant="success" onClick={() => navigate('/maintenance-plans/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create Plan</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow><TableHead>Plan No.</TableHead><TableHead>Description</TableHead><TableHead className="hidden md:table-cell">Category</TableHead><TableHead className="hidden md:table-cell">Strategy</TableHead><TableHead className="hidden lg:table-cell">Period</TableHead><TableHead className="hidden lg:table-cell">Location</TableHead></TableRow></TableHeader>
          <TableBody>{mockMaintenancePlans.map(mp => (
            <TableRow key={mp.PlanNumber} className="hover:bg-muted/50"><TableCell className="font-mono text-xs font-medium text-primary">{mp.PlanNumber}</TableCell><TableCell className="text-sm">{mp.Description}</TableCell><TableCell className="hidden md:table-cell text-xs">{mp.Category}</TableCell><TableCell className="hidden md:table-cell text-xs">{mp.Strategy}</TableCell><TableCell className="hidden lg:table-cell text-xs">{mp.SchedulingPeriod}</TableCell><TableCell className="hidden lg:table-cell text-xs">{mp.FunctionalLocation}</TableCell></TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

export const CreateMaintenancePlan = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/maintenance-plans');
  return (
    <div className="space-y-6">
      <PageHeader title="Create Maintenance Plan">
        <Button variant="success" onClick={() => { toast.success('Plan created (mock)'); navigate('/maintenance-plans'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={returnToPrevious}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Category</Label><Select><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Preventive">Preventive</SelectItem><SelectItem value="Predictive">Predictive</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Strategy</Label><Input placeholder="Strategy" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Functional Location</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Planning Plant</Label><Select defaultValue="1710"><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="1710">1710</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Order Type</Label><Input /></div>
          <div className="space-y-1.5"><Label className="text-xs">Priority</Label><Select><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="1">Very High</SelectItem><SelectItem value="2">High</SelectItem><SelectItem value="3">Medium</SelectItem><SelectItem value="4">Low</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Scheduling Period</Label><Input placeholder="e.g. 3 Months" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Call Horizon</Label><Input placeholder="e.g. 80%" /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Description</Label><Textarea rows={2} /></div>
        </div>
      </CardContent></Card>
    </div>
  );
};

// ============ TASK LISTS ============
const SAVED_TASK_LISTS_KEY = 'saved_task_lists';

type TaskListForm = ReturnType<typeof loadCreateTaskListTemplate> & { CreatedDate: string };

const loadSavedTaskLists = (): TaskList[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVED_TASK_LISTS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveCreatedTaskList = (taskList: TaskList) => {
  const next = [taskList, ...loadSavedTaskLists().filter(item => item.TaskListId !== taskList.TaskListId)];
  localStorage.setItem(SAVED_TASK_LISTS_KEY, JSON.stringify(next));
};

const findCreateTaskListConfig = (): SapApiConfig | undefined => {
  const configs = loadSapConfigs();
  return configs.find(cfg => cfg.status === 'Active' && cfg.method === 'POST' && /create\s+task\s*list|create\s+tasklist|task\s*list\s+create/i.test(cfg.name))
    || configs.find(cfg => cfg.status === 'Active' && cfg.method === 'POST' && /task\s*list/i.test(`${cfg.name} ${cfg.endpointPath}`) && !/change|update|modify|edit/i.test(cfg.name));
};

const extractSapCookieHeader = (headers: Record<string, unknown>): string => {
  const rawSetCookie = headers?.['set-cookie'] || headers?.['Set-Cookie'];
  if (!rawSetCookie) return '';
  const cookies = Array.isArray(rawSetCookie) ? rawSetCookie : [String(rawSetCookie)];
  return cookies.map(cookie => String(cookie).split(';')[0].trim()).filter(Boolean).join('; ');
};

const callCreateTaskListWithRetry = async (config: SapApiConfig, payload: unknown) => {
  let lastResult: Awaited<ReturnType<typeof callCreateTaskList>> | null = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const result = await callCreateTaskList(config, payload);
    lastResult = result;
    const retryable = result.status === 0 || result.status === 408 || result.status === 429 || result.status >= 500;
    if ((result.status >= 200 && result.status < 300) || result.business.failed || !retryable || attempt === 3) return result;
    await new Promise(resolve => window.setTimeout(resolve, attempt * 700));
  }
  return lastResult!;
};

export const TaskLists = () => {
  const navigate = useNavigate();
  const savedTaskLists = loadSavedTaskLists();
  const taskLists = [...savedTaskLists, ...mockTaskLists.filter(item => !savedTaskLists.some(saved => saved.TaskListId === item.TaskListId))];
  return (
    <div className="space-y-6">
      <PageHeader title="General Task Lists" description="Standardized maintenance procedures">
        <Button variant="success" onClick={() => navigate('/task-lists/create')} className="gradient-primary border-0 text-white"><Plus className="h-4 w-4 mr-1" /> Create</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="p-0 overflow-x-auto">
        <Table><TableHeader><TableRow><TableHead>Task List</TableHead><TableHead>Description</TableHead><TableHead>Planning Plant</TableHead><TableHead>Work Center</TableHead><TableHead>Usage</TableHead><TableHead>Status</TableHead><TableHead>Maintenance Strategy</TableHead><TableHead>Field Combination</TableHead><TableHead>Date</TableHead></TableRow></TableHeader>
          <TableBody>{taskLists.map(tl => (
            <TableRow key={tl.TaskListId} className="hover:bg-muted/50"><TableCell className="font-mono text-xs font-medium text-primary">{tl.TaskListId}</TableCell><TableCell className="min-w-[220px] text-sm">{tl.Description || tl.KTEXT}</TableCell><TableCell className="font-mono text-xs">{tl.PlanningPlant || tl.WERKS}</TableCell><TableCell className="font-mono text-xs">{tl.WorkCenter || tl.ARBPL}</TableCell><TableCell className="font-mono text-xs">{tl.Usage || tl.VERWE}</TableCell><TableCell><Badge variant="outline" className="text-[11px]">{tl.Status || tl.STATU}</Badge></TableCell><TableCell className="font-mono text-xs">{tl.MaintenanceStrategy || tl.STRAT}</TableCell><TableCell className="font-mono text-xs">{tl.InspectionPoint || tl.SLWBEZ}</TableCell><TableCell className="font-mono text-xs">{tl.CreatedDate}</TableCell></TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

export const CreateTaskList = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/task-lists');
  const [form, setForm] = useState<TaskListForm>(() => ({ ...loadCreateTaskListTemplate(), CreatedDate: new Date().toISOString().slice(0, 10) }));
  const [saving, setSaving] = useState(false);

  const updateForm = (field: keyof TaskListForm, value: string) => setForm(current => ({ ...current, [field]: value }));

  const handleSaveTaskList = async () => {
    const payload = normalizeCreateTaskListPayload(form);
    if (!payload.PLNTY || !payload.KTEXT) {
      toast.error('Description is required.');
      return;
    }
    const config = findCreateTaskListConfig();
    if (!config) {
      toast.error('No active POST "Create Task List" API config found. Please configure it in SAP Integration.');
      return;
    }
    setSaving(true);
    try {
      const requestConfig = { ...config } as SapApiConfig & { _csrfToken?: string; _csrfCookie?: string };
      try {
        const csrfResult = await callSapViaProxy({ ...requestConfig, method: 'GET' });
        const csrfToken = csrfResult.headers?.['x-csrf-token'] || csrfResult.headers?.['X-CSRF-Token'] || '';
        const csrfCookie = extractSapCookieHeader(csrfResult.headers as Record<string, unknown>);
        if (csrfToken) requestConfig._csrfToken = csrfToken;
        if (csrfCookie) requestConfig._csrfCookie = csrfCookie;
      } catch (e) {
        console.warn('Could not fetch CSRF token for Create Task List:', e);
      }

      const result = await callCreateTaskListWithRetry(requestConfig, payload);
      if (result.status < 200 || result.status >= 300 || result.business.failed) {
        toast.error(result.business.message || `Create Task List failed — ${result.status}`);
        return;
      }

      const createdNumber = extractCreatedTaskListNumber(result.body) || payload.PLNAL;
      saveCreatedTaskList({
        TaskListId: createdNumber,
        PLNTY: payload.PLNTY,
        PLNAL: createdNumber || payload.PLNAL,
        VERWE: payload.VERWE,
        WERKS: payload.WERKS,
        STATU: payload.STATU,
        KTEXT: payload.KTEXT,
        STRAT: payload.STRAT,
        SLWBEZ: payload.SLWBEZ,
        ARBPL: payload.ARBPL,
        PlanningPlant: payload.WERKS,
        WorkCenter: payload.ARBPL,
        Usage: payload.VERWE,
        Status: payload.STATU,
        MaintenanceStrategy: payload.STRAT,
        InspectionPoint: payload.SLWBEZ,
        Description: payload.KTEXT,
        CreatedDate: form.CreatedDate || new Date().toISOString().slice(0, 10),
        Operations: [],
        Components: [],
      });
      toast.success(result.business.message || `General task list ${createdNumber} created successfully`);
      navigate('/task-lists');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Create Task List">
        <Button variant="success" onClick={handleSaveTaskList} disabled={saving}><Save className="h-4 w-4 mr-1" /> {saving ? 'Saving...' : 'Save'}</Button>
        <Button variant="outline" onClick={returnToPrevious}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardContent className="pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Date</Label><Input type="date" value={form.CreatedDate} onChange={e => updateForm('CreatedDate', e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Planning Plant</Label><Input value={form.WERKS} onChange={e => updateForm('WERKS', e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Usage</Label><Input value={form.VERWE} onChange={e => updateForm('VERWE', e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Status</Label><Select value={form.STATU} onValueChange={value => updateForm('STATU', value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="1">1</SelectItem><SelectItem value="2">2</SelectItem><SelectItem value="3">3</SelectItem><SelectItem value="4">4</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Work Center</Label><Input value={form.ARBPL} onChange={e => updateForm('ARBPL', e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Field Combination</Label><Input value={form.SLWBEZ} onChange={e => updateForm('SLWBEZ', e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Maintenance Strategy</Label><Input value={form.STRAT} onChange={e => updateForm('STRAT', e.target.value)} /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Description</Label><Textarea rows={2} value={form.KTEXT} onChange={e => updateForm('KTEXT', e.target.value)} /></div>
        </div>
      </CardContent></Card>
    </div>
  );
};

// ============ CATALOG ============
export const Catalog = () => {
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const filtered = mockCatalog.filter(c => {
    const matchSearch = c.Description.toLowerCase().includes(search.toLowerCase()) || c.CatalogCode.includes(search);
    const matchGroup = groupFilter === 'all' || c.CatalogGroup === groupFilter;
    return matchSearch && matchGroup;
  });
  return (
    <div className="space-y-6">
      <PageHeader title="Catalog" description="Damage and cause code catalog" />
      <Card className="glass-card"><CardContent className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search catalog..." className="pl-9" /></div>
          <Select value={groupFilter} onValueChange={setGroupFilter}><SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Groups</SelectItem><SelectItem value="DAMAGE">Damage</SelectItem><SelectItem value="CAUSE">Cause</SelectItem></SelectContent></Select>
        </div>
      </CardContent></Card>
      <Card className="glass-card"><CardContent className="p-0">
        <Table><TableHeader><TableRow><TableHead>Code</TableHead><TableHead>Group</TableHead><TableHead>Description</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{filtered.map(c => (
            <TableRow key={c.CatalogCode} className="hover:bg-muted/50"><TableCell className="font-mono text-xs font-medium text-primary">{c.CatalogCode}</TableCell>
              <TableCell><Badge variant="outline" className={`text-[11px] ${c.CatalogGroup === 'DAMAGE' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>{c.CatalogGroup}</Badge></TableCell>
              <TableCell className="text-sm">{c.Description}</TableCell>
              <TableCell><Badge variant="outline" className="bg-green-100 text-green-700 text-[11px]">{c.Status}</Badge></TableCell></TableRow>
          ))}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
};

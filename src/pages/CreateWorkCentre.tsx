import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Save, X, Loader2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { createWorkCenterInSap } from '@/lib/sapWorkCenterCreate';
import { changeWorkCenterInSap } from '@/lib/sapWorkCenterChange';
import { fetchWorkCentersFromSap } from '@/lib/sapWorkCenter';
import { fetchFunctionalLocationF4Options, type SapF4Option } from '@/lib/sapFunctionalLocationF4';

type FieldDef = { key: string; label: string; type?: 'text' | 'date' | 'time'; readOnly?: boolean };

const HEADER_FIELDS: FieldDef[] = [
  { key: 'arbpl', label: 'Work Center (ARBPL)' },
  { key: 'werks', label: 'Plant (WERKS)' },
  { key: 'verwe', label: 'Work Center Category (VERWE)' },
  { key: 'ktext', label: 'Short Description (KTEXT)' },
  { key: 'veran', label: 'Person Responsible (VERAN)' },
  { key: 'planv', label: 'Key for Task List Usage (PLANV)' },
  { key: 'vgwts', label: 'Standard Value Key (VGWTS)' },
  { key: 'steus', label: 'Control Key (STEUS)' },
];

const ITEM_FIELDS: FieldDef[] = [
  { key: 'kapart', label: 'Capacity Category (KAPART)' },
  { key: 'werks', label: 'Plant (WERKS)' },
  { key: 'ktext', label: 'Capacity Short Text (KTEXT)' },
  { key: 'planr', label: 'Capacity Responsible Planner Group (PLANR)' },
  { key: 'meins', label: 'Capacity Base Unit of Measure (MEINS)' },
  { key: 'ngrad', label: 'Capacity Utilization Ratio % (NGRAD)' },
  { key: 'aznor', label: 'No. of Individual Capacities (AZNOR)' },
  { key: 'KAPTER', label: 'Can Be Used in Several Operations (KAPTER)' },
  { key: 'fork1', label: 'Formula for Capacity Requirements 1 (FORK1)' },
  { key: 'fork2', label: 'Formula for Capacity Requirements 2 (FORK2)' },
  { key: 'fork3', label: 'Formula for Capacity Requirements 3 (FORK3)' },
  { key: 'forkn', label: 'Formula for Other Capacity Req. (FORKN)' },
  { key: 'KAPNAME', label: 'Capacity Name (KAPNAME)' },
  { key: 'KALID', label: 'Factory Calendar (KALID)' },
  { key: 'VERSA', label: 'Available Capacity Version (VERSA)' },
  { key: 'FORML1', label: 'Formula for Duration (FORML1)' },
  { key: 'KOKRS', label: 'Controlling Area (KOKRS)' },
  { key: 'kostl', label: 'Cost Center (KOSTL)' },
  { key: 'begda', label: 'Start Date (BEGDA)', type: 'date' },
  { key: 'endda', label: 'End Date (ENDDA)', type: 'date' },
  { key: 'begzt', label: 'Start Time (BEGZT)' },
  { key: 'endzt', label: 'End Time (ENDZT)' },
  { key: 'lstar', label: 'Activity Type (LSTAR)' },
  { key: 'pause', label: 'Break Duration per Shift (PAUSE)' },
];

const emptyState = (fields: FieldDef[]) =>
  fields.reduce<Record<string, string>>((acc, f) => { acc[f.key] = ''; return acc; }, {});

const CreateWorkCentre = () => {
  const navigate = useNavigate();
  const { arbpl: routeArbpl } = useParams();
  const [params] = useSearchParams();
  const isEdit = Boolean(routeArbpl);
  const plantParam = params.get('werks') || '';

  const [header, setHeader] = useState<Record<string, string>>(() => emptyState(HEADER_FIELDS));
  const [item, setItem] = useState<Record<string, string>>(() => emptyState(ITEM_FIELDS));
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sapResult, setSapResult] = useState<{ message: string; number: string; workCenter: string } | null>(null);
  const [workCenterOptions, setWorkCenterOptions] = useState<SapF4Option[]>([]);
  const [workCenterOptionsLoading, setWorkCenterOptionsLoading] = useState(!isEdit);
  const [workCenterOptionsError, setWorkCenterOptionsError] = useState('');
  const [costCenterOptions, setCostCenterOptions] = useState<SapF4Option[]>([]);
  const [costCenterOptionsLoading, setCostCenterOptionsLoading] = useState(true);
  const [costCenterOptionsError, setCostCenterOptionsError] = useState('');
  const [plantOptions, setPlantOptions] = useState<SapF4Option[]>([]);
  const [plantOptionsLoading, setPlantOptionsLoading] = useState(true);
  const [plantOptionsError, setPlantOptionsError] = useState('');

  const loadWorkCenterOptions = useCallback(async () => {
    if (isEdit) return;
    setWorkCenterOptionsLoading(true);
    setWorkCenterOptionsError('');
    try {
      setWorkCenterOptions(await fetchFunctionalLocationF4Options('arbpl'));
    } catch (error) {
      setWorkCenterOptionsError(error instanceof Error ? error.message : 'Unable to load ARBPL values');
    } finally {
      setWorkCenterOptionsLoading(false);
    }
  }, [isEdit]);

  const loadCostCenterOptions = useCallback(async () => {
    setCostCenterOptionsLoading(true);
    setCostCenterOptionsError('');
    try {
      setCostCenterOptions(await fetchFunctionalLocationF4Options('kostl'));
    } catch (error) {
      setCostCenterOptionsError(error instanceof Error ? error.message : 'Unable to load KOSTL values');
    } finally {
      setCostCenterOptionsLoading(false);
    }
  }, []);

  const loadPlantOptions = useCallback(async () => {
    setPlantOptionsLoading(true);
    setPlantOptionsError('');
    try {
      setPlantOptions(await fetchFunctionalLocationF4Options('swerk'));
    } catch (error) {
      setPlantOptionsError(error instanceof Error ? error.message : 'Unable to load WERKS values');
    } finally {
      setPlantOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkCenterOptions();
  }, [loadWorkCenterOptions]);

  useEffect(() => {
    loadCostCenterOptions();
  }, [loadCostCenterOptions]);

  useEffect(() => {
    loadPlantOptions();
  }, [loadPlantOptions]);

  const displayedWorkCenterOptions = useMemo(() => {
    const currentValue = header.arbpl || '';
    if (!currentValue || workCenterOptions.some(option => option.value === currentValue)) return workCenterOptions;
    return [{ value: currentValue, text: '' }, ...workCenterOptions];
  }, [header.arbpl, workCenterOptions]);

  const displayedCostCenterOptions = useMemo(() => {
    const currentValue = item.kostl || '';
    if (!currentValue || costCenterOptions.some(option => option.value === currentValue)) return costCenterOptions;
    return [{ value: currentValue, text: '' }, ...costCenterOptions];
  }, [item.kostl, costCenterOptions]);

  const loadRecord = async () => {
    if (!routeArbpl) return;
    setLoading(true);
    setLoadError(null);
    try {
      const rows = await fetchWorkCentersFromSap(routeArbpl, plantParam);
      const row = rows[0];
      if (!row) throw new Error(`SAP returned no data for work centre ${routeArbpl}`);
      setHeader({
        arbpl: row.ARBPL,
        werks: row.WERKS,
        verwe: row.VERWE,
        ktext: row.KTEXT || String(row.items[0]?.KTEXT ?? ''),
        planv: row.PLANV,
        veran: row.VERAN,
        vgwts: row.VGWTS,
        steus: row.STEUS,
      });
      const sourceItem = row.items[0] ?? {};
      const lowerItem = Object.fromEntries(Object.entries(sourceItem).map(([key, value]) => [key.toLowerCase(), value]));
      setItem(Object.fromEntries(ITEM_FIELDS.map(field => [
        field.key,
        String(sourceItem[field.key] ?? lowerItem[field.key.toLowerCase()] ?? ''),
      ])));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Failed to load work centre from SAP');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isEdit) loadRecord();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeArbpl, plantParam]);

  const handleSave = async () => {
    if (!header.arbpl.trim() || !header.werks.trim()) {
      toast.error('Work Center (ARBPL) and Plant (WERKS) are required');
      return;
    }
    setSaving(true);
    try {
      const result = isEdit
        ? await changeWorkCenterInSap(header, [item])
        : await createWorkCenterInSap(header, [item]);

      setSapResult({ message: result.message, number: result.number, workCenter: result.workCenter });

      if (result.failed) {
        toast.error(result.message || `SAP rejected the work center ${isEdit ? 'change' : 'creation'}`);
        return;
      }
      toast.success(result.message || `Work Center ${isEdit ? 'changed' : 'created'} successfully`);
      navigate('/work-centres');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : `Failed to ${isEdit ? 'change' : 'create'} work center`);
    } finally {
      setSaving(false);
    }
  };

  const renderField = (
    field: FieldDef,
    values: Record<string, string>,
    setValues: (updater: (prev: Record<string, string>) => Record<string, string>) => void,
    section: 'header' | 'item',
  ) => (
    <div className="space-y-1.5" key={field.key}>
      <Label className="text-xs">{field.label}</Label>
      {field.key === 'arbpl' && !isEdit ? (
        <>
          <Select
            value={values[field.key] ?? ''}
            onValueChange={value => setValues(prev => ({ ...prev, [field.key]: value }))}
            disabled={workCenterOptionsLoading}
          >
            <SelectTrigger>
              <SelectValue placeholder={workCenterOptionsLoading ? 'Loading values...' : 'Select work center'} />
            </SelectTrigger>
            <SelectContent>
              {displayedWorkCenterOptions.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.text ? `${option.value} - ${option.text}` : option.value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {workCenterOptionsError && (
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-destructive">{workCenterOptionsError}</p>
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadWorkCenterOptions}>
                Retry
              </Button>
            </div>
          )}
        </>
      ) : field.key === 'werks' ? (
        <>
          <Select
            value={values[field.key] ?? ''}
            onValueChange={value => setValues(prev => ({ ...prev, [field.key]: value }))}
            disabled={plantOptionsLoading || (isEdit && section === 'header')}
          >
            <SelectTrigger>
              <SelectValue placeholder={plantOptionsLoading ? 'Loading values...' : 'Select plant'} />
            </SelectTrigger>
            <SelectContent>
              {(
                values[field.key] && !plantOptions.some(option => option.value === values[field.key])
                  ? [{ value: values[field.key], text: '' }, ...plantOptions]
                  : plantOptions
              ).map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.text ? `${option.value} - ${option.text}` : option.value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {plantOptionsError && (
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-destructive">{plantOptionsError}</p>
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadPlantOptions}>
                Retry
              </Button>
            </div>
          )}
        </>
      ) : field.key === 'kostl' ? (
        <>
          <Select
            value={values[field.key] ?? ''}
            onValueChange={value => setValues(prev => ({ ...prev, [field.key]: value }))}
            disabled={costCenterOptionsLoading}
          >
            <SelectTrigger>
              <SelectValue placeholder={costCenterOptionsLoading ? 'Loading values...' : 'Select cost center'} />
            </SelectTrigger>
            <SelectContent>
              {displayedCostCenterOptions.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.text ? `${option.value} - ${option.text}` : option.value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {costCenterOptionsError && (
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-destructive">{costCenterOptionsError}</p>
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadCostCenterOptions}>
                Retry
              </Button>
            </div>
          )}
        </>
      ) : (
        <Input
          type={field.type ?? 'text'}
          value={values[field.key] ?? ''}
          readOnly={field.readOnly}
          placeholder={field.type ? undefined : field.label}
          onChange={e => setValues(prev => ({ ...prev, [field.key]: e.target.value }))}
        />
      )}
    </div>
  );

  const headerFields = isEdit
    ? HEADER_FIELDS.map(f => (f.key === 'arbpl' || f.key === 'werks' ? { ...f, readOnly: true } : f))
    : HEADER_FIELDS;

  return (
    <div className="space-y-6">
      <PageHeader
        title={isEdit ? 'Edit Work Centre' : 'Create Work Centre'}
        description={isEdit ? 'Update this work centre directly in SAP' : 'Create a work centre directly in SAP'}
      >
        <Button onClick={handleSave} disabled={saving || loading} className="gradient-primary border-0 text-white">
          {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />} Save
        </Button>
        <Button variant="outline" onClick={() => navigate('/work-centres')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      {loading && (
        <Card className="glass-card"><CardContent className="p-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading work centre from SAP...
        </CardContent></Card>
      )}

      {!loading && loadError && (
        <Card className="glass-card border-l-4 border-l-destructive">
          <CardContent className="p-4 space-y-2">
            <p className="text-sm font-medium flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-4 w-4" /> Could not load work centre
            </p>
            <p className="text-xs text-muted-foreground break-all">{loadError}</p>
            <Button size="sm" variant="outline" onClick={loadRecord}>Retry</Button>
          </CardContent>
        </Card>
      )}

      {!loading && (
        <>
          <Card className="glass-card">
            <CardHeader><CardTitle className="text-base">Work Centre Details</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {headerFields.map(f => renderField(f, header, setHeader, 'header'))}
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader><CardTitle className="text-base">Capacity</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {ITEM_FIELDS.map(f => renderField(f, item, setItem, 'item'))}
              </div>
            </CardContent>
          </Card>

          {sapResult && (
            <Card className="glass-card border-l-4 border-l-primary">
              <CardContent className="p-4 space-y-1">
                <p className="text-sm font-medium">{sapResult.message || 'SAP responded without a message'}</p>
                <p className="text-xs text-muted-foreground">
                  Work Center: {sapResult.workCenter || '—'} · Status: {sapResult.number || '—'}
                </p>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
};
export default CreateWorkCentre;

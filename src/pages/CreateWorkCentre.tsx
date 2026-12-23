import { useAppBack } from '@/hooks/useAppBack';
import { RingSpinner } from '@/components/shared/RingSpinner';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Save, X, AlertTriangle, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { createWorkCenterInSap } from '@/lib/sapWorkCenterCreate';
import { changeWorkCenterInSap } from '@/lib/sapWorkCenterChange';
import { fetchWorkCentersFromSap } from '@/lib/sapWorkCenter';
import { fetchFunctionalLocationF4Options, type SapF4Option } from '@/lib/sapFunctionalLocationF4';
import { SapTimeInput } from '@/components/shared/SapDateTimeInputs';

type FieldDef = { key: string; label: string; type?: 'text' | 'date' | 'time'; readOnly?: boolean };

const HEADER_FIELDS: FieldDef[] = [
  { key: 'arbpl', label: 'Work Center' },
  { key: 'werks', label: 'Plant' },
  { key: 'verwe', label: 'Work Center Category' },
  { key: 'ktext', label: 'Short Description' },
  { key: 'veran', label: 'Person Responsible' },
  { key: 'planv', label: 'Key for Task List Usage' },
  { key: 'vgwts', label: 'Standard Value Key' },
  { key: 'steus', label: 'Control Key' },
];

const ITEM_FIELDS: FieldDef[] = [
  { key: 'kapart', label: 'Capacity Category' },
  { key: 'werks', label: 'Plant' },
  { key: 'ktext', label: 'Capacity Short Text' },
  { key: 'planr', label: 'Capacity Responsible Planner Group' },
  { key: 'meins', label: 'Capacity Base Unit of Measure' },
  { key: 'ngrad', label: 'Capacity Utilization Ratio % (NGRAD)' },
  { key: 'aznor', label: 'No. of Individual Capacities' },
  { key: 'KAPTER', label: 'Can Be Used in Several Operations' },
  { key: 'forkn', label: 'Formula for Other Capacity Req.' },
  { key: 'KAPNAME', label: 'Capacity Name' },
  { key: 'KOKRS', label: 'Controlling Area' },
  { key: 'kostl', label: 'Cost Center' },
  { key: 'begda', label: 'Start Date', type: 'date' },
  { key: 'endda', label: 'End Date', type: 'date' },
  { key: 'begzt', label: 'Start Time', type: 'time' },
  { key: 'endzt', label: 'End Time', type: 'time' },
  { key: 'pause', label: 'Break Duration per Shift' },
];

const HIDDEN_ITEM_KEYS = ['fork1', 'fork2', 'fork3', 'KALID', 'VERSA', 'FORML1', 'lstar'] as const;

const emptyState = (fields: FieldDef[]) =>
  fields.reduce<Record<string, string>>((acc, f) => { acc[f.key] = ''; return acc; }, {});

const CreateWorkCentre = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/work-centres');
  const { arbpl: routeArbpl } = useParams();
  const [params] = useSearchParams();
  const isEdit = Boolean(routeArbpl);
  const { pathname } = useLocation();
  const isDisplay = isEdit && pathname.startsWith('/work-centres/display/');
  const plantParam = params.get('werks') || '';

  const [header, setHeader] = useState<Record<string, string>>(() => emptyState(HEADER_FIELDS));
  const [item, setItem] = useState<Record<string, string>>(() => emptyState(ITEM_FIELDS));
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sapResult, setSapResult] = useState<{ message: string; number: string; workCenter: string } | null>(null);
  const [costCenterOptions, setCostCenterOptions] = useState<SapF4Option[]>([]);
  const [costCenterOptionsLoading, setCostCenterOptionsLoading] = useState(true);
  const [costCenterOptionsError, setCostCenterOptionsError] = useState('');
  const [plantOptions, setPlantOptions] = useState<SapF4Option[]>([]);
  const [plantOptionsLoading, setPlantOptionsLoading] = useState(true);
  const [plantOptionsError, setPlantOptionsError] = useState('');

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
    loadCostCenterOptions();
  }, [loadCostCenterOptions]);

  useEffect(() => {
    loadPlantOptions();
  }, [loadPlantOptions]);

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
      setItem(Object.fromEntries(
        [...ITEM_FIELDS.map(field => field.key), ...HIDDEN_ITEM_KEYS].map(key => [
          key,
          String(sourceItem[key] ?? lowerItem[key.toLowerCase()] ?? ''),
        ]),
      ));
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
      toast.error('Work Center and Plant are required');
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
      {field.key === 'werks' ? (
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
      ) : field.type === 'time' ? (
        <SapTimeInput aria-label={field.label} value={values[field.key] ?? ''} disabled={field.readOnly || isDisplay}
          onChange={next => setValues(prev => ({ ...prev, [field.key]: next }))} />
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
        title={isDisplay ? 'Display Work Centre' : isEdit ? 'Change Work Centre' : 'Create Work Centre'}
        description={isDisplay ? 'Read-only view of this work centre from SAP' : isEdit ? 'Update this work centre directly in SAP' : 'Create a work centre directly in SAP'}
      >
        {isDisplay ? (
          <Button variant="success" onClick={() => navigate(`/work-centres/edit/${encodeURIComponent(routeArbpl || '')}${plantParam ? `?werks=${encodeURIComponent(plantParam)}` : ''}`)}>
            <Pencil className="h-4 w-4 mr-1" /> Change
          </Button>
        ) : (
          <Button variant="success" onClick={handleSave} disabled={saving || loading}>
            {saving ? <RingSpinner className="h-4 w-4 mr-1 " /> : <Save className="h-4 w-4 mr-1" />} Save
          </Button>
        )}
        <Button variant="outline" onClick={returnToPrevious}><X className="h-4 w-4 mr-1" /> {isDisplay ? 'Close' : 'Cancel'}</Button>
      </PageHeader>

      {loading && (
        <Card className="glass-card"><CardContent className="p-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <RingSpinner className="h-4 w-4 " /> Loading work centre from SAP...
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
        <fieldset disabled={isDisplay} className="min-w-0 space-y-6">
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
        </fieldset>
      )}
    </div>
  );
};
export default CreateWorkCentre;

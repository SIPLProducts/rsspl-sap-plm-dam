import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Save, X, Upload, MapPin, LocateFixed, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { callCreateFunctionalLocation, getCreateFunctionalLocationBusinessResult } from '@/lib/sapFunctionalLocationCreate';
import { CHANGE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD, callChangeFunctionalLocation, getSapFunctionalLocationChangeBusinessResult, normalizeChangeFunctionalLocationPayload } from '@/lib/sapFunctionalLocationChange';
import { fetchFunctionalLocationsFromSap } from '@/lib/sapFunctionalLocations';
import { fetchSapConfigs, findActiveConfig, type SapApiConfig } from '@/lib/sapConfig';
import type { FunctionalLocation } from '@/types/sap';

const CHANGE_FUNCTIONAL_LOCATION_TEMPLATE_KEY = 'sap_change_functional_location_working_payload';

const pick = (obj: Record<string, unknown>, keys: string[]): string => {
  for (const key of keys) {
    const value = obj?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') return String(value);
  }
  return '';
};

const toDateInput = (value: string) => {
  const clean = value.trim();
  if (/^\d{8}$/.test(clean)) return `${clean.slice(0, 4)}-${clean.slice(4, 6)}-${clean.slice(6, 8)}`;
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) return clean.slice(0, 10);
  return clean;
};

const loadWorkingChangeFunctionalLocationTemplate = () => {
  try {
    const raw = localStorage.getItem(CHANGE_FUNCTIONAL_LOCATION_TEMPLATE_KEY);
    return raw ? normalizeChangeFunctionalLocationPayload(JSON.parse(raw)) : normalizeChangeFunctionalLocationPayload(CHANGE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD);
  } catch {
    return normalizeChangeFunctionalLocationPayload(CHANGE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD);
  }
};

const isChangeFunctionalLocationConfig = (cfg: SapApiConfig & { description?: string }) => {
  const searchable = `${cfg.name || ''} ${cfg.endpointPath || ''} ${cfg.description || ''}`.toLowerCase().trim();
  const hasChangeIntent = /change|update|modify|edit/.test(searchable);
  const hasLocationIntent = /(functional|function|functinal)\s*locations?|floc|func\s*loc|funcloc/.test(searchable);
  return hasChangeIntent && hasLocationIntent;
};

const findChangeFunctionalLocationConfig = (configs: SapApiConfig[]) => {
  const matches = configs.filter(cfg =>
    cfg.status === 'Active'
    && ['POST', 'PUT', 'PATCH'].includes(String(cfg.method || '').toUpperCase())
    && isChangeFunctionalLocationConfig(cfg)
  );
  return matches.find(c => (c.username && c.password) || c.connectionModePassword) || matches[0];
};

const CreateFunctionalLocation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { locationId: routeLocationId } = useParams();
  const isEditMode = Boolean(routeLocationId);
  const passedLocation = (location.state as { location?: FunctionalLocation } | null)?.location;
  const decodedLocationId = useMemo(() => decodeURIComponent(routeLocationId || ''), [routeLocationId]);
  const [locationId, setLocationId] = useState('');
  const [objectType, setObjectType] = useState('');
  const [category, setCategory] = useState('');
  const [startFrom, setStartFrom] = useState('');
  const [costCenter, setCostCenter] = useState('');
  const [maintenancePlant, setMaintenancePlant] = useState('');
  const [planningPlant, setPlanningPlant] = useState('');
  const [storageLocation, setStorageLocation] = useState('');
  const [plantSection, setPlantSection] = useState('');
  const [locationAddressId, setLocationAddressId] = useState('');
  const [companyCode, setCompanyCode] = useState('');
  const [functionalLocationCategory, setFunctionalLocationCategory] = useState('');
  const [parentLocation, setParentLocation] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [altitude, setAltitude] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [sapResult, setSapResult] = useState<{
    ok: boolean;
    httpStatus: number;
    message: string;
    number: string;
    status: string;
    raw: string;
    request: string;
  } | null>(null);

  const formatSapDate = (value: string) => value.replace(/-/g, '');

  const applyLocationToForm = (item: Partial<FunctionalLocation> | Record<string, unknown>) => {
    const source = item as Record<string, unknown>;
    setLocationId(pick(source, ['LocationId', 'FunctionalLocation', 'FUNCLOC', 'TPLNR']) || decodedLocationId);
    setObjectType(pick(source, ['ObjectType', 'TechnicalObjectType', 'EQART']));
    setCategory(pick(source, ['StructureIndicator', 'TPLKZ']));
    setStartFrom(toDateInput(pick(source, ['StartFrom', 'ValidFromDate', 'START_FROM', 'DATAB'])));
    setCostCenter(pick(source, ['CostCenter', 'KOSTL']));
    setMaintenancePlant(pick(source, ['MaintenancePlant', 'SWERK', 'IWERK']));
    setPlanningPlant(pick(source, ['PlanningPlant', 'MaintenancePlanningPlant', 'IWERK']));
    setStorageLocation(pick(source, ['StorageLocation', 'STORT']));
    setPlantSection(pick(source, ['PlantSection', 'BEBER']));
    setLocationAddressId(pick(source, ['LocationAddressId', 'LGWID']));
    setCompanyCode(pick(source, ['CompanyCode', 'BUKRS']));
    setFunctionalLocationCategory(pick(source, ['Category', 'FunctionalLocationCategory', 'FLTYP']));
    setParentLocation(pick(source, ['ParentLocation', 'SuperiorFunctionalLocation', 'ParentFunctionalLocation', 'TPLMA']));
    setDescription(pick(source, ['Description', 'FunctionalLocationName', 'KTX01', 'PLTXT', 'Txtmi']));
    setLatitude(pick(source, ['Latitude']));
    setLongitude(pick(source, ['Longitude']));
    setAltitude(pick(source, ['Altitude']));
  };

  useEffect(() => {
    if (!isEditMode) return;
    if (passedLocation) applyLocationToForm(passedLocation);

    const loadLocation = async () => {
      try {
        const sapLocations = await fetchFunctionalLocationsFromSap();
        const current = sapLocations.find(fl => fl.LocationId === decodedLocationId);
        if (current) applyLocationToForm(current);
      } catch (error) {
        console.warn('Functional location live load failed, using selected row data:', error);
        if (!passedLocation) applyLocationToForm({ LocationId: decodedLocationId });
      }
    };

    loadLocation();
  }, [isEditMode, passedLocation, decodedLocationId]);

  const handleSave = async () => {
    if (!locationId.trim() || !description.trim()) {
      toast.error('Location ID and Description are required');
      return;
    }
    setSaving(true);
    setSapResult(null);
    try {
      const configs = await fetchSapConfigs();
      const config = isEditMode
        ? findChangeFunctionalLocationConfig(configs)
        : findActiveConfig('Create Functional Location', 'POST')
        || findActiveConfig('functional location', 'POST')
        || findActiveConfig('FunctionalLocation', 'POST');
      if (!config) {
        toast.error(isEditMode
          ? 'No active Change Functional Location POST API found. In API Settings, keep the working API Active and name it with Change/Update + Functional Location or FLOC.'
          : 'No active Create Functional Location API configured in API Settings');
        return;
      }
      const templateChange = ((loadWorkingChangeFunctionalLocationTemplate()?.CHANGE || {}) as Record<string, unknown>);
      const payload = isEditMode
        ? normalizeChangeFunctionalLocationPayload({
            CHANGE: {
              ...templateChange,
              FUNCLOC: locationId,
              EQART: objectType,
              START_FROM: startFrom,
              IWERK: maintenancePlant,
              KTX01: description,
              SWERK: planningPlant,
              STORT: storageLocation,
              BEBER: plantSection,
              LGWID: locationAddressId,
              KOSTL: costCenter,
              BUKRS: companyCode,
              TPLKZ: category,
              FLTYP: functionalLocationCategory,
              TPLMA: parentLocation,
            },
          })
        : {
            TPLNR: locationId,
            EQART: objectType,
            START_FROM: formatSapDate(startFrom),
            IWERK: maintenancePlant,
            KTX01: description,
            SWERK: planningPlant,
            STORT: storageLocation,
            BEBER: plantSection,
            LGWID: locationAddressId,
            KOSTL: costCenter,
            BUKRS: companyCode,
            TPLKZ: category,
            FLTYP: functionalLocationCategory,
            TPLMA: parentLocation,
          };
      const result = isEditMode
        ? await callChangeFunctionalLocation(config, payload)
        : await callCreateFunctionalLocation(config, payload);
      const business = isEditMode
        ? getSapFunctionalLocationChangeBusinessResult(result.body)
        : getCreateFunctionalLocationBusinessResult(result.body);

      let parsedItem: Record<string, unknown> = {};
      try {
        const parsed = JSON.parse(result.body);
        parsedItem = (Array.isArray(parsed) ? parsed[0] : parsed) || {};
      } catch {
        parsedItem = {};
      }
      const ok = result.status >= 200 && result.status < 300 && !business.failed;
      setSapResult({
        ok,
        httpStatus: result.status,
        message: String(parsedItem.MSGTXT ?? business.message ?? '').trim(),
        number: String(parsedItem.NUMBER ?? '').trim(),
        status: String(parsedItem.STATUS ?? '').trim(),
        raw: result.body,
        request: JSON.stringify(payload, null, 2),
      });

      if (ok) {
        if (isEditMode) localStorage.setItem(CHANGE_FUNCTIONAL_LOCATION_TEMPLATE_KEY, JSON.stringify(payload));
        toast.success(business.message || `Function Location ${locationId} ${isEditMode ? 'updated' : 'created'} successfully`);
      } else {
        toast.error(business.message || `${isEditMode ? 'Update' : 'Create'} failed — ${result.status}`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : `${isEditMode ? 'Change' : 'Create'} Functional Location failed`;
      setSapResult({ ok: false, httpStatus: 0, message, number: '', status: '', raw: '', request: '' });
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const fetchCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        if (position.coords.altitude !== null) {
          setAltitude(position.coords.altitude.toFixed(2));
        }
        setGeoLoading(false);
        toast.success('GPS coordinates captured');
      },
      (error) => {
        setGeoLoading(false);
        toast.error(`Location error: ${error.message}`);
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title={isEditMode ? 'Change Functional Location' : 'Create Functional Location'} description={isEditMode ? 'Update functional location master data in SAP' : 'Add a new location to the hierarchy'}>
        <Button onClick={handleSave} disabled={saving} className="gradient-primary border-0 text-white">{saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />} Save</Button>
        <Button variant="outline" onClick={() => navigate('/functional-locations')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      {sapResult && (
        <Card className={`glass-card border-l-4 ${sapResult.ok ? 'border-l-emerald-500' : 'border-l-destructive'}`}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="text-base">SAP Response</CardTitle>
              <div className="flex items-center gap-2">
                {sapResult.ok && (
                  <Button variant="outline" size="sm" className="text-xs" onClick={() => navigate('/functional-locations')}>Back to list</Button>
                )}
                <Button variant="ghost" size="sm" className="text-xs" onClick={() => setSapResult(null)}>Dismiss</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className={`text-sm font-medium ${sapResult.ok ? 'text-emerald-600' : 'text-destructive'}`}>
              {sapResult.message || (sapResult.ok ? 'Request completed' : 'Request failed')}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div><p className="text-[10px] uppercase tracking-wider text-muted-foreground">HTTP Status</p><p className="text-sm font-mono">{sapResult.httpStatus || '-'}</p></div>
              <div><p className="text-[10px] uppercase tracking-wider text-muted-foreground">NUMBER</p><p className="text-sm font-mono">{sapResult.number || '-'}</p></div>
              <div><p className="text-[10px] uppercase tracking-wider text-muted-foreground">STATUS</p><p className="text-sm font-mono">{sapResult.status || '-'}</p></div>
            </div>
            {sapResult.request && (
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Request payload</p>
                <pre className="text-[11px] font-mono bg-muted/50 border border-border rounded-lg p-3 overflow-auto max-h-56 whitespace-pre-wrap break-all">{sapResult.request}</pre>
              </div>
            )}
            {sapResult.raw && (
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Raw response</p>
                <pre className="text-[11px] font-mono bg-muted/50 border border-border rounded-lg p-3 overflow-auto max-h-56 whitespace-pre-wrap break-all">{sapResult.raw}</pre>
              </div>
            )}
          </CardContent>
        </Card>
      )}
      <Card className="glass-card"><CardHeader><CardTitle className="text-base">Location Details</CardTitle></CardHeader><CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Functional Location Label (TPLNR)</Label><Input placeholder="SIPL-1231" value={locationId} onChange={e => setLocationId(e.target.value)} disabled={isEditMode} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Type of Technical Object (EQART)</Label><Input placeholder="AC" value={objectType} onChange={e => setObjectType(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Structure Indicator (TPLKZ)</Label><Input placeholder="REEL" value={category} onChange={e => setCategory(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Start-up Date (START_FROM)</Label><Input type="date" value={startFrom} onChange={e => setStartFrom(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Cost Center (KOSTL)</Label><Input placeholder="Cost center" value={costCenter} onChange={e => setCostCenter(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Maintenance Planning Plant (IWERK)</Label><Input placeholder="3750" value={maintenancePlant} onChange={e => setMaintenancePlant(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Maintenance Plant (SWERK)</Label><Input placeholder="3750" value={planningPlant} onChange={e => setPlanningPlant(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Asset Location (STORT)</Label><Input placeholder="Asset location" value={storageLocation} onChange={e => setStorageLocation(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Plant Section (BEBER)</Label><Input placeholder="Plant section" value={plantSection} onChange={e => setPlantSection(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Work Center (LGWID)</Label><Input placeholder="MECH-01" value={locationAddressId} onChange={e => setLocationAddressId(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Company Code (BUKRS)</Label><Input placeholder="3116" value={companyCode} onChange={e => setCompanyCode(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Functional Location Category (FLTYP)</Label><Input placeholder="M" value={functionalLocationCategory} onChange={e => setFunctionalLocationCategory(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Superior Functional Location (TPLMA)</Label><Input placeholder="Parent location" value={parentLocation} onChange={e => setParentLocation(e.target.value)} /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Description (KTX01)</Label><Textarea placeholder="Description of technical object" rows={2} value={description} onChange={e => setDescription(e.target.value)} /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Notes</Label><Textarea placeholder="Notes" rows={2} /></div>
          <div className="space-y-1.5"><Label className="text-xs">File Attachment</Label>
            <div className="flex items-center gap-2 p-3 border border-dashed rounded-lg text-muted-foreground"><Upload className="h-4 w-4" /><span className="text-xs">Upload files</span></div>
          </div>
        </div>
      </CardContent></Card>

      {/* Geo Location */}
      <Card className="glass-card">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" /> Geo Location
            </CardTitle>
            <Button variant="outline" size="sm" className="text-xs" onClick={fetchCurrentLocation} disabled={geoLoading}>
              <LocateFixed className={`h-3.5 w-3.5 mr-1 ${geoLoading ? 'animate-spin' : ''}`} />
              {geoLoading ? 'Detecting...' : 'Use Current Location'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Latitude</Label>
              <Input placeholder="e.g. 25.276987" value={latitude} onChange={e => setLatitude(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Longitude</Label>
              <Input placeholder="e.g. 55.296249" value={longitude} onChange={e => setLongitude(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Altitude (m)</Label>
              <Input placeholder="e.g. 12.50" value={altitude} onChange={e => setAltitude(e.target.value)} />
            </div>
          </div>
          {latitude && longitude && (
            <div className="mt-4 p-3 rounded-lg bg-muted/50 border border-border">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Map Preview</p>
              <a
                href={`https://www.google.com/maps?q=${latitude},${longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                <MapPin className="h-3 w-3" />
                Open in Google Maps ({latitude}, {longitude})
              </a>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
export default CreateFunctionalLocation;

import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Save, X, QrCode, Download, Printer, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';
import { findActiveConfig, callSapViaProxy } from '@/lib/sapConfig';
import { callChangeEquipment, normalizeChangeEquipmentPayload } from '@/lib/sapEquipmentChange';
import { callCreateEquipment, normalizeCreateEquipmentPayload } from '@/lib/sapEquipmentCreate';
import { fetchFunctionalLocationF4Options, type SapF4Option } from '@/lib/sapFunctionalLocationF4';
import type { Equipment } from '@/types/sap';

const pick = (obj: Record<string, unknown>, keys: string[]): string => {
  for (const key of keys) {
    const value = obj?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') return String(value);
  }
  return '';
};

const mapEquipmentToForm = (item: Partial<Equipment> | Record<string, unknown>) => ({
  equipmentNumber: pick(item as Record<string, unknown>, ['EquipmentNumber', 'EQUNR', 'Equipment']),
  category: pick(item as Record<string, unknown>, ['Category', 'EQTYP']),
  objectType: pick(item as Record<string, unknown>, ['ObjectType', 'EQART']) || '9500',
  startUpDate: pick(item as Record<string, unknown>, ['StartUpDate', 'INBDT', 'START_FROM']),
  acquisitionValue: pick(item as Record<string, unknown>, ['AcquisitionValue', 'ANSWT', 'ACQUISVAL']),
  acquisitionDate: pick(item as Record<string, unknown>, ['AcquisitionDate', 'ANSDT']),
  modelNumber: pick(item as Record<string, unknown>, ['ModelNumber', 'TYPBZ']),
  serialNumber: pick(item as Record<string, unknown>, ['SerialNumber', 'SERGE']),
  maintenancePlant: pick(item as Record<string, unknown>, ['MaintenancePlant', 'SWERK', 'PLANT']) || '1710',
  planningPlant: pick(item as Record<string, unknown>, ['PlanningPlant', 'IWERK']) || '1710',
  storageLocation: pick(item as Record<string, unknown>, ['StorageLocation', 'STORT', 'PMLOC']),
  abcIndicator: pick(item as Record<string, unknown>, ['AbcIndicator', 'ABCKZ', 'ABCINDIC']),
  sortField: pick(item as Record<string, unknown>, ['SortField', 'EQFNR', 'SORTFIELD']),
  businessArea: pick(item as Record<string, unknown>, ['BusinessArea', 'GSBER']),
  asset: pick(item as Record<string, unknown>, ['Asset', 'ANLNR']),
  plannerGroup: pick(item as Record<string, unknown>, ['PlannerGroup', 'INGRP', 'PLANGROUP']),
  catalogProfile: pick(item as Record<string, unknown>, ['CatalogProfile', 'RBNR', 'CATPROFILE']),
  superiorEquipment: pick(item as Record<string, unknown>, ['SuperiorEquipment', 'HEQUI']),
  position: pick(item as Record<string, unknown>, ['Position', 'HEQNR', 'POSNR']),
  technicalIdentNumber: pick(item as Record<string, unknown>, ['TechnicalIdentNumber', 'TIDNR']),
  superiorFunctionalLocation: pick(item as Record<string, unknown>, ['SuperiorFunctionalLocation', 'TPLMA']),
  workCentre: pick(item as Record<string, unknown>, ['WorkCenter', 'WorkCentre', 'LGWID', 'ARBPL']),
  functionalLocation: pick(item as Record<string, unknown>, ['FunctionalLocation', 'TPLNR']) || 'PLAN-04',
  status: pick(item as Record<string, unknown>, ['Status', 'STTXT', 'STATUS']) || 'AVLB',
  manufacturer: pick(item as Record<string, unknown>, ['Manufacturer', 'HERST']),
  manufacturingYear: pick(item as Record<string, unknown>, ['ManufacturingYear', 'BAUJJ', 'CONSTYEAR']) || '2014',
  manufacturingMonth: pick(item as Record<string, unknown>, ['ManufacturingMonth', 'BAUMM']) || '11',
  manufacturingDate: pick(item as Record<string, unknown>, ['ManufacturingDate', 'HERLD', 'INBDT']),
  warrantyStartDate: pick(item as Record<string, unknown>, ['WarrantyStartDate', 'WARRANTY_START']),
  warrantyEndDate: pick(item as Record<string, unknown>, ['WarrantyEndDate', 'WARRANTY_END', 'WARRANTY', 'GWLEN']),
  costCentre: pick(item as Record<string, unknown>, ['CostCenter', 'CostCentre', 'KOSTL']) || '0017101701',
  companyCode: pick(item as Record<string, unknown>, ['CompanyCode', 'BUKRS']) || pick(item as Record<string, unknown>, ['MaintenancePlant', 'SWERK', 'PLANT']) || '1710',
  equipmentFile: pick(item as Record<string, unknown>, ['EquipmentFile', 'ZEQ_FILE']),
  equipmentPath: pick(item as Record<string, unknown>, ['EquipmentPath', 'ZEQ_PATH']),
  description: pick(item as Record<string, unknown>, ['Description', 'KTX01', 'EQKTX', 'SHORTTEXT', 'ShortText']) || 'TEST',
});


const CreateEquipment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { equipmentNumber } = useParams();
  const isEditMode = Boolean(equipmentNumber);
  const qrRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const [loadingEquipment, setLoadingEquipment] = useState(isEditMode);
  const [objectTypeOptions, setObjectTypeOptions] = useState<SapF4Option[]>([]);
  const [objectTypeOptionsLoading, setObjectTypeOptionsLoading] = useState(true);
  const [objectTypeOptionsError, setObjectTypeOptionsError] = useState('');
  const [maintenancePlantOptions, setMaintenancePlantOptions] = useState<SapF4Option[]>([]);
  const [maintenancePlantOptionsLoading, setMaintenancePlantOptionsLoading] = useState(true);
  const [maintenancePlantOptionsError, setMaintenancePlantOptionsError] = useState('');
  const [planningPlantOptions, setPlanningPlantOptions] = useState<SapF4Option[]>([]);
  const [planningPlantOptionsLoading, setPlanningPlantOptionsLoading] = useState(true);
  const [planningPlantOptionsError, setPlanningPlantOptionsError] = useState('');
  const [abcIndicatorOptions, setAbcIndicatorOptions] = useState<SapF4Option[]>([]);
  const [abcIndicatorOptionsLoading, setAbcIndicatorOptionsLoading] = useState(true);
  const [abcIndicatorOptionsError, setAbcIndicatorOptionsError] = useState('');
  const [costCentreOptions, setCostCentreOptions] = useState<SapF4Option[]>([]);
  const [costCentreOptionsLoading, setCostCentreOptionsLoading] = useState(true);
  const [costCentreOptionsError, setCostCentreOptionsError] = useState('');
  const [plannerGroupOptions, setPlannerGroupOptions] = useState<SapF4Option[]>([]);
  const [plannerGroupOptionsLoading, setPlannerGroupOptionsLoading] = useState(true);
  const [plannerGroupOptionsError, setPlannerGroupOptionsError] = useState('');
  const [companyCodeOptions, setCompanyCodeOptions] = useState<SapF4Option[]>([]);
  const [companyCodeOptionsLoading, setCompanyCodeOptionsLoading] = useState(true);
  const [companyCodeOptionsError, setCompanyCodeOptionsError] = useState('');
  const [catalogProfileOptions, setCatalogProfileOptions] = useState<SapF4Option[]>([]);
  const [catalogProfileOptionsLoading, setCatalogProfileOptionsLoading] = useState(true);
  const [catalogProfileOptionsError, setCatalogProfileOptionsError] = useState('');

  const passedEquipment = (location.state as { equipment?: Equipment } | null)?.equipment;

  const [form, setForm] = useState({
    equipmentNumber: '',
    category: '',
    objectType: '9500',
    startUpDate: '',
    acquisitionValue: '',
    acquisitionDate: '',
    modelNumber: '',
    serialNumber: '',
    maintenancePlant: '1710',
    planningPlant: '1710',
    storageLocation: '',
    abcIndicator: '',
    sortField: '',
    businessArea: '',
    asset: '',
    plannerGroup: '',
    catalogProfile: '',
    superiorEquipment: '',
    position: '',
    technicalIdentNumber: '',
    superiorFunctionalLocation: '',
    workCentre: '',
    functionalLocation: 'PLAN-04',
    status: 'AVLB',
    manufacturer: '',
    manufacturingYear: '2014',
    manufacturingMonth: '11',
    manufacturingDate: '',
    warrantyStartDate: '',
    warrantyEndDate: '',
    costCentre: '0017101701',
    companyCode: '1710',
    equipmentFile: '',
    equipmentPath: '',
    description: 'TEST',
  });


  const sapEquipmentNumber = useMemo(() => decodeURIComponent(equipmentNumber || form.equipmentNumber || ''), [equipmentNumber, form.equipmentNumber]);

  const update = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  const loadObjectTypeOptions = useCallback(async () => {
    setObjectTypeOptionsLoading(true);
    setObjectTypeOptionsError('');
    try {
      setObjectTypeOptions(await fetchFunctionalLocationF4Options('eqart'));
    } catch (error) {
      setObjectTypeOptionsError(error instanceof Error ? error.message : 'Unable to load EQART values');
    } finally {
      setObjectTypeOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadObjectTypeOptions();
  }, [loadObjectTypeOptions]);

  const displayedObjectTypeOptions = useMemo(() => {
    if (!form.objectType || objectTypeOptions.some(option => option.value === form.objectType)) return objectTypeOptions;
    return [{ value: form.objectType, text: '' }, ...objectTypeOptions];
  }, [form.objectType, objectTypeOptions]);

  const loadMaintenancePlantOptions = useCallback(async () => {
    setMaintenancePlantOptionsLoading(true);
    setMaintenancePlantOptionsError('');
    try {
      setMaintenancePlantOptions(await fetchFunctionalLocationF4Options('swerk'));
    } catch (error) {
      setMaintenancePlantOptionsError(error instanceof Error ? error.message : 'Unable to load SWERK values');
    } finally {
      setMaintenancePlantOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMaintenancePlantOptions();
  }, [loadMaintenancePlantOptions]);

  const displayedMaintenancePlantOptions = useMemo(() => {
    if (!form.maintenancePlant || maintenancePlantOptions.some(option => option.value === form.maintenancePlant)) return maintenancePlantOptions;
    return [{ value: form.maintenancePlant, text: '' }, ...maintenancePlantOptions];
  }, [form.maintenancePlant, maintenancePlantOptions]);

  const loadPlanningPlantOptions = useCallback(async () => {
    setPlanningPlantOptionsLoading(true);
    setPlanningPlantOptionsError('');
    try {
      setPlanningPlantOptions(await fetchFunctionalLocationF4Options('iwerk'));
    } catch (error) {
      setPlanningPlantOptionsError(error instanceof Error ? error.message : 'Unable to load IWERK values');
    } finally {
      setPlanningPlantOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlanningPlantOptions();
  }, [loadPlanningPlantOptions]);

  const displayedPlanningPlantOptions = useMemo(() => {
    if (!form.planningPlant || planningPlantOptions.some(option => option.value === form.planningPlant)) return planningPlantOptions;
    return [{ value: form.planningPlant, text: '' }, ...planningPlantOptions];
  }, [form.planningPlant, planningPlantOptions]);

  const loadAbcIndicatorOptions = useCallback(async () => {
    setAbcIndicatorOptionsLoading(true);
    setAbcIndicatorOptionsError('');
    try {
      setAbcIndicatorOptions(await fetchFunctionalLocationF4Options('abckz'));
    } catch (error) {
      setAbcIndicatorOptionsError(error instanceof Error ? error.message : 'Unable to load ABCKZ values');
    } finally {
      setAbcIndicatorOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAbcIndicatorOptions();
  }, [loadAbcIndicatorOptions]);

  const displayedAbcIndicatorOptions = useMemo(() => {
    if (!form.abcIndicator || abcIndicatorOptions.some(option => option.value === form.abcIndicator)) return abcIndicatorOptions;
    return [{ value: form.abcIndicator, text: '' }, ...abcIndicatorOptions];
  }, [form.abcIndicator, abcIndicatorOptions]);

  const loadCostCentreOptions = useCallback(async () => {
    setCostCentreOptionsLoading(true);
    setCostCentreOptionsError('');
    try {
      setCostCentreOptions(await fetchFunctionalLocationF4Options('kostl'));
    } catch (error) {
      setCostCentreOptionsError(error instanceof Error ? error.message : 'Unable to load KOSTL values');
    } finally {
      setCostCentreOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCostCentreOptions();
  }, [loadCostCentreOptions]);

  const displayedCostCentreOptions = useMemo(() => {
    if (!form.costCentre || costCentreOptions.some(option => option.value === form.costCentre)) return costCentreOptions;
    return [{ value: form.costCentre, text: '' }, ...costCentreOptions];
  }, [form.costCentre, costCentreOptions]);

  const loadPlannerGroupOptions = useCallback(async () => {
    setPlannerGroupOptionsLoading(true);
    setPlannerGroupOptionsError('');
    try {
      setPlannerGroupOptions(await fetchFunctionalLocationF4Options('ingrp'));
    } catch (error) {
      setPlannerGroupOptionsError(error instanceof Error ? error.message : 'Unable to load INGRP values');
    } finally {
      setPlannerGroupOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlannerGroupOptions();
  }, [loadPlannerGroupOptions]);

  const displayedPlannerGroupOptions = useMemo(() => {
    if (!form.plannerGroup || plannerGroupOptions.some(option => option.value === form.plannerGroup)) return plannerGroupOptions;
    return [{ value: form.plannerGroup, text: '' }, ...plannerGroupOptions];
  }, [form.plannerGroup, plannerGroupOptions]);

  const loadCompanyCodeOptions = useCallback(async () => {
    setCompanyCodeOptionsLoading(true);
    setCompanyCodeOptionsError('');
    try {
      setCompanyCodeOptions(await fetchFunctionalLocationF4Options('bukrs'));
    } catch (error) {
      setCompanyCodeOptionsError(error instanceof Error ? error.message : 'Unable to load BUKRS values');
    } finally {
      setCompanyCodeOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCompanyCodeOptions();
  }, [loadCompanyCodeOptions]);

  const displayedCompanyCodeOptions = useMemo(() => {
    if (!form.companyCode || companyCodeOptions.some(option => option.value === form.companyCode)) return companyCodeOptions;
    return [{ value: form.companyCode, text: '' }, ...companyCodeOptions];
  }, [form.companyCode, companyCodeOptions]);

  const loadCatalogProfileOptions = useCallback(async () => {
    setCatalogProfileOptionsLoading(true);
    setCatalogProfileOptionsError('');
    try {
      setCatalogProfileOptions(await fetchFunctionalLocationF4Options('rbnr'));
    } catch (error) {
      setCatalogProfileOptionsError(error instanceof Error ? error.message : 'Unable to load RBNR values');
    } finally {
      setCatalogProfileOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalogProfileOptions();
  }, [loadCatalogProfileOptions]);

  const displayedCatalogProfileOptions = useMemo(() => {
    if (!form.catalogProfile || catalogProfileOptions.some(option => option.value === form.catalogProfile)) return catalogProfileOptions;
    return [{ value: form.catalogProfile, text: '' }, ...catalogProfileOptions];
  }, [form.catalogProfile, catalogProfileOptions]);

  useEffect(() => {
    if (!isEditMode) return;
    if (passedEquipment) setForm(mapEquipmentToForm(passedEquipment));

    const loadEquipment = async () => {
      const getConfig =
        findActiveConfig('Get Equipment', 'GET') ||
        findActiveConfig('equipment', 'GET') ||
        findActiveConfig('equi', 'GET') ||
        findActiveConfig('equnr', 'GET');
      if (!getConfig) {
        setLoadingEquipment(false);
        return;
      }

      try {
        const res = await callSapViaProxy(getConfig);
        const parsed = JSON.parse(res.body);
        const list = Array.isArray(parsed)
          ? parsed
          : parsed?.d?.results || parsed?.results || parsed?.data || parsed?.ITEMS || [parsed?.d || parsed];
        const current = (Array.isArray(list) ? list : []).find((item: Record<string, unknown>) => {
          const id = pick(item, ['EquipmentNumber', 'EQUNR', 'Equipment']);
          return id.replace(/^0+/, '') === sapEquipmentNumber.replace(/^0+/, '');
        });
        if (current) setForm(mapEquipmentToForm(current));
      } catch (err) {
        console.warn('Equipment live load failed, using selected row data:', err);
      } finally {
        setLoadingEquipment(false);
      }
    };

    loadEquipment();
  }, [isEditMode, passedEquipment, sapEquipmentNumber]);

  const qrData = JSON.stringify({
    eq: form.equipmentNumber,
    fl: form.functionalLocation,
    plant: form.maintenancePlant,
  });

  const hasQrData = form.equipmentNumber && form.functionalLocation && form.maintenancePlant;

  const handleSave = async () => {
    if (!form.description) { toast.error('Description (KTX01) is required'); return; }
    if (!form.maintenancePlant) { toast.error('Maintenance Plant (SWERK) is required'); return; }

    if (loadingEquipment) { toast.error('Equipment data is still loading. Please wait and save again.'); return; }

    const postConfig = isEditMode
      ? findActiveConfig('Change Equipment', 'PUT') ||
        findActiveConfig('change euipment', 'PUT') ||
        findActiveConfig('Update Equipment', 'PUT') ||
        findActiveConfig('Change Equipment', 'POST') ||
        findActiveConfig('change euipment', 'POST') ||
        findActiveConfig('Update Equipment', 'POST') ||
        findActiveConfig('equipment', 'PUT') ||
        findActiveConfig('equnr', 'PUT') ||
        findActiveConfig('equi', 'PUT') ||
        findActiveConfig('equipment', 'POST') ||
        findActiveConfig('equnr', 'POST') ||
        findActiveConfig('equi', 'POST')
      : findActiveConfig('Create Equipment', 'POST') ||
      findActiveConfig('equipment', 'POST') ||
      findActiveConfig('equnr', 'POST') ||
      findActiveConfig('equi', 'POST');
    if (!postConfig) {
      toast.error(`No active "${isEditMode ? 'Change' : 'Create'} Equipment" POST API configured. Open SAP Integration and add an Active POST config whose name or endpoint contains "equipment".`);
      return;
    }

    if (!isEditMode) {
      const createPayload = normalizeCreateEquipmentPayload({
        EQART: form.objectType,
        KTX01: form.description,
        EQTYP: form.category,
        START_FROM: form.startUpDate,
        WARRANTY_START: form.warrantyStartDate,
        WARRANTY_END: form.warrantyEndDate,
        ACQDATE: form.acquisitionDate,
        ACQUISVAL: form.acquisitionValue,
        HERST: form.manufacturer,
        MANMODEL: form.modelNumber,
        MANSERNO: form.serialNumber,
        BAUJJ: form.manufacturingYear,
        BAUMM: form.manufacturingMonth,
        SWERK: form.maintenancePlant,
        STORT: form.storageLocation,
        ABCINDIC: form.abcIndicator,
        SORTFIELD: form.sortField,
        COMP_CODE: form.companyCode,
        KOSTL: form.costCentre,
        IWERK: form.planningPlant,
        PLANGROUP: form.plannerGroup,
        CATPROFILE: form.catalogProfile,
        ASSET_NO: form.asset,
        TPLNR: form.functionalLocation,
        READ_SUPEQ: form.superiorEquipment,
        INST_POS: form.position,
      });

      setSaving(true);
      try {
        const res = await callCreateEquipment(postConfig as any, createPayload);
        console.log('🛠 Create Equipment response:', res);

        if (res.status < 200 || res.status >= 300) {
          let errMsg = `SAP Error (${res.status})`;
          try {
            const parsed = JSON.parse(res.body);
            errMsg = parsed?.error?.message?.value || parsed?.error?.message || parsed?.MSGTXT || res.body || errMsg;
          } catch {
            errMsg = res.body || errMsg;
          }
          toast.error(errMsg);
          return;
        }

        const business = res.business;
        if (business.failed || !business.success) {
          toast.error(business.message || `SAP returned MSG_TYPE=${business.msgType || 'unknown'}`);
          return;
        }

        if (business.equipmentNumber) update('equipmentNumber', business.equipmentNumber);
        toast.success(business.message || `Equipment ${business.equipmentNumber} created successfully`);
        setTimeout(() => navigate('/equipment'), 1000);
      } catch (err) {
        console.error('Create Equipment failed:', err);
        toast.error(err instanceof Error ? err.message : 'Failed to create equipment');
      } finally {
        setSaving(false);
      }
      return;
    }

    const payload = normalizeChangeEquipmentPayload({
      CHANGE: {
        EQUNR: sapEquipmentNumber || form.equipmentNumber,
        EQTYP: form.category,
        KTX01: form.description,
        EQART: form.objectType,
        START_FROM: form.startUpDate,
        ACQDATE: form.acquisitionDate,
        ACQUISVAL: form.acquisitionValue,
        HERST: form.manufacturer,
        MANMODEL: form.modelNumber,
        MANSERNO: form.serialNumber,
        BAUJJ: form.manufacturingYear,
        BAUMM: form.manufacturingMonth,
        WARRANTY_START: form.warrantyStartDate,
        WARRANTY_END: form.warrantyEndDate,
        SWERK: form.maintenancePlant,
        STORT: form.storageLocation,
        ABCINDIC: form.abcIndicator,
        SORTFIELD: form.sortField,
        COMP_CODE: form.companyCode,
        ASSET_NO: form.asset,
        LGWID: form.workCentre,
        KOSTL: form.costCentre,
        IWERK: form.planningPlant,
        TPLNR: form.functionalLocation,
        PLANGROUP: form.plannerGroup,
        CATPROFILE: form.catalogProfile,
        READ_SUPEQ: form.superiorEquipment,
        TECHID: form.technicalIdentNumber,
        INST_POS: form.position,
      },
    });

    setSaving(true);
    try {
      const res = await callChangeEquipment(postConfig as any, payload);
      console.log('🛠 Change Equipment response:', res);

      if (res.status < 200 || res.status >= 300) {
        let errMsg = `SAP Error (${res.status})`;
        try {
          const parsed = JSON.parse(res.body);
          errMsg = parsed?.error?.message?.value || parsed?.error?.message || parsed?.MSGTXT || res.body || errMsg;
        } catch {
          errMsg = res.body || errMsg;
        }
        toast.error(errMsg);
        return;
      }

      const business = res.business;
      if (business.failed || !business.success) {
        toast.error(business.message || `SAP returned MSG_TYPE=${business.msgType || 'unknown'}`);
        return;
      }

      if (business.equipmentNumber) update('equipmentNumber', business.equipmentNumber);
      toast.success(business.message || `Equipment ${business.equipmentNumber || sapEquipmentNumber} updated successfully`);
      setTimeout(() => navigate('/equipment'), 1000);
    } catch (err) {
      console.error('Change Equipment failed:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to update equipment');
    } finally {
      setSaving(false);
    }
  };

  const downloadQR = () => {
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
      a.download = `QR-${form.equipmentNumber || 'equipment'}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
      toast.success('QR Code downloaded');
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  const printQR = () => {
    if (!qrRef.current) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html><head><title>QR - ${form.equipmentNumber}</title>
      <style>body{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;font-family:sans-serif;margin:0}
      .label{margin-top:12px;font-size:14px;font-weight:600}.sub{font-size:11px;color:#666;margin-top:4px}</style></head>
      <body>${qrRef.current.innerHTML}
      <div class="label">${form.equipmentNumber}</div>
      <div class="sub">${form.functionalLocation} | Plant ${form.maintenancePlant}</div>
      <script>setTimeout(()=>{window.print();window.close()},500)</script></body></html>
    `);
  };

  return (
    <div className="space-y-6">
      <PageHeader title={isEditMode ? 'Change Equipment' : 'Create Equipment'} description={isEditMode ? 'Update equipment master data in SAP' : 'Register new equipment in the system'}>
        <Button onClick={handleSave} disabled={saving || loadingEquipment} className="gradient-primary border-0 text-white">
          {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
          {saving ? 'Saving...' : loadingEquipment ? 'Loading...' : 'Save'}
        </Button>
        <Button variant="outline" onClick={() => navigate('/equipment')} disabled={saving}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-2">
          <Card className="glass-card">
            <CardHeader><CardTitle className="text-base">Equipment Details</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Equipment Number</Label>
                  <Input placeholder="Auto-generated by SAP" value={form.equipmentNumber} onChange={e => update('equipmentNumber', e.target.value)} disabled={isEditMode} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Description (KTX01) *</Label>
                  <Input placeholder="Equipment description" value={form.description} onChange={e => update('description', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Equipment Category (EQTYP)</Label>
                  <Input placeholder="Equipment Category" value={form.category} onChange={e => update('category', e.target.value)} />

                </div>
                <div className="space-y-1.5"><Label className="text-xs">Object Type (EQART)</Label>
                  <Select value={form.objectType} onValueChange={value => update('objectType', value)} disabled={objectTypeOptionsLoading}>
                    <SelectTrigger>
                      <SelectValue placeholder={objectTypeOptionsLoading ? 'Loading values...' : 'Select object type'} />
                    </SelectTrigger>
                    <SelectContent>
                      {displayedObjectTypeOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.text ? `${option.value} - ${option.text}` : option.value}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {objectTypeOptionsError && (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-destructive">{objectTypeOptionsError}</p>
                      <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadObjectTypeOptions}>
                        Retry
                      </Button>
                    </div>
                  )}
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Start-up Date (INBDT)</Label>
                  <Input type="date" value={form.startUpDate} onChange={e => update('startUpDate', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Acquisition Value (ANSWT)</Label>
                  <Input placeholder="Acquisition Value" value={form.acquisitionValue} onChange={e => update('acquisitionValue', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Acquisition Date (ANSDT)</Label>
                  <Input type="date" value={form.acquisitionDate} onChange={e => update('acquisitionDate', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Manufacturer (HERST)</Label>
                  <Input placeholder="Manufacturer" value={form.manufacturer} onChange={e => update('manufacturer', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Model Number (TYPBZ)</Label>
                  <Input placeholder="Model Number" value={form.modelNumber} onChange={e => update('modelNumber', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Manufact. Serial Number (SERGE)</Label>
                  <Input placeholder="Serial Number" value={form.serialNumber} onChange={e => update('serialNumber', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Construction Year (BAUJJ)</Label>
                  <Input placeholder="e.g. 2014" value={form.manufacturingYear} onChange={e => update('manufacturingYear', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Maintenance Plant (SWERK) *</Label>
                  <Select value={form.maintenancePlant} onValueChange={value => update('maintenancePlant', value)} disabled={maintenancePlantOptionsLoading}>
                    <SelectTrigger>
                      <SelectValue placeholder={maintenancePlantOptionsLoading ? 'Loading values...' : 'Select maintenance plant'} />
                    </SelectTrigger>
                    <SelectContent>
                      {displayedMaintenancePlantOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.text ? `${option.value} - ${option.text}` : option.value}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {maintenancePlantOptionsError && (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-destructive">{maintenancePlantOptionsError}</p>
                      <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadMaintenancePlantOptions}>
                        Retry
                      </Button>
                    </div>
                  )}
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Location (STORT)</Label>
                  <Input placeholder="Location" value={form.storageLocation} onChange={e => update('storageLocation', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">ABC Indicator (ABCKZ)</Label>
                  <Select value={form.abcIndicator} onValueChange={value => update('abcIndicator', value)} disabled={abcIndicatorOptionsLoading}>
                    <SelectTrigger>
                      <SelectValue placeholder={abcIndicatorOptionsLoading ? 'Loading values...' : 'Select ABC indicator'} />
                    </SelectTrigger>
                    <SelectContent>
                      {displayedAbcIndicatorOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.text ? `${option.value} - ${option.text}` : option.value}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {abcIndicatorOptionsError && (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-destructive">{abcIndicatorOptionsError}</p>
                      <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadAbcIndicatorOptions}>
                        Retry
                      </Button>
                    </div>
                  )}
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Sort Field (EQFNR)</Label>
                  <Input placeholder="Sort Field" value={form.sortField} onChange={e => update('sortField', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Company Code (BUKRS)</Label>
                  <Select value={form.companyCode} onValueChange={value => update('companyCode', value)} disabled={companyCodeOptionsLoading}>
                    <SelectTrigger>
                      <SelectValue placeholder={companyCodeOptionsLoading ? 'Loading values...' : 'Select company code'} />
                    </SelectTrigger>
                    <SelectContent>
                      {displayedCompanyCodeOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.text ? `${option.value} - ${option.text}` : option.value}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {companyCodeOptionsError && (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-destructive">{companyCodeOptionsError}</p>
                      <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadCompanyCodeOptions}>
                        Retry
                      </Button>
                    </div>
                  )}
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Business Area (GSBER)</Label>
                  <Input placeholder="Business Area" value={form.businessArea} onChange={e => update('businessArea', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Cost Center (KOSTL)</Label>
                  <Select value={form.costCentre} onValueChange={value => update('costCentre', value)} disabled={costCentreOptionsLoading}>
                    <SelectTrigger>
                      <SelectValue placeholder={costCentreOptionsLoading ? 'Loading values...' : 'Select cost center'} />
                    </SelectTrigger>
                    <SelectContent>
                      {displayedCostCentreOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.text ? `${option.value} - ${option.text}` : option.value}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {costCentreOptionsError && (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-destructive">{costCentreOptionsError}</p>
                      <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadCostCentreOptions}>
                        Retry
                      </Button>
                    </div>
                  )}
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Asset (ANLNR)</Label>
                  <Input placeholder="Asset" value={form.asset} onChange={e => update('asset', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Planning Plant (IWERK)</Label>
                  <Select value={form.planningPlant} onValueChange={value => update('planningPlant', value)} disabled={planningPlantOptionsLoading}>
                    <SelectTrigger>
                      <SelectValue placeholder={planningPlantOptionsLoading ? 'Loading values...' : 'Select planning plant'} />
                    </SelectTrigger>
                    <SelectContent>
                      {displayedPlanningPlantOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.text ? `${option.value} - ${option.text}` : option.value}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {planningPlantOptionsError && (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-destructive">{planningPlantOptionsError}</p>
                      <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadPlanningPlantOptions}>
                        Retry
                      </Button>
                    </div>
                  )}
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Planner Group (INGRP)</Label>
                  <Select value={form.plannerGroup} onValueChange={value => update('plannerGroup', value)} disabled={plannerGroupOptionsLoading}>
                    <SelectTrigger>
                      <SelectValue placeholder={plannerGroupOptionsLoading ? 'Loading values...' : 'Select planner group'} />
                    </SelectTrigger>
                    <SelectContent>
                      {displayedPlannerGroupOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.text ? `${option.value} - ${option.text}` : option.value}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {plannerGroupOptionsError && (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-destructive">{plannerGroupOptionsError}</p>
                      <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadPlannerGroupOptions}>
                        Retry
                      </Button>
                    </div>
                  )}
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Main Work Center (LGWID)</Label>
                  <Input placeholder="Main Work Center" value={form.workCentre} onChange={e => update('workCentre', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Catalog Profile (RBNR)</Label>
                  <Select value={form.catalogProfile || undefined} onValueChange={value => update('catalogProfile', value)} disabled={catalogProfileOptionsLoading}>
                    <SelectTrigger>
                      <SelectValue placeholder={catalogProfileOptionsLoading ? 'Loading values...' : 'Select catalog profile'} />
                    </SelectTrigger>
                    <SelectContent>
                      {displayedCatalogProfileOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.text ? `${option.value} - ${option.text}` : option.value}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {catalogProfileOptionsError && (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-destructive">{catalogProfileOptionsError}</p>
                      <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadCatalogProfileOptions}>
                        Retry
                      </Button>
                    </div>
                  )}
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Functional Location (TPLNR) *</Label>
                  <Input placeholder="e.g. PLAN-04" value={form.functionalLocation} onChange={e => update('functionalLocation', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Superior Equipment (HEQUI)</Label>
                  <Input placeholder="Superior Equipment" value={form.superiorEquipment} onChange={e => update('superiorEquipment', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Position (HEQNR)</Label>
                  <Input placeholder="Position" value={form.position} onChange={e => update('position', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Technical Ident. Number (TIDNR)</Label>
                  <Input placeholder="Technical Ident. Number" value={form.technicalIdentNumber} onChange={e => update('technicalIdentNumber', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Superior FunctLocation (TPLMA)</Label>
                  <Input placeholder="Superior FunctLocation" value={form.superiorFunctionalLocation} onChange={e => update('superiorFunctionalLocation', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Status</Label>
                  <Select value={form.status} onValueChange={v => update('status', v)}>
                    <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AVLB">AVLB</SelectItem>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="INACTIVE">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Manufacturing Month (BAUMM)</Label>
                  <Input placeholder="e.g. 11" value={form.manufacturingMonth} onChange={e => update('manufacturingMonth', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Manufacturing Date</Label>
                  <Input type="date" value={form.manufacturingDate} onChange={e => update('manufacturingDate', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Warranty Start Date (WARRANTY_START)</Label>
                  <Input type="date" value={form.warrantyStartDate} onChange={e => update('warrantyStartDate', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Warranty End Date (WARRANTY_END)</Label>
                  <Input type="date" value={form.warrantyEndDate} onChange={e => update('warrantyEndDate', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Equipment File (ZEQ_FILE)</Label>
                  <Input placeholder="Equipment File" value={form.equipmentFile} onChange={e => update('equipmentFile', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Equipment Path (ZEQ_PATH)</Label>
                  <Input placeholder="Equipment Path" value={form.equipmentPath} onChange={e => update('equipmentPath', e.target.value)} />
                </div>
              </div>

            </CardContent>
          </Card>
        </div>

        {/* QR Code Panel */}
        <div>
          <Card className="glass-card sticky top-6">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <QrCode className="h-4 w-4 text-primary" /> Equipment QR Code
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              {hasQrData ? (
                <>
                  <div ref={qrRef} className="p-4 bg-white rounded-xl shadow-sm border border-border">
                    <QRCodeSVG
                      value={qrData}
                      size={180}
                      level="H"
                      includeMargin
                    />
                  </div>
                  <div className="text-center space-y-1">
                    <p className="text-sm font-bold text-foreground">{form.equipmentNumber}</p>
                    <p className="text-[10px] text-muted-foreground">{form.functionalLocation} | Plant {form.maintenancePlant}</p>
                  </div>
                  <p className="text-[10px] text-muted-foreground text-center">
                    Scan this QR code to quickly create notifications for this equipment.
                  </p>
                  <div className="flex gap-2 w-full">
                    <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={downloadQR}>
                      <Download className="h-3 w-3 mr-1" /> Download
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={printQR}>
                      <Printer className="h-3 w-3 mr-1" /> Print
                    </Button>
                  </div>
                </>
              ) : (
                <div className="text-center py-8 space-y-2">
                  <QrCode className="h-12 w-12 text-muted-foreground/30 mx-auto" />
                  <p className="text-xs text-muted-foreground">
                    Fill in <span className="font-semibold">Equipment Number</span>, <span className="font-semibold">Functional Location</span>, and <span className="font-semibold">Plant</span> to generate QR code.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CreateEquipment;

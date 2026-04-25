import { useEffect, useMemo, useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Save, X, QrCode, Download, Printer, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';
import { findActiveConfig, callSapViaProxy } from '@/lib/sapConfig';
import { CHANGE_EQUIPMENT_SAMPLE_PAYLOAD, callChangeEquipment, getSapEquipmentBusinessResult, normalizeChangeEquipmentPayload } from '@/lib/sapEquipmentChange';
import type { Equipment } from '@/types/sap';

const CHANGE_EQUIPMENT_TEMPLATE_KEY = 'sap_change_equipment_working_payload';

const pick = (obj: Record<string, unknown>, keys: string[]): string => {
  for (const key of keys) {
    const value = obj?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') return String(value);
  }
  return '';
};

const mapEquipmentToForm = (item: Partial<Equipment> | Record<string, unknown>) => ({
  equipmentNumber: pick(item as Record<string, unknown>, ['EquipmentNumber', 'EQUNR', 'Equipment']),
  category: pick(item as Record<string, unknown>, ['Category', 'EQTYP']) || 'M',
  objectType: pick(item as Record<string, unknown>, ['ObjectType', 'EQART']) || '9500',
  maintenancePlant: pick(item as Record<string, unknown>, ['MaintenancePlant', 'SWERK', 'PLANT']) || '1710',
  planningPlant: pick(item as Record<string, unknown>, ['PlanningPlant', 'IWERK']) || '1710',
  storageLocation: pick(item as Record<string, unknown>, ['StorageLocation', 'STORT', 'PMLOC']),
  workCentre: pick(item as Record<string, unknown>, ['WorkCenter', 'WorkCentre', 'LGWID', 'ARBPL']),
  functionalLocation: pick(item as Record<string, unknown>, ['FunctionalLocation', 'TPLNR']) || 'PLAN-04',
  status: pick(item as Record<string, unknown>, ['Status', 'STTXT', 'STATUS']) || 'AVLB',
  manufacturer: pick(item as Record<string, unknown>, ['Manufacturer', 'HERST']),
  manufacturingYear: pick(item as Record<string, unknown>, ['ManufacturingYear', 'BAUJJ']) || '2014',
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

const loadWorkingChangeEquipmentTemplate = () => {
  try {
    const raw = localStorage.getItem(CHANGE_EQUIPMENT_TEMPLATE_KEY);
    return raw ? normalizeChangeEquipmentPayload(JSON.parse(raw)) : normalizeChangeEquipmentPayload(CHANGE_EQUIPMENT_SAMPLE_PAYLOAD);
  } catch {
    return normalizeChangeEquipmentPayload(CHANGE_EQUIPMENT_SAMPLE_PAYLOAD);
  }
};

const CreateEquipment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { equipmentNumber } = useParams();
  const isEditMode = Boolean(equipmentNumber);
  const qrRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const [loadingEquipment, setLoadingEquipment] = useState(isEditMode);

  const passedEquipment = (location.state as { equipment?: Equipment } | null)?.equipment;

  const [form, setForm] = useState({
    equipmentNumber: '',
    category: 'M',
    objectType: '9500',
    maintenancePlant: '1710',
    planningPlant: '1710',
    storageLocation: '',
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
    if (!form.functionalLocation) { toast.error('Functional Location (TPLNR) is required'); return; }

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

    const templateChange = ((loadWorkingChangeEquipmentTemplate()?.CHANGE || {}) as Record<string, unknown>);
    const payload = isEditMode
      ? normalizeChangeEquipmentPayload({
          CHANGE: {
            ...templateChange,
            STTXT: form.status,
            EQUNR: sapEquipmentNumber,
            EQTYP: form.category,
            EQART: form.objectType,
            IWERK: form.planningPlant,
            KTX01: form.description,
            HERST: form.manufacturer,
            BAUJJ: form.manufacturingYear,
            BAUMM: form.manufacturingMonth,
            WARRANTY_START: form.warrantyStartDate,
            WARRANTY_END: form.warrantyEndDate,
            SWERK: form.maintenancePlant,
            STORT: form.storageLocation,
            LGWID: form.workCentre,
            KOSTL: form.costCentre,
            ZEQ_FILE: form.equipmentFile,
            ZEQ_PATH: form.equipmentPath,
          },
        })
      : {
          EQTYP: form.category,
          KTX01: form.description,
          EQART: form.objectType,
          HERST: form.manufacturer,
          WARRANTY: form.warrantyEndDate,
          SWERK: form.maintenancePlant,
          STORT: form.storageLocation,
          LGWID: form.workCentre,
          KOSTL: form.costCentre,
          IWERK: form.planningPlant,
          TPLNR: form.functionalLocation,
        };

    setSaving(true);
    try {
      // Pre-fetch CSRF token via GET
      let csrfToken: string | undefined;
      const getConfig = findActiveConfig(isEditMode ? 'Change Equipment' : 'Create Equipment', 'GET') || findActiveConfig('equipment', 'GET');
      if (getConfig) {
        try {
          const csrfRes = await callSapViaProxy({ ...getConfig, method: 'GET' });
          const tokenHeader = csrfRes.headers?.['x-csrf-token'] || csrfRes.headers?.['X-CSRF-Token'];
          if (tokenHeader && tokenHeader.toLowerCase() !== 'required') {
            csrfToken = tokenHeader;
          }
        } catch (e) {
          console.warn('CSRF pre-fetch failed, continuing without token', e);
        }
      }

      const cfgWithToken = csrfToken ? { ...postConfig, _csrfToken: csrfToken } : postConfig;
      const res = isEditMode
        ? await callChangeEquipment(postConfig as any, payload)
        : await callSapViaProxy(cfgWithToken as any, payload);

      console.log(`🛠 ${isEditMode ? 'Change' : 'Create'} Equipment response:`, res);

      if (res.status >= 200 && res.status < 300) {
        let createdEq = form.equipmentNumber;
        let msgTxt = '';
        let statusFlag = '';
        try {
          const parsed = JSON.parse(res.body);
          // Response can be: [{MSGTXT,NUMBER,STATUS}], {MSGTXT,...}, {d:{...}}, {d:{results:[...]}}
          const item = Array.isArray(parsed)
            ? parsed[0]
            : parsed?.d?.results?.[0] || parsed?.d || parsed;
          msgTxt = item?.MSGTXT || '';
          statusFlag = String(item?.STATUS || '').toUpperCase();
          const numberField = item?.NUMBER || item?.EQUNR || '';
          if (numberField) {
            createdEq = numberField;
          } else {
            const match = msgTxt.match(/Equipment\s+(\d+)/i);
            if (match) createdEq = match[1];
          }
        } catch {
          // non-JSON body — fall through
        }

        const business = getSapEquipmentBusinessResult(res.body);
        if (business.failed || (statusFlag && statusFlag !== 'TRUE' && statusFlag !== 'S')) {
          toast.error(msgTxt || `SAP returned STATUS=${statusFlag}`);
          return;
        }

        if (createdEq) update('equipmentNumber', createdEq);
        toast.success(business.message || msgTxt || `Equipment ${createdEq || sapEquipmentNumber || ''} ${isEditMode ? 'updated' : 'created'} successfully`);
        setTimeout(() => navigate('/equipment'), 1000);
      } else {
        let errMsg = `SAP Error (${res.status})`;
        try {
          const parsed = JSON.parse(res.body);
          errMsg = parsed?.error?.message?.value || parsed?.error?.message || parsed?.MSGTXT || res.body || errMsg;
        } catch {
          errMsg = res.body || errMsg;
        }
        toast.error(errMsg);
      }
    } catch (err) {
      console.error(`${isEditMode ? 'Change' : 'Create'} Equipment failed:`, err);
      toast.error(err instanceof Error ? err.message : `Failed to ${isEditMode ? 'update' : 'create'} equipment`);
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
                <div className="space-y-1.5"><Label className="text-xs">Category (EQTYP)</Label>
                  <Select value={form.category} onValueChange={v => update('category', v)}>
                    <SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="M">M - Machine</SelectItem>
                      <SelectItem value="E">E - Electrical</SelectItem>
                      <SelectItem value="I">I - Instrument</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Object Type (EQART)</Label>
                  <Input placeholder="Object Type" value={form.objectType} onChange={e => update('objectType', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Maintenance Plant (SWERK) *</Label>
                  <Input placeholder="e.g. 1710" value={form.maintenancePlant} onChange={e => update('maintenancePlant', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Planning Plant (IWERK)</Label>
                  <Input placeholder="e.g. 1710" value={form.planningPlant} onChange={e => update('planningPlant', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Storage Location (STORT)</Label>
                  <Input placeholder="Storage Location" value={form.storageLocation} onChange={e => update('storageLocation', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Work Centre (LGWID)</Label>
                  <Input placeholder="Work Centre" value={form.workCentre} onChange={e => update('workCentre', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Functional Location (TPLNR) *</Label>
                  <Input placeholder="e.g. PLAN-04" value={form.functionalLocation} onChange={e => update('functionalLocation', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Status</Label>
                  <Select value={form.status} onValueChange={v => update('status', v)}>
                    <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="INACTIVE">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Manufacturer (HERST)</Label>
                  <Input placeholder="Manufacturer" value={form.manufacturer} onChange={e => update('manufacturer', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Manufacturing Year (BAUJJ)</Label>
                  <Input placeholder="e.g. 2014" value={form.manufacturingYear} onChange={e => update('manufacturingYear', e.target.value)} />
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
                <div className="space-y-1.5"><Label className="text-xs">Cost Centre (KOSTL)</Label>
                  <Input placeholder="Cost Centre" value={form.costCentre} onChange={e => update('costCentre', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Company Code (BUKRS)</Label>
                  <Input placeholder="Company Code" value={form.companyCode} onChange={e => update('companyCode', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Equipment File (ZEQ_FILE)</Label>
                  <Input placeholder="Equipment File" value={form.equipmentFile} onChange={e => update('equipmentFile', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Equipment Path (ZEQ_PATH)</Label>
                  <Input placeholder="Equipment Path" value={form.equipmentPath} onChange={e => update('equipmentPath', e.target.value)} />
                </div>
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Description (KTX01) *</Label>
                  <Textarea placeholder="Equipment description" rows={3} value={form.description} onChange={e => update('description', e.target.value)} />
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

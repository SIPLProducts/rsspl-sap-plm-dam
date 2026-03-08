import { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { Save, X, QrCode, Download, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';

const CreateEquipment = () => {
  const navigate = useNavigate();
  const qrRef = useRef<HTMLDivElement>(null);

  const [form, setForm] = useState({
    equipmentNumber: '',
    category: '',
    objectType: '',
    maintenancePlant: '',
    planningPlant: '',
    storageLocation: '',
    workCentre: '',
    functionalLocation: '',
    status: '',
    manufacturer: '',
    manufacturingDate: '',
    warrantyEndDate: '',
    costCentre: '',
    description: '',
  });

  const update = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  const qrData = JSON.stringify({
    eq: form.equipmentNumber,
    fl: form.functionalLocation,
    plant: form.maintenancePlant,
  });

  const hasQrData = form.equipmentNumber && form.functionalLocation && form.maintenancePlant;

  const handleSave = () => {
    if (!form.equipmentNumber) {
      toast.error('Equipment Number is required');
      return;
    }
    toast.success('Equipment created successfully (mock)');
    navigate('/equipment');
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
      <PageHeader title="Create Equipment" description="Register new equipment in the system">
        <Button onClick={handleSave} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/equipment')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-2">
          <Card className="glass-card">
            <CardHeader><CardTitle className="text-base">Equipment Details</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Equipment Number *</Label>
                  <Input placeholder="e.g. EQ-NEW-001" value={form.equipmentNumber} onChange={e => update('equipmentNumber', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Category</Label>
                  <Select value={form.category} onValueChange={v => update('category', v)}>
                    <SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="M">M - Machine</SelectItem>
                      <SelectItem value="E">E - Electrical</SelectItem>
                      <SelectItem value="I">I - Instrument</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Object Type</Label>
                  <Input placeholder="Object Type" value={form.objectType} onChange={e => update('objectType', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Maintenance Plant *</Label>
                  <Select value={form.maintenancePlant} onValueChange={v => update('maintenancePlant', v)}>
                    <SelectTrigger><SelectValue placeholder="Plant" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1000">1000</SelectItem>
                      <SelectItem value="2000">2000</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Planning Plant</Label>
                  <Select value={form.planningPlant} onValueChange={v => update('planningPlant', v)}>
                    <SelectTrigger><SelectValue placeholder="Plant" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1000">1000</SelectItem>
                      <SelectItem value="2000">2000</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Storage Location</Label>
                  <Input placeholder="Storage Location" value={form.storageLocation} onChange={e => update('storageLocation', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Work Centre</Label>
                  <Input placeholder="Work Centre" value={form.workCentre} onChange={e => update('workCentre', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Functional Location *</Label>
                  <Input placeholder="e.g. FL-PROD-L1-001" value={form.functionalLocation} onChange={e => update('functionalLocation', e.target.value)} />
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
                <div className="space-y-1.5"><Label className="text-xs">Manufacturer</Label>
                  <Input placeholder="Manufacturer" value={form.manufacturer} onChange={e => update('manufacturer', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Manufacturing Date</Label>
                  <Input type="date" value={form.manufacturingDate} onChange={e => update('manufacturingDate', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Warranty End Date</Label>
                  <Input type="date" value={form.warrantyEndDate} onChange={e => update('warrantyEndDate', e.target.value)} />
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Cost Centre</Label>
                  <Input placeholder="Cost Centre" value={form.costCentre} onChange={e => update('costCentre', e.target.value)} />
                </div>
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Description</Label>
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

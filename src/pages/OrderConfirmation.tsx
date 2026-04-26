import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { Save, X } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import { findActiveConfig } from '@/lib/sapConfig';
import { ORDER_CONFIRMATION_SAMPLE_PAYLOAD, callOrderConfirmation, formatOrderConfirmationSuccessMessage, getSapOrderConfirmationBusinessResult, normalizeOrderConfirmationPayload } from '@/lib/sapOrderConfirmation';

const ORDER_CONFIRMATION_TEMPLATE_KEY = 'sap_order_confirmation_working_payload';

const loadWorkingOrderConfirmationTemplate = () => {
  try {
    const raw = localStorage.getItem(ORDER_CONFIRMATION_TEMPLATE_KEY);
    return raw ? normalizeOrderConfirmationPayload(JSON.parse(raw)) : normalizeOrderConfirmationPayload(ORDER_CONFIRMATION_SAMPLE_PAYLOAD);
  } catch {
    return normalizeOrderConfirmationPayload(ORDER_CONFIRMATION_SAMPLE_PAYLOAD);
  }
};

type OrderConfirmationForm = typeof ORDER_CONFIRMATION_SAMPLE_PAYLOAD;

const OrderConfirmation = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState<OrderConfirmationForm>(() => loadWorkingOrderConfirmationTemplate() as OrderConfirmationForm);
  const [saving, setSaving] = useState(false);

  const updateForm = <K extends keyof OrderConfirmationForm>(key: K, value: OrderConfirmationForm[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const handleFinalConfirmationChange = (checked: boolean) => {
    setForm(prev => ({
      ...prev,
      AUERU: checked ? 'X' : '',
      OFMNW_2: checked ? '' : prev.OFMNW_2,
    }));
  };

  const handleConfirm = async () => {
    if (saving) return;
    const postConfig =
      findActiveConfig('Order Confirmation', 'POST') ||
      findActiveConfig('Create Order Confirmation', 'POST') ||
      findActiveConfig('Confirm Order', 'POST') ||
      findActiveConfig('confirmation', 'POST');

    if (!postConfig) {
      toast.error('No active "Order Confirmation" API configured. Open API Settings and add an Active POST config named Order Confirmation.');
      return;
    }

    const payload = normalizeOrderConfirmationPayload(form);
    setSaving(true);
    try {
      const result = await callOrderConfirmation(postConfig as any, payload);
      const business = getSapOrderConfirmationBusinessResult(result.body);
      if (result.status >= 200 && result.status < 300 && !business.failed) {
        localStorage.setItem(ORDER_CONFIRMATION_TEMPLATE_KEY, JSON.stringify(payload));
        toast.success(formatOrderConfirmationSuccessMessage(result.body, payload));
        navigate('/work-orders');
      } else {
        toast.error(business.message || `SAP Error (${result.status})`);
      }
    } catch (err) {
      console.error('Order Confirmation failed:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to save confirmation');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Order Confirmation" description="Confirm completed work order operations">
        <Button onClick={handleConfirm} disabled={saving} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> {saving ? 'Saving...' : 'Confirm'}</Button>
        <Button variant="outline" onClick={() => navigate('/work-orders')} disabled={saving}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Confirmation Details</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5"><Label className="text-xs">Order Number</Label><Input placeholder="Order Number" value={form.AUFNRD} onChange={e => updateForm('AUFNRD', e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Confirmation Number</Label><Input placeholder="Confirmation Number" value={form.RUECK} onChange={e => updateForm('RUECK', e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Operation</Label><Input placeholder="Operation Number" value={form.VORNR} onChange={e => updateForm('VORNR', e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Actual Start Date</Label><Input type="date" value={form.ISDD} onChange={e => updateForm('ISDD', e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Actual End Date</Label><Input type="date" value={form.IEDD} onChange={e => updateForm('IEDD', e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Actual Work Hours</Label><Input type="number" placeholder="Hours" value={form.OFMNW_2} disabled={form.AUERU === 'X'} onChange={e => updateForm('OFMNW_2', e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Work Unit</Label><Input placeholder="H" value={form.OFMNU} onChange={e => updateForm('OFMNU', e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Duration Unit</Label><Input placeholder="H" value={form.IDAUE} onChange={e => updateForm('IDAUE', e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Confirmation Text</Label><Input placeholder="Confirmation text" value={form.LTXA1} onChange={e => updateForm('LTXA1', e.target.value)} /></div>
            <div className="flex items-center gap-3 pt-6">
              <Switch id="final" checked={form.AUERU === 'X'} onCheckedChange={handleFinalConfirmationChange} />
              <Label htmlFor="final" className="text-xs">Final Confirmation</Label>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default OrderConfirmation;

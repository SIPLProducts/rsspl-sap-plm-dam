import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { Loader2, Search, Save, X } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import { findActiveConfig } from '@/lib/sapConfig';
import { ORDER_CONFIRMATION_SAMPLE_PAYLOAD, buildOrderConfirmationPayload, callOrderConfirmation, callOrderConfirmationDetails, formatOrderConfirmationSuccessMessage, getSapOrderConfirmationBusinessResult, normalizeOrderConfirmationPayload } from '@/lib/sapOrderConfirmation';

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
type OrderDetails = Record<string, any>;

const OrderConfirmation = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState<OrderConfirmationForm>(() => loadWorkingOrderConfirmationTemplate() as OrderConfirmationForm);
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [fetchingDetails, setFetchingDetails] = useState(false);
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

  const handleFetchDetails = async () => {
    if (fetchingDetails) return;
    const displayConfig =
      findActiveConfig('Order Confirmation Display', 'POST') ||
      findActiveConfig('Order Details', 'POST') ||
      findActiveConfig('Fetch Order', 'POST') ||
      findActiveConfig('Display Order', 'POST') ||
      findActiveConfig('Display Order Confirmation') ||
      findActiveConfig('Order Confirmation Display') ||
      findActiveConfig('Order Details');

    if (!displayConfig) {
      toast.error('No active "Order Confirmation Display" API configured. Open API Settings and add an Active POST config for order details.');
      return;
    }

    setFetchingDetails(true);
    try {
      const result = await callOrderConfirmationDetails(displayConfig as any, { ORDER: form.AUFNRD });
      const details = result.orderDetails as OrderDetails;
      if (result.status >= 200 && result.status < 300 && details && typeof details === 'object') {
        const firstOperation = Array.isArray(details.OPERATIONS) ? details.OPERATIONS[0] : undefined;
        setOrderDetails(details);
        setForm(prev => ({
          ...prev,
          AUFNRD: String(details.AUFNR || prev.AUFNRD || ''),
          VORNR: String(firstOperation?.ACTIVITY || prev.VORNR || ''),
          PLANT: String(firstOperation?.WERKS || details.IWERK || prev.PLANT || ''),
          WORK_CNTR: String(firstOperation?.ARBPL || details.VAPLZ || prev.WORK_CNTR || ''),
          ACT_WORK: Number(firstOperation?.WORKHOURS ?? prev.ACT_WORK ?? 0),
          UN_WORK: String(firstOperation?.ARBEH || prev.UN_WORK || 'HR'),
          OFMNU: String(firstOperation?.ARBEH || prev.OFMNU || 'H'),
          LTXA1: String(firstOperation?.LTXA1 || prev.LTXA1 || ''),
        }));
        toast.success(`Order ${details.AUFNR || form.AUFNRD} details loaded`);
      } else {
        const message = String(result.body || '').replace(/^"|"$/g, '');
        toast.error(/data is not available/i.test(message) ? 'No order details found. Please check the order number and Display Order Confirmation API method/payload.' : message || `SAP Error (${result.status})`);
      }
    } catch (err) {
      console.error('Order details fetch failed:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to fetch order details');
    } finally {
      setFetchingDetails(false);
    }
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

    const payload = buildOrderConfirmationPayload(postConfig, form);
    setSaving(true);
    try {
      const result = await callOrderConfirmation(postConfig as any, payload);
      const business = getSapOrderConfirmationBusinessResult(result.body);
      if (result.status >= 200 && result.status < 300 && !business.failed) {
        localStorage.setItem(ORDER_CONFIRMATION_TEMPLATE_KEY, JSON.stringify(payload));
        const details = [business.status && `Status: ${business.status}`, business.number && `Number: ${business.number}`].filter(Boolean).join(' • ');
        toast.success(formatOrderConfirmationSuccessMessage(result.body, payload), details ? { description: details } : undefined);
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
        <Button variant="outline" onClick={handleFetchDetails} disabled={fetchingDetails || saving}><Search className="h-4 w-4 mr-1" /> {fetchingDetails ? 'Fetching...' : 'Fetch Details'}</Button>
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
            <div className="space-y-1.5"><Label className="text-xs">Actual Work Hours</Label><Input type="number" placeholder="Hours" value={form.ACT_WORK} disabled={form.AUERU === 'X'} onChange={e => updateForm('ACT_WORK', Number(e.target.value))} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Work Unit</Label><Input placeholder="H" value={form.UN_WORK} onChange={e => updateForm('UN_WORK', e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Duration Unit</Label><Input placeholder="H" value={form.OFMNU} onChange={e => updateForm('OFMNU', e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Confirmation Text</Label><Input placeholder="Confirmation text" value={form.LTXA1} onChange={e => updateForm('LTXA1', e.target.value)} /></div>
            <div className="flex items-center gap-3 pt-6">
              <Switch id="final" checked={form.AUERU === 'X'} onCheckedChange={handleFinalConfirmationChange} />
              <Label htmlFor="final" className="text-xs">Final Confirmation</Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {orderDetails && (
        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Order Details Display</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              {[['Order', orderDetails.AUFNR], ['Type', orderDetails.AUART], ['Functional Location', orderDetails.TPLNR], ['Planner Group', orderDetails.INGPR], ['Plant', orderDetails.IWERK], ['Work Center', orderDetails.VAPLZ], ['Maint. Activity', orderDetails.ILART], ['Activity Type', orderDetails.LARNT]].map(([label, value]) => (
                <div key={label} className="rounded-md border border-border p-3">
                  <div className="text-xs text-muted-foreground">{label}</div>
                  <div className="font-medium truncate">{String(value || '-')}</div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Operations</h3>
              <div className="overflow-x-auto rounded-md border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40"><tr><th className="p-2 text-left">Activity</th><th className="p-2 text-left">Work Center</th><th className="p-2 text-left">Plant</th><th className="p-2 text-left">Text</th><th className="p-2 text-left">Work Hours</th><th className="p-2 text-left">Unit</th></tr></thead>
                  <tbody>{(orderDetails.OPERATIONS || []).map((op: any, index: number) => <tr key={`${op.ACTIVITY}-${index}`} className="border-t border-border"><td className="p-2">{op.ACTIVITY}</td><td className="p-2">{op.ARBPL}</td><td className="p-2">{op.WERKS}</td><td className="p-2">{op.LTXA1}</td><td className="p-2">{op.WORKHOURS}</td><td className="p-2">{op.ARBEH}</td></tr>)}</tbody>
                </table>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Components</h3>
              <div className="overflow-x-auto rounded-md border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40"><tr><th className="p-2 text-left">Item</th><th className="p-2 text-left">Material</th><th className="p-2 text-left">Storage</th><th className="p-2 text-left">Quantity</th><th className="p-2 text-left">Product Type</th><th className="p-2 text-left">Item Cat</th></tr></thead>
                  <tbody>{(orderDetails.COMPONENTS || []).map((item: any, index: number) => <tr key={`${item.ITEMNO}-${index}`} className="border-t border-border"><td className="p-2">{item.ITEMNO}</td><td className="p-2">{item.MATNR}</td><td className="p-2">{item.LGORT}</td><td className="p-2">{item.MENGE}</td><td className="p-2">{item.PRODUCTTYPE}</td><td className="p-2">{item.ITEM_CAT}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default OrderConfirmation;

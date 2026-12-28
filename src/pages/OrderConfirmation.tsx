import { useAppBack } from '@/hooks/useAppBack';
import { orderConfirmationStatus } from '@/lib/orderConfirmationStatus';
import { buildMassCreatePayload, parseMassCreateResponse, pickMassCreateConfig } from '@/lib/orderConfirmationMassCreate';
import { callSapViaProxy } from '@/lib/sapConfig';
import { buildLineColumns, formatLineCell, READ_ONLY_LINE_KEYS, lineDateToInput, inputToLineDate } from '@/lib/orderConfirmationLines';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { groupOrderConfirmationFields, UNIT_PARTNER } from '@/lib/orderConfirmationLayout';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { Search, Save, X, FileText } from 'lucide-react';
import OrderConfirmationActualDataDialog from '@/components/order-confirmation/OrderConfirmationActualDataDialog';
import OrderConfirmationTimeInput, { EDITABLE_CONFIRMATION_TIME_KEYS, confirmationStampValues } from '@/components/order-confirmation/OrderConfirmationTimeInput';
import { toast } from 'sonner';
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { buildRequestBody, fetchSapConfigs, findActiveConfig, loadSapConfigs, type SapApiConfig, type SapFieldMapping } from '@/lib/sapConfig';
import { ORDER_CONFIRMATION_SAMPLE_PAYLOAD, buildOrderConfirmationPayload, callOrderConfirmation, callOrderConfirmationDetails, callOrderConfirmationMassFetch, mapMassFetchRowToForm, pickMassFetchConfig, formatOrderConfirmationSuccessMessage, getSapOrderConfirmationBusinessResult, normalizeOrderConfirmationPayload } from '@/lib/sapOrderConfirmation';
import { showOrderConfirmationResponseAlert } from '@/lib/orderConfirmationResponseAlert';

const ORDER_CONFIRMATION_TEMPLATE_KEY = 'sap_order_confirmation_working_payload';

const findCreateConfig = () =>
  findActiveConfig('Create Order Confirmation', 'POST') ||
  findActiveConfig('Confirm Order', 'POST') ||
  findActiveConfig('/dam/iw41/confirmation', 'POST') ||
  findActiveConfig('Order Confirmation', 'POST');

const loadWorkingOrderConfirmationTemplate = (config?: SapApiConfig) => {
  try {
    const raw = localStorage.getItem(ORDER_CONFIRMATION_TEMPLATE_KEY);
    const configured = buildRequestBody(config || {}) || ORDER_CONFIRMATION_SAMPLE_PAYLOAD;
    return asOrderConfirmationForm(normalizeOrderConfirmationPayload(raw ? { ...configured, ...JSON.parse(raw) } : configured));
  } catch {
    return asOrderConfirmationForm(normalizeOrderConfirmationPayload(ORDER_CONFIRMATION_SAMPLE_PAYLOAD));
  }
};

type OrderConfirmationForm = Record<string, string | number>;
type OrderDetails = Record<string, any>;

const asOrderConfirmationForm = (value: Record<string, unknown>): OrderConfirmationForm =>
  Object.fromEntries(
    Object.entries(value).map(([key, fieldValue]) => [key, typeof fieldValue === 'number' ? fieldValue : String(fieldValue ?? '')]),
  );

const indicatorFields = new Set(['AUERU', 'LEKNW', 'AUSOR']);
const dateFields = new Set(['POSTG_DATE', 'ISDD', 'IEDD']);
const timeFields = new Set(['ISDZ', 'IEDZ']);

export const getConfiguredOrderConfirmationFields = (config?: Pick<SapApiConfig, 'fields'>): SapFieldMapping[] =>
  (config?.fields || []).filter(field => Boolean(field.sapParameter?.trim()) && field.sapParameter.trim().toUpperCase() !== 'ZUSER_ID');

const toDateInputValue = (value: unknown) => {
  const compact = String(value ?? '').replace(/-/g, '');
  return /^\d{8}$/.test(compact) ? `${compact.slice(0, 4)}-${compact.slice(4, 6)}-${compact.slice(6, 8)}` : String(value ?? '');
};

const OrderConfirmation = () => {
  const navigate = useNavigate();
  const returnToPrevious = useAppBack('/work-orders');
  const [createConfig, setCreateConfig] = useState<SapApiConfig | undefined>(() => findCreateConfig());
  const configuredFields = getConfiguredOrderConfirmationFields(createConfig);
  const [form, setForm] = useState<OrderConfirmationForm>(() => loadWorkingOrderConfirmationTemplate(createConfig));
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [fetchingDetails, setFetchingDetails] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stage, setStage] = useState<'start' | 'lines'>('start');

  useEffect(() => {
    let cancelled = false;
    fetchSapConfigs().then(() => {
      if (cancelled) return;
      const syncedConfig = findCreateConfig();
      setCreateConfig(syncedConfig);
      if (syncedConfig) {
        setForm(previous => ({ ...loadWorkingOrderConfirmationTemplate(syncedConfig), ...previous }));
      }
    });
    return () => { cancelled = true; };
  }, []);

  const updateForm = (key: string, value: string | number) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const handleFinalConfirmationChange = (checked: boolean) => {
    setForm(prev => ({
      ...prev,
      AUERU: checked ? 'X' : '',
      OFMNW_2: checked ? '' : prev.OFMNW_2,
    }));
  };

  const handleFetchDetails = async (options: { showSuccess?: boolean } = {}) => {
    const showSuccess = options.showSuccess !== false;
    if (fetchingDetails) return;
    const displayConfig =
      findActiveConfig('Order Confirmation Display', 'POST') ||
      findActiveConfig('Order Details', 'POST') ||
      findActiveConfig('Fetch Order', 'POST') ||
      findActiveConfig('Display Order', 'POST') ||
      findActiveConfig('Display Order Confirmation') ||
      findActiveConfig('Order Confirmation Display') ||
      findActiveConfig('Order Details');

    if (!String(form.AUFNRD ?? '').trim()) {
      toast.error('Enter a Work Order Number');
      return;
    }
    const resetFetchedLines = () => {
      setOrderDetails(null); setSelectedLines(new Set()); setSelectedIndex(null);
      setActualDataOpen(false); setStage('start');
    };
    const massConfig = pickMassFetchConfig(loadSapConfigs());
    if (massConfig) {
      resetFetchedLines();
      setFetchingDetails(true);
      try {
        const result = await callOrderConfirmationMassFetch(massConfig, String(form.AUFNRD));
        const details = result.orderDetails as OrderDetails | null;
        const business = getSapOrderConfirmationBusinessResult(result.body);
        const apiMessage = business.message;
        if (result.isHtml) {
          void showOrderConfirmationResponseAlert({ success: false, message: `SAP returned an error page for order ${form.AUFNRD} (${result.status}). Check the request body in API Settings.` });
        } else if (result.status >= 200 && result.status < 300 && !business.failed && details && details.OPERATIONS?.length) {
          setOrderDetails(details); setSelectedLines(new Set()); setSelectedIndex(null);
          setStage('lines');
          setForm(prev => mapMassFetchRowToForm({ ...prev, AUFNRD: String(details.AUFNR || prev.AUFNRD || '') }, details.OPERATIONS[0]));
          if (showSuccess) void showOrderConfirmationResponseAlert({ success: true, message: apiMessage || `Order ${details.AUFNR || form.AUFNRD} details loaded` });
        } else if (result.status >= 200 && result.status < 300) {
          void showOrderConfirmationResponseAlert({ success: false, message: apiMessage || `No line items found for order ${form.AUFNRD}` });
        } else {
          void showOrderConfirmationResponseAlert({ success: false, message: apiMessage || `SAP Error (${result.status})` });
        }
      } catch (err) {
        console.error('Order mass fetch failed:', err);
        void showOrderConfirmationResponseAlert({ success: false, message: err instanceof Error ? err.message : 'Failed to fetch order details' });
      } finally {
        setFetchingDetails(false);
      }
      return;
    }
    if (!displayConfig) {
      toast.error('No active "Order Confirmation Display" API configured. Open API Settings and add an Active POST config for order details.');
      return;
    }

    resetFetchedLines();
    setFetchingDetails(true);
    try {
      const result = await callOrderConfirmationDetails(displayConfig as any, { ORDER: form.AUFNRD });
      const details = result.orderDetails as OrderDetails;
      const business = getSapOrderConfirmationBusinessResult(result.body);
      const apiMessage = business.message;
      const hasDetails = !business.failed && Array.isArray(details?.OPERATIONS) && details.OPERATIONS.some(row => String(row.ACTIVITY ?? (row as any).OPERATION ?? '').trim() !== '');
      if (result.status >= 200 && result.status < 300 && hasDetails) {
        const firstOperation = Array.isArray(details.OPERATIONS) ? details.OPERATIONS[0] : undefined;
        setOrderDetails(details); setSelectedLines(new Set()); setSelectedIndex(null);
        setStage('lines');
        setForm(prev => ({
          ...prev,
          AUFNRD: String(details.AUFNR || prev.AUFNRD || ''),
          VORNR: String(firstOperation?.ACTIVITY || prev.VORNR || ''),
          ACT_WORK: Number(firstOperation?.WORKHOURS ?? prev.ACT_WORK ?? 0),
          UN_WORK: String(firstOperation?.ARBEH || prev.UN_WORK || 'HR'),
          OFMNU: String(firstOperation?.ARBEH || prev.OFMNU || 'H'),
          LTXA1: String(firstOperation?.LTXA1 || prev.LTXA1 || ''),
        }));
        if (showSuccess) void showOrderConfirmationResponseAlert({ success: true, message: apiMessage || `Order ${details.AUFNR || form.AUFNRD} details loaded` });
      } else {
        const fallback = result.status >= 200 && result.status < 300 ? `No line items found for order ${form.AUFNRD}` : `SAP Error (${result.status})`;
        void showOrderConfirmationResponseAlert({ success: false, message: apiMessage || fallback });
      }
    } catch (err) {
      console.error('Order details fetch failed:', err);
      void showOrderConfirmationResponseAlert({ success: false, message: err instanceof Error ? err.message : 'Failed to fetch order details' });
    } finally {
      setFetchingDetails(false);
    }
  };

  const savingRef = useRef(false);
  const handleSave = async () => {
    if (savingRef.current) return;
    const cfg = pickMassCreateConfig(loadSapConfigs());
    if (!cfg) { toast.error('No active Mass Confirmations API (POST with ACTION "MASS_CREATE") configured in API Settings.'); return; }
    const allLines = Array.isArray(orderDetails?.OPERATIONS) ? orderDetails!.OPERATIONS as any[] : [];
    const order = String(orderDetails?.AUFNR || form.AUFNRD || '');
    if (!order || !allLines.length) { toast.error('Fetch an order with line items first'); return; }
    const lines = allLines.filter((_, i) => selectedLines.has(i));
    if (!lines.length) { toast.error('Select at least one line to save'); return; }
    savingRef.current = true; setSaving(true);
    try {
      const result = await callSapViaProxy({ ...cfg, method: 'POST' } as SapApiConfig, buildMassCreatePayload(cfg.bodyTemplate, order, lines));
      const parsed = parseMassCreateResponse(result.body);
      if (result.status >= 200 && result.status < 300 && parsed.ok) {
        void showOrderConfirmationResponseAlert({ success: true, message: parsed.messages.join('\n') || 'Confirmation saved' });
        void handleFetchDetails({ showSuccess: false });
      } else {
        void showOrderConfirmationResponseAlert({ success: false, message: parsed.messages.join('\n') || `SAP Error (${result.status})` });
      }
    } catch (err) {
      void showOrderConfirmationResponseAlert({ success: false, message: err instanceof Error ? err.message : 'Failed to save confirmation' });
    } finally { savingRef.current = false; setSaving(false); }
  };

  const [selectedLines, setSelectedLines] = useState<Set<number>>(new Set());
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [actualDataOpen, setActualDataOpen] = useState(false);
  const operationCount = Array.isArray(orderDetails?.OPERATIONS) ? orderDetails.OPERATIONS.length : 0;
  const allLinesSelected = operationCount > 0 && selectedLines.size === operationCount;
  const someLinesSelected = selectedLines.size > 0 && !allLinesSelected;
  const toggleAllLines = (checked: boolean) => {
    setSelectedLines(checked ? new Set(Array.from({ length: operationCount }, (_, index) => index)) : new Set());
  };
  const tickedIndexes = [...selectedLines].sort((a, b) => a - b);
  const openActualData = () => { if (tickedIndexes.length === 0) { toast.error('Tick at least one line first'); return; } if (selectedIndex === null || !selectedLines.has(selectedIndex)) setSelectedIndex(tickedIndexes[0]); setActualDataOpen(true); };
  /* Cancellation is disabled on Order Confirmation; the separate Cancel screen remains active.
  const cancellingRef = useRef(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const handleCancelConfirmations = async (confirmed = false) => {
    if (cancellingRef.current || savingRef.current) return;
    const cfg = pickMassCancelConfig(loadSapConfigs());
    if (!cfg) { toast.error('No active Cancel Confirmations API (POST with ACTION "MASS_CANCEL") configured in API Settings.'); return; }
    const ops = Array.isArray(orderDetails?.OPERATIONS) ? orderDetails.OPERATIONS as any[] : [];
    const lines = ops.filter((_, i) => selectedLines.has(i));
    const order = String(orderDetails?.AUFNR || form.AUFNRD || '');
    if (!order || !lines.length) { toast.error('Select at least one line to cancel'); return; }
    if (!confirmed) { setCancelDialogOpen(true); return; }
    setCancelDialogOpen(false);
    cancellingRef.current = true; setSaving(true);
    try {
      const result = await callSapViaProxy({ ...cfg, method: 'POST' } as SapApiConfig, buildMassCancelPayload(cfg.bodyTemplate, order, lines));
      const parsed = parseMassCancelResponse(result.body);
      if (result.status >= 200 && result.status < 300 && parsed.ok) {
        toast.success(parsed.messages.join('\n') || 'Confirmation cancelled');
        setSelectedLines(new Set());
        handleFetchDetails();
      } else {
        toast.error(parsed.messages.join('\n') || `SAP Error (${result.status})`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to cancel confirmation');
    } finally { cancellingRef.current = false; setSaving(false); }
  };
  */

  const handleConfirm = async () => {
    if (saving) return;
    const postConfig = createConfig || findCreateConfig();

    if (!postConfig) {
      toast.error('No active "Order Confirmation" API configured. Open API Settings and add an Active POST config named Order Confirmation.');
      return;
    }

    setSaving(true);
    try {
      const payload = buildOrderConfirmationPayload(postConfig, form);
      const result = await callOrderConfirmation(postConfig as any, payload);
      const business = getSapOrderConfirmationBusinessResult(result.body);
      if (result.status >= 200 && result.status < 300 && !business.failed) {
        localStorage.setItem(ORDER_CONFIRMATION_TEMPLATE_KEY, JSON.stringify(payload));
        void showOrderConfirmationResponseAlert({ success: true, message: formatOrderConfirmationSuccessMessage(result.body, payload) });
        navigate('/work-orders');
      } else {
        void showOrderConfirmationResponseAlert({ success: false, message: business.message || `SAP Error (${result.status})` });
      }
    } catch (err) {
      console.error('Order Confirmation failed:', err);
      void showOrderConfirmationResponseAlert({ success: false, message: err instanceof Error ? err.message : 'Failed to save confirmation' });
    } finally {
      setSaving(false);
    }
  };

  const partnerUnitKeys = new Set(
    Object.entries(UNIT_PARTNER)
      .filter(([valueKey]) => configuredFields.some(f => String(f.sapParameter || '').trim().toUpperCase() === valueKey))
      .map(([, unit]) => unit),
  );
  const groups = groupOrderConfirmationFields(configuredFields);
  const lineColumns = buildLineColumns(Array.isArray(orderDetails?.OPERATIONS) ? orderDetails.OPERATIONS as any : []).filter(c => !['SYSTEM_STATUS', 'REASON', 'GRUND'].includes(c.key));
  const statusAfterKey = (lineColumns.find(c => c.key === 'OPERATION_SHORT_TEXT' || c.key === 'LTXA1') || lineColumns.find(c => c.key === 'OPERATION' || c.key === 'VORNR' || c.key === 'ACTIVITY'))?.key;
  const lineStatusCell = (op: any) => { const st = orderConfirmationStatus(op?.LINE_SYSTEM_STATUS || op?.SYSTEM_STATUS || orderDetails?.SYSTEM_STATUS); return st ? <span className="inline-flex items-center gap-2 px-1"><span className={`h-2.5 w-2.5 rounded-full ${st.tone === 'success' ? 'bg-[hsl(var(--success))]' : 'bg-[hsl(var(--warning))]'}`} /><span className={`font-semibold ${st.tone === 'success' ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--warning))]'}`}>{st.label}</span></span> : null; };
  // Freeze the Select column and every column up to and including Short Text; the rest scroll sideways.
  const frozenLastIndex = lineColumns.findIndex(c => c.key === statusAfterKey);
  const headRefs = useRef<(HTMLTableCellElement | null)[]>([]);
  const [frozenLefts, setFrozenLefts] = useState<number[]>([]);
  useLayoutEffect(() => {
    const measure = () => {
      const lefts: number[] = [];
      let acc = 0;
      for (let i = 0; i <= frozenLastIndex + 1; i++) {
        lefts.push(acc);
        acc += headRefs.current[i]?.offsetWidth || 0;
      }
      setFrozenLefts(prev => (prev.length === lefts.length && prev.every((v, i) => v === lefts[i]) ? prev : lefts));
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    headRefs.current.slice(0, frozenLastIndex + 2).forEach(el => el && ro?.observe(el));
    return () => ro?.disconnect();
  });
  // pos: 0 = Select column, otherwise that line column's index + 1
  const frozenCell = (pos: number, head: boolean, active: boolean) => {
    if (pos > frozenLastIndex + 1) return { className: '', style: undefined as CSSProperties | undefined };
    const last = pos === frozenLastIndex + 1;
    const shadow = head
      ? (last ? 'shadow-[inset_-1px_0_0_hsl(var(--border))]' : '')
      : (last ? 'shadow-[inset_0_1px_0_hsl(var(--border)),inset_-1px_0_0_hsl(var(--border))]' : 'shadow-[inset_0_1px_0_hsl(var(--border))]');
    // Header cells take their opaque background from the `table thead th.sticky` rule in index.css,
    // which beats the app-wide !important header rule; body cells paint their own base.
    const tint = !head && active
      ? 'linear-gradient(hsl(var(--primary)/0.1),hsl(var(--primary)/0.1))'
      : '';
    return {
      className: `sticky ${head ? 'z-20' : 'z-10'} ${head || active ? '' : 'group-hover:bg-[linear-gradient(hsl(var(--muted)/0.4),hsl(var(--muted)/0.4))]'} ${shadow}`.trim(),
      style: (head
        ? { left: frozenLefts[pos] ?? 0 }
        : { left: frozenLefts[pos] ?? 0, backgroundColor: 'hsl(var(--card))', ...(tint ? { backgroundImage: tint } : {}) }) as CSSProperties,
    };
  };
  const renderGroup = (list: SapFieldMapping[]) =>
    list.filter(f => !partnerUnitKeys.has(String(f.sapParameter || '').trim().toUpperCase())).map(renderConfiguredField);
  const sectionHead = (title: string) => (
    <div className="border-b border-border bg-muted/50 px-4 py-2 text-sm font-semibold">{title}</div>
  );
  const pickOperation = (op: any) => setForm(prev => {
    const next = { ...prev };
    const set = (key: string, value: unknown) => { if (key in prev && value !== undefined && value !== '') next[key] = String(value); };
    set('VORNR', op?.ACTIVITY); set('WORK_CNTR', op?.ARBPL); set('PLANT', op?.WERKS); set('LTXA1', op?.LTXA1);
    return 'CONFIRMATION_NUMBER' in (op || {}) || 'OPERATION' in (op || {}) ? mapMassFetchRowToForm(next, op) : next;
  });

  const updateLineFields = (index: number, values: Record<string, string>) => {
    const ops = Array.isArray(orderDetails?.OPERATIONS) ? orderDetails!.OPERATIONS as any[] : [];
    if (!ops[index]) return;
    const row = { ...ops[index], ...values };
    setOrderDetails(prev => prev ? { ...prev, OPERATIONS: ops.map((r, i) => (i === index ? row : r)) } as any : prev);
    pickOperation(row);
  };
  const updateLine = (index: number, key: string, value: string) => updateLineFields(index, { [key]: value });

  const renderConfiguredField = (field: SapFieldMapping) => {
    const parameter = String(field.sapParameter || '').trim();
    const label = field.uiFieldName || parameter;
    const value = form[parameter] ?? '';

    if (indicatorFields.has(parameter)) {
      const checked = value === 'X';
      const onCheckedChange = parameter === 'AUERU'
        ? handleFinalConfirmationChange
        : (next: boolean) => updateForm(parameter, next ? 'X' : '');
      return (
        <div key={field.id || parameter} className="flex items-center gap-2">
          <Checkbox id={`order-confirmation-${parameter}`} checked={checked} onCheckedChange={next => onCheckedChange(next === true)} />
          <Label htmlFor={`order-confirmation-${parameter}`} className="text-xs">
            {label}{field.required ? ' *' : ''}
          </Label>
        </div>
      );
    }

    const isDecimal = String(field.dataType || '').toLowerCase() === 'decimal';
    const inputType = dateFields.has(parameter)
      ? 'date'
      : timeFields.has(parameter)
        ? 'time'
        : isDecimal
          ? 'number'
          : 'text';
    const inputValue = inputType === 'date' ? toDateInputValue(value) : value;

    const unitKey = UNIT_PARTNER[parameter.toUpperCase()];
    const unitField = unitKey ? configuredFields.find(f => String(f.sapParameter || '').trim().toUpperCase() === unitKey) : undefined;
    return (
      <div key={field.id || parameter} className="grid grid-cols-[9.5rem_1fr] items-center gap-2">
        <Label htmlFor={`order-confirmation-${parameter}`} className="text-xs text-muted-foreground">
          {label}{field.required ? ' *' : ''}
        </Label>
        <div className="flex gap-1.5">
        {inputType === 'time' ? <OrderConfirmationTimeInput
          id={`order-confirmation-${parameter}`}
          label={label}
          required={field.required}
          value={String(inputValue ?? '')}
          onChange={next => updateForm(parameter, next)}
          inputClassName="h-8 w-full text-sm"
        /> : <Input
          className="h-8 text-sm"
          id={`order-confirmation-${parameter}`}
          type={inputType}
          step={isDecimal ? 'any' : undefined}
          required={field.required}
          placeholder={label}
          value={inputValue}
          disabled={parameter === 'ACT_WORK' && form.AUERU === 'X'}
          onChange={event => updateForm(parameter, isDecimal && event.target.value !== '' ? Number(event.target.value) : event.target.value)}
        />}
        {unitField && (
          <Input
            className="h-8 w-20 text-sm"
            aria-label={unitField.uiFieldName || unitKey}
            value={String(form[String(unitField.sapParameter).trim()] ?? '')}
            onChange={event => updateForm(String(unitField.sapParameter).trim(), event.target.value)}
          />
        )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Order Confirmation" description="Confirm completed work order operations">
        {stage === 'lines' && <Button variant="success" onClick={handleSave} disabled={saving || selectedLines.size === 0}><Save className="h-4 w-4 mr-1" /> {saving ? 'Saving...' : 'Save'}</Button>}
        <Button variant="outline" onClick={returnToPrevious} disabled={saving}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      {stage === 'start' ? (
        <div className="max-w-xl overflow-hidden rounded-lg border border-border bg-card shadow-sm">
          {sectionHead('Work Order')}
          <form className="flex items-end gap-2 p-4" onSubmit={e => { e.preventDefault(); handleFetchDetails(); }}>
            <div className="flex-1 space-y-1">
              <Label htmlFor="oc-work-order" className="text-xs text-muted-foreground">Work Order Number</Label>
              <Input id="oc-work-order" className="h-9" value={String(form.AUFNRD ?? '')} onChange={e => updateForm('AUFNRD', e.target.value)} placeholder="e.g. 210000000316" autoFocus />
            </div>
            <Button type="submit" variant="info" disabled={fetchingDetails}><Search className="h-4 w-4 mr-1" /> {fetchingDetails ? 'Fetching...' : 'Fetch'}</Button>
          </form>
        </div>
      ) : (<>
      <div className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-2 text-sm shadow-sm">
        <div><span className="text-muted-foreground">Order </span><span className="font-mono font-semibold">{String(orderDetails?.AUFNR || form.AUFNRD)}</span>{orderDetails?.KTEXT ? <span className="ml-2">{String(orderDetails.KTEXT)}</span> : null}{orderDetails?.SYSTEM_STATUS ? <span className="ml-3 text-xs text-muted-foreground">{String(orderDetails.SYSTEM_STATUS)}</span> : null}</div>
        <Button variant="link" size="sm" onClick={() => { setOrderDetails(null); setSelectedIndex(null); setActualDataOpen(false); setStage('start'); }}>Change order</Button>
      </div>

      {orderDetails && Array.isArray(orderDetails.OPERATIONS) && orderDetails.OPERATIONS.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
          <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-1.5"><span className="text-sm font-semibold">Time confirmation</span><Button size="sm" variant="outline" onClick={openActualData} disabled={selectedLines.size === 0}><FileText className="h-4 w-4 mr-1" /> Actual Data</Button></div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm whitespace-nowrap">
              <thead className="bg-muted/30 text-xs text-muted-foreground"><tr><th ref={el => { headRefs.current[0] = el; }} style={frozenCell(0, true, false).style} className={`p-2 w-24 min-w-24 text-left ${frozenCell(0, true, false).className}`}><div className="flex items-center gap-2"><Checkbox aria-label="Select all records" checked={allLinesSelected ? true : someLinesSelected ? 'indeterminate' : false} onCheckedChange={value => toggleAllLines(value === true)} /><span aria-hidden="true" className="invisible font-medium">Select All</span></div></th>{lineColumns.map((c, i) => { const pos = i + 1; const fz = frozenCell(pos, true, false); return <Fragment key={c.key}><th ref={el => { headRefs.current[pos] = el; }} style={fz.style} className={`p-2 text-left ${c.key === 'OPERATION_SHORT_TEXT' || c.key === 'LTXA1' ? 'min-w-[25rem]' : ''} ${fz.className}`}>{c.label}</th>{c.key === statusAfterKey && <th className="p-2 text-left">Status</th>}</Fragment>; })}</tr></thead>
              <tbody>{orderDetails.OPERATIONS.map((op: any, index: number) => {
                const active = selectedLines.has(index);
                const selectFz = frozenCell(0, false, active);
                return (
                  <tr key={`${op.ACTIVITY}-${index}`} onClick={() => { setSelectedIndex(index); pickOperation(op); }} onDoubleClick={() => { setSelectedLines(prev => new Set(prev).add(index)); setSelectedIndex(index); pickOperation(op); setActualDataOpen(true); }} className={`group cursor-pointer border-t border-border hover:bg-muted/40 ${active ? 'bg-primary/10' : ''}`}>
                    <td style={selectFz.style} className={`p-1.5 ${selectFz.className}`} onClick={e => e.stopPropagation()}><Checkbox aria-label={`Select line ${index + 1}`} checked={selectedLines.has(index)} onCheckedChange={v => setSelectedLines(prev => { const n = new Set(prev); if (v === true) n.add(index); else n.delete(index); return n; })} /></td>
                    {lineColumns.map((c, i) => { const fz = frozenCell(i + 1, false, active); return <Fragment key={c.key}><td style={fz.style} className={`p-1.5 ${c.key === 'OPERATION_SHORT_TEXT' || c.key === 'LTXA1' ? 'min-w-[25rem]' : ''} ${fz.className}`} onClick={e => { if (!READ_ONLY_LINE_KEYS.has(c.key)) e.stopPropagation(); }}>{
                      READ_ONLY_LINE_KEYS.has(c.key) ? <span className="px-1">{formatLineCell(op[c.key], c.kind)}</span>
                      : c.kind === 'flag' ? <Checkbox checked={String(op[c.key] ?? '').toUpperCase() === 'X'} aria-label={c.label} onCheckedChange={v => updateLine(index, c.key, v === true ? 'X' : '')} />
                      : c.kind === 'date' ? <Input type="date" className="h-8 w-40 text-sm" aria-label={c.label} value={lineDateToInput(op[c.key])} onChange={e => updateLine(index, c.key, inputToLineDate(e.target.value, op[c.key]))} />
                      : EDITABLE_CONFIRMATION_TIME_KEYS.has(c.key) ? <OrderConfirmationTimeInput label={c.label} value={String(op[c.key] ?? '')} onChange={v => updateLine(index, c.key, v)} onNow={now => updateLineFields(index, confirmationStampValues(op, c.key, now))} />
                      : <Input className={`h-8 text-sm ${c.key === 'OPERATION_SHORT_TEXT' || c.key === 'LTXA1' ? 'w-[24rem] min-w-[24rem]' : 'min-w-24'}`} aria-label={c.label} value={String(op[c.key] ?? '')} onChange={e => updateLine(index, c.key, e.target.value)} />
                    }</td>{c.key === statusAfterKey && <td className="p-1.5">{lineStatusCell(op)}</td>}</Fragment>; })}
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        </div>
      )}

      {orderDetails && Array.isArray(orderDetails.OPERATIONS) && (
        <OrderConfirmationActualDataDialog open={actualDataOpen && tickedIndexes.length > 0} onOpenChange={setActualDataOpen}
          lines={tickedIndexes.map(i => (orderDetails.OPERATIONS as any[])[i])} index={Math.max(0, tickedIndexes.indexOf(selectedIndex ?? -1))}
          onIndexChange={pos => { const i = tickedIndexes[pos]; if (i === undefined) return; setSelectedIndex(i); pickOperation((orderDetails.OPERATIONS as any[])[i]); }}
          order={String(orderDetails.AUFNR || form.AUFNRD || '')} orderText={orderDetails.KTEXT ? String(orderDetails.KTEXT) : undefined}
          systemStatus={orderDetails.SYSTEM_STATUS ? String(orderDetails.SYSTEM_STATUS) : undefined}
          onChange={(pos: number, key: string, value: any) => { const i = tickedIndexes[pos]; if (i !== undefined) (updateLine as any)(i, key, value); }}
          onStampChange={(pos, values) => { const i = tickedIndexes[pos]; if (i !== undefined) updateLineFields(i, values); }} />
      )}

      </>)}

      {stage === 'lines' && orderDetails && !orderDetails.MASS_FETCH && (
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

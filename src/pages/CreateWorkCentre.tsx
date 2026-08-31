import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { Save, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { createWorkCenterInSap } from '@/lib/sapWorkCenterCreate';

type FieldDef = { key: string; label: string; type?: 'text' | 'date' | 'time' };

const HEADER_FIELDS: FieldDef[] = [
  { key: 'arbpl', label: 'Work Center (ARBPL)' },
  { key: 'werks', label: 'Plant (WERKS)' },
  { key: 'verwe', label: 'Work Center Category (VERWE)' },
  { key: 'ktext', label: 'Short Description (KTEXT)' },
  { key: 'planv', label: 'Key for Task List Usage (PLANV)' },
  { key: 'veran', label: 'Person Responsible (VERAN)' },
  { key: 'vgwts', label: 'Standard Value Key (VGWTS)' },
  { key: 'steus', label: 'Control Key (STEUS)' },
];

const ITEM_FIELDS: FieldDef[] = [
  { key: 'ktext', label: 'Capacity Short Text (KTEXT)' },
  { key: 'werks', label: 'Plant (WERKS)' },
  { key: 'meins', label: 'Capacity Base Unit of Measure (MEINS)' },
  { key: 'ngrad', label: 'Capacity Utilization Ratio % (NGRAD)' },
  { key: 'aznor', label: 'No. of Individual Capacities (AZNOR)' },
  { key: 'forkn', label: 'Formula for Other Capacity Req. (FORKN)' },
  { key: 'kostl', label: 'Cost Center (KOSTL)' },
  { key: 'begda', label: 'Start Date (BEGDA)', type: 'date' },
  { key: 'endda', label: 'End Date (ENDDA)', type: 'date' },
  { key: 'kapart', label: 'Capacity Category (KAPART)' },
  { key: 'PLANR', label: 'Capacity Responsible Planner Group (PLANR)' },
  { key: 'begzt', label: 'Start Time (BEGZT)', type: 'time' },
  { key: 'endzt', label: 'End Time (ENDZT)', type: 'time' },
  { key: 'lstar', label: 'Activity Type (LSTAR)' },
  { key: 'pause', label: 'Break Duration per Shift (PAUSE)' },
];

const emptyState = (fields: FieldDef[]) =>
  fields.reduce<Record<string, string>>((acc, f) => { acc[f.key] = ''; return acc; }, {});

const CreateWorkCentre = () => {
  const navigate = useNavigate();
  const [header, setHeader] = useState<Record<string, string>>(() => emptyState(HEADER_FIELDS));
  const [item, setItem] = useState<Record<string, string>>(() => emptyState(ITEM_FIELDS));
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!header.arbpl.trim() || !header.werks.trim()) {
      toast.error('Work Center (ARBPL) and Plant (WERKS) are required');
      return;
    }
    setSaving(true);
    try {
      const result = await createWorkCenterInSap(header, [item]);
      if (result.failed) {
        toast.error(result.message || 'SAP rejected the work center');
        return;
      }
      toast.success(result.message || 'Work Center created successfully');
      navigate('/work-centres');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to create work center');
    } finally {
      setSaving(false);
    }
  };

  const renderField = (
    field: FieldDef,
    values: Record<string, string>,
    setValues: (updater: (prev: Record<string, string>) => Record<string, string>) => void,
  ) => (
    <div className="space-y-1.5" key={field.key}>
      <Label className="text-xs">{field.label}</Label>
      <Input
        type={field.type ?? 'text'}
        value={values[field.key]}
        placeholder={field.type ? undefined : field.label}
        onChange={e => setValues(prev => ({ ...prev, [field.key]: e.target.value }))}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Create Work Centre" description="Create a work centre directly in SAP">
        <Button onClick={handleSave} disabled={saving} className="gradient-primary border-0 text-white">
          {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />} Save
        </Button>
        <Button variant="outline" onClick={() => navigate('/work-centres')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Work Centre Details</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {HEADER_FIELDS.map(f => renderField(f, header, setHeader))}
          </div>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Capacity</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ITEM_FIELDS.map(f => renderField(f, item, setItem))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
export default CreateWorkCentre;

import { useState } from 'react';
import { OptionF4Input, type F4Option } from '@/components/shared/OptionF4Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { fetchFunctionalLocationF4Options } from '@/lib/sapFunctionalLocationF4';
import { toast } from 'sonner';

/** Fixed Material Type choices; values are what SAP receives. */
export const RL_MATERIAL_TYPES = [
  { value: 'DEFECTIVE', label: 'Defective' },
  { value: 'REPAIRED', label: 'Repaired' },
  { value: 'NEW', label: 'New' },
] as const;

let equnrCache: Promise<F4Option[]> | null = null;
const loadEquipment = () => {
  equnrCache ??= fetchFunctionalLocationF4Options('equnr')
    .then(opts => {
      const seen = new Set<string>();
      return opts.map(o => ({ value: String(o.value ?? '').trim(), label: String(o.text ?? '').trim() }))
        .filter(o => o.value && !seen.has(o.value) && seen.add(o.value));
    })
    .catch(e => { equnrCache = null; throw e; });
  return equnrCache;
};

export const EquipmentF4Cell = ({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) => {
  const [options, setOptions] = useState<F4Option[]>([]);
  const [loading, setLoading] = useState(false);
  const open = () => {
    if (options.length || loading) return;
    setLoading(true);
    loadEquipment().then(setOptions).catch(e => toast.error(e instanceof Error ? e.message : 'Could not load equipment from SAP.')).finally(() => setLoading(false));
  };
  return <OptionF4Input value={value} onChange={v => onChange(v.slice(0, 18))} options={options} onOpen={open} loading={loading} allowCustom maxLength={18} aria-label={label} className="h-9" />;
};

export const MaterialTypeSelect = ({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) => (
  <Select value={value || undefined} onValueChange={onChange}>
    <SelectTrigger aria-label={label}><SelectValue placeholder="Select" /></SelectTrigger>
    <SelectContent>{RL_MATERIAL_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
  </Select>
);

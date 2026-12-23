import { Input } from '@/components/ui/input';
import { SapTimeInput } from '@/components/shared/SapDateTimeInputs';

// Same native date/time pickers as the Work Order screens; values stay yyyy-mm-dd and HH:MM:SS.
type Props = { id?: string; value: string; onChange: (value: string) => void; disabled?: boolean; required?: boolean; 'aria-label'?: string };

const toIsoDate = (v: string) => {
  const t = (v || '').trim();
  if (/^0{4}-?0{2}-?0{2}$|^0{2}\.0{2}\.0{4}$/.test(t)) return '';
  const compact = /^(\d{4})(\d{2})(\d{2})$/.exec(t); if (compact) return `${compact[1]}-${compact[2]}-${compact[3]}`;
  const sap = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(t); if (sap) return `${sap[3]}-${sap[2]}-${sap[1]}`;
  return t;
};
const toTime = (v: string) => {
  const t = (v || '').trim();
  if (/^0{2}:?0{2}:?0{2}$/.test(t)) return '';
  const compact = /^(\d{2})(\d{2})(\d{2})$/.exec(t); if (compact) return `${compact[1]}:${compact[2]}:${compact[3]}`;
  return /^\d{2}:\d{2}$/.test(t) ? `${t}:00` : t;
};

export function NotificationDateInput({ id, value, onChange, disabled, required, ...rest }: Props) {
  const shown = toIsoDate(value);
  return <Input id={id} type="date" aria-label={rest['aria-label']} value={shown} disabled={disabled} required={required}
    onChange={e => { if (e.target.value !== shown) onChange(e.target.value); }} />;
}

export function NotificationTimeInput({ id, value, onChange, disabled, required, ...rest }: Props) {
  const shown = toTime(value);
  return <SapTimeInput id={id} aria-label={rest['aria-label']} value={shown} disabled={disabled} required={required}
    onChange={next => { if (next !== shown) onChange(next); }} />;
}

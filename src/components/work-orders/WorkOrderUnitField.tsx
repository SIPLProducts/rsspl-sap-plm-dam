import { useState, type ReactNode } from 'react';
import { SapF4PickerButton } from '@/components/shared/SapF4PickerButton';

export function WorkOrderUnitField({ aliases, label, readOnly, onChange, children }: {
  aliases: string[]; label: string; readOnly: boolean; onChange: (value: string) => void; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const isUnit = aliases.some(alias => ['ARBEH', 'UN_WORK', 'DAUNE', 'DAUNORE', 'DURATION_NORMAL_UNIT'].includes(alias.toUpperCase()));
  if (!isUnit || readOnly) return <>{children}</>;
  return <div className="flex items-center gap-1" onKeyDown={event => {
    if (event.key === 'F4') { event.preventDefault(); event.stopPropagation(); setOpen(true); }
  }}>
    {children}
    <SapF4PickerButton field="units" label={label} onSelect={onChange} open={open} onOpenChange={setOpen} />
  </div>;
}
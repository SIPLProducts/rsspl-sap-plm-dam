import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function AddMaterialRowButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return <Button type="button" variant="outline" size="sm" className="mt-3 print:hidden" onClick={onClick} disabled={disabled}>
    <Plus className="mr-1 h-4 w-4" />Add Row
  </Button>;
}
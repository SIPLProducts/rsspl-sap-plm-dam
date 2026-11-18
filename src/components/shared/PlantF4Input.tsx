import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SAP_PLANTS } from '@/lib/sapPlantMaster';

interface Props { value: string; onChange: (v: string) => void; placeholder?: string; className?: string; 'aria-label'?: string }

/** Plant field with SAP-style F4 search help (button or F4 key). */
export const PlantF4Input = ({ value, onChange, placeholder, className, ...rest }: Props) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return SAP_PLANTS.filter(p => words.every(w => `${p.code} ${p.name}`.toLowerCase().includes(w)));
  }, [q]);
  const pick = (code: string) => { onChange(code); setOpen(false); setQ(''); };
  return (
    <div className="flex w-full items-center gap-1">
      <Input className={className} maxLength={4} placeholder={placeholder} value={value} aria-label={rest['aria-label']}
        onChange={e => onChange(e.target.value)} onKeyDown={e => { if (e.key === 'F4') { e.preventDefault(); setOpen(true); } }} />
      <Button type="button" variant="outline" size="icon" className="h-8 w-8 shrink-0" title="Search plants (F4)" aria-label="Search plants" onClick={() => setOpen(true)}>
        <Search className="h-4 w-4" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Select Plant</DialogTitle></DialogHeader>
          <Input autoFocus placeholder="Search by plant code or name" value={q} onChange={e => setQ(e.target.value)} />
          <div className="max-h-80 overflow-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-muted"><tr><th className="p-2 text-left">Plant</th><th className="p-2 text-left">Name</th></tr></thead>
              <tbody>
                {list.map(p => (
                  <tr key={p.code} className="cursor-pointer border-t hover:bg-muted/50" onClick={() => pick(p.code)}>
                    <td className="p-2 font-mono">{p.code}</td><td className="p-2">{p.name}</td>
                  </tr>
                ))}
                {!list.length && <tr><td colSpan={2} className="p-3 text-center text-muted-foreground">No plants found</td></tr>}
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

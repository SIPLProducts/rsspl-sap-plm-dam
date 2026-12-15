import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { SapF4PickerButton, workOrderF4Label } from '@/components/shared/SapF4PickerButton';

export type MeasuringPositionRow = { position: string; description: string; category: string; point: string };
export type MeasuringPointF4Handle = { searchEquipment: (equipment: string, description: string) => void; invalidate: () => void };

/** Measuring point F4: Equipment restriction → live measurement position list. */
export const MeasuringPointF4Dialog = forwardRef<MeasuringPointF4Handle, { onSelect: (point: string) => void; fetchPositions?: (equipment: string, position: string) => Promise<MeasuringPositionRow[]>; initialEquipment?: string; initialEquipmentDescription?: string; onEquipmentChange?: (equipment: string, description: string) => void }>(function MeasuringPointF4Dialog({ onSelect, fetchPositions, initialEquipment = '', initialEquipmentDescription = '', onEquipmentChange }, ref) {
  const [open, setOpen] = useState(false);
  const [equipment, setEquipment] = useState('');
  const [description, setDescription] = useState('');
  const [position, setPosition] = useState('');
  const [rows, setRows] = useState<MeasuringPositionRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const searchSeq = useRef(0);
  const cached = useRef<{ equipment: string; rows: MeasuringPositionRow[] } | null>(null);
  const changeEquipment = (value: string, text = '') => {
    cached.current = null;
    ++searchSeq.current; setLoading(false); setRows(null); setMessage('');
    setEquipment(value); setDescription(text); onEquipmentChange?.(value, text);
  };

  const search = async (equipmentValue = equipment, positionValue = position) => {
    setMessage('');
    if (!fetchPositions) { setRows([]); setMessage('Equipment Fetch API is not connected yet.'); return; }
    const seq = ++searchSeq.current;
    cached.current = null; setRows([]); setLoading(true);
    try { const next = await fetchPositions(equipmentValue.trim(), positionValue.trim()); if (seq === searchSeq.current) { setRows(next); if (!positionValue.trim()) cached.current = { equipment: equipmentValue.trim(), rows: next }; } }
    catch (e) { if (seq === searchSeq.current) { setRows([]); setMessage(e instanceof Error ? e.message : 'Unable to load measurement positions'); } }
    finally { if (seq === searchSeq.current) setLoading(false); }
  };
  const reset = (next: boolean) => {
    ++searchSeq.current; setLoading(false); setRows(null); setMessage(''); setOpen(next);
    if (next && onEquipmentChange) {
      setEquipment(initialEquipment); setDescription(initialEquipmentDescription); setPosition('');
      if (cached.current?.equipment === initialEquipment.trim()) setRows(cached.current.rows);
    }
  };
  useImperativeHandle(ref, () => ({
    searchEquipment(value, text) {
      if (!value.trim()) return;
      setEquipment(value); setDescription(text); setPosition(''); setOpen(true);
      void search(value, '');
    },
    invalidate() { cached.current = null; reset(false); },
  }));

  return (
    <>
      <Button type="button" variant="ghost" size="icon" aria-label="Search measuring point" title="Search measuring point" onClick={() => reset(true)} className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 text-muted-foreground hover:text-primary">
        <Search className="h-4 w-4" />
      </Button>
      <Dialog open={open} onOpenChange={reset}>
        <DialogContent className="max-w-2xl" aria-describedby={undefined}>
          <DialogHeader><DialogTitle>{rows ? `Measurement position${rows.length ? ` — ${rows.length} entries found` : ''}` : 'Restrict Value Range'}</DialogTitle></DialogHeader>
          {!rows ? (
            <form className="space-y-3" onSubmit={e => { e.preventDefault(); e.stopPropagation(); void search(); }}>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <label className="text-sm text-muted-foreground" htmlFor="mp-f4-equipment">Equipment</label>
                <div className="flex items-center gap-1">
                  <Input id="mp-f4-equipment" value={equipment} onChange={e => changeEquipment(e.target.value)} className="h-8 text-sm sm:w-[220px]" />
                  <SapF4PickerButton field="equnr" label={workOrderF4Label('equnr')} onSelect={(v, text) => changeEquipment(v, text ?? '')} />
                </div>
                <span className="text-sm text-muted-foreground">Description</span>
                <span className="min-h-8 text-sm">{description}</span>
                <label className="text-sm text-muted-foreground" htmlFor="mp-f4-position">MeasPosition</label>
                <Input id="mp-f4-position" value={position} onChange={e => setPosition(e.target.value)} className="h-8 text-sm sm:w-[220px]" />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => reset(false)}>Cancel</Button>
                <Button type="submit" disabled={loading}>{loading ? 'Searching…' : 'Continue'}</Button>
              </DialogFooter>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="max-h-80 overflow-auto rounded-md border">
                <Table>
                  <TableHeader><TableRow><TableHead>Measurement position</TableHead><TableHead>Description of measuring point</TableHead><TableHead>Cat</TableHead><TableHead>MeasPoint</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {rows.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground">{loading ? 'Searching…' : message || 'No entries found'}</TableCell></TableRow>}
                    {rows.map((r, i) => (
                      <TableRow key={`${r.point}-${i}`} className="cursor-pointer" onClick={() => { onSelect(r.point); reset(false); }}>
                        <TableCell>{r.position}</TableCell><TableCell>{r.description}</TableCell><TableCell>{r.category}</TableCell><TableCell>{r.point}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <DialogFooter>
                {!loading && (message || rows.length === 0) && <Button type="button" variant="outline" onClick={() => void search()}>Retry</Button>}
                <Button type="button" variant="outline" onClick={() => { ++searchSeq.current; setLoading(false); setRows(null); setMessage(''); }}>Back</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
});

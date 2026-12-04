import { useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { SapF4PickerButton, workOrderF4Label } from '@/components/shared/SapF4PickerButton';

export type MeasuringPositionRow = { position: string; description: string; category: string; point: string };

/** Measuring point F4: Restrict Value Range (Equipment via the shared SAP Equipment F4) → Measurement position list.
 *  Rows come only from `fetchPositions` (Equipment Fetch API, not connected yet); no built-in data. */
export function MeasuringPointF4Dialog({ onSelect, fetchPositions }: { onSelect: (point: string) => void; fetchPositions?: (equipment: string, position: string) => Promise<MeasuringPositionRow[]> }) {
  const [open, setOpen] = useState(false);
  const [equipment, setEquipment] = useState('');
  const [description, setDescription] = useState('');
  const [position, setPosition] = useState('');
  const [rows, setRows] = useState<MeasuringPositionRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const search = async () => {
    setMessage('');
    if (!fetchPositions) { setRows([]); setMessage('Equipment Fetch API is not connected yet.'); return; }
    setLoading(true);
    try { setRows(await fetchPositions(equipment.trim(), position.trim())); }
    catch (e) { setRows([]); setMessage(e instanceof Error ? e.message : 'Unable to load measurement positions'); }
    finally { setLoading(false); }
  };
  const reset = (next: boolean) => { setOpen(next); if (!next) { setRows(null); setMessage(''); } };

  return (
    <>
      <button type="button" aria-label="Search measuring point" title="Search measuring point" onClick={() => setOpen(true)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary">
        <Search className="h-4 w-4" />
      </button>
      <Dialog open={open} onOpenChange={reset}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{rows ? `Measurement position${rows.length ? ` — ${rows.length} entries found` : ''}` : 'Restrict Value Range'}</DialogTitle></DialogHeader>
          {!rows ? (
            <form className="space-y-3" onSubmit={e => { e.preventDefault(); e.stopPropagation(); void search(); }}>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <label className="text-sm text-muted-foreground" htmlFor="mp-f4-equipment">Equipment</label>
                <div className="flex items-center gap-1">
                  <Input id="mp-f4-equipment" value={equipment} onChange={e => { setEquipment(e.target.value); setDescription(''); }} className="h-8 text-sm sm:w-[220px]" />
                  <SapF4PickerButton field="equnr" label={workOrderF4Label('equnr')} onSelect={(v, text) => { setEquipment(v); setDescription(text ?? ''); }} />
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
                    {rows.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground">{message || 'No entries found'}</TableCell></TableRow>}
                    {rows.map((r, i) => (
                      <TableRow key={`${r.point}-${i}`} className="cursor-pointer" onClick={() => { onSelect(r.point); reset(false); }}>
                        <TableCell>{r.position}</TableCell><TableCell>{r.description}</TableCell><TableCell>{r.category}</TableCell><TableCell>{r.point}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <DialogFooter><Button variant="outline" onClick={() => { setRows(null); setMessage(''); }}>Back</Button></DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

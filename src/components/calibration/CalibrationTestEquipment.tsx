import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { fetchTestEquipment, type CalibrationTestEquipment as Equipment } from '@/lib/sapCalibrationRecording';

export function CalibrationTestEquipment({ lot, operation }: { lot: string; operation: string }) {
  const [rows, setRows] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let current = true;
    setRows([]); setError(''); setLoading(true);
    void fetchTestEquipment(lot, operation).then(items => {
      if (current) setRows(items);
    }).catch(e => {
      if (current) setError(e instanceof Error ? e.message : 'Unable to load test equipment.');
    }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [lot, operation]);
  if (error) return <Alert variant="destructive" className="bg-destructive/10"><AlertCircle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription></Alert>;
  return <div className="overflow-x-auto" aria-busy={loading}>
    <Table className="min-w-[600px]">
      <TableHeader><TableRow>{['Equipment No', 'Description', 'Category', 'Quantity', 'Unit'].map(label => <TableHead key={label}>{label}</TableHead>)}</TableRow></TableHeader>
      <TableBody>{loading || !rows.length ? <TableRow><TableCell colSpan={5} className="h-24 text-center text-muted-foreground">{loading ? 'Loading test equipment…' : 'No test equipment available.'}</TableCell></TableRow> : rows.map((row, index) => <TableRow key={`${row.equipmentNo}-${index}`}><TableCell>{row.equipmentNo}</TableCell><TableCell className="min-w-48 whitespace-normal">{row.description}</TableCell><TableCell>{row.category}</TableCell><TableCell>{row.quantity}</TableCell><TableCell>{row.unit}</TableCell></TableRow>)}</TableBody>
    </Table>
  </div>;
}
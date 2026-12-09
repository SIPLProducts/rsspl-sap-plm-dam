import { useState } from 'react';
import { Save, Send, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { InspectionCharacteristic } from './calibrationRecordingData';

export function CalibrationCharacteristics({ rows, onChange, readOnly = false }: {
  rows: InspectionCharacteristic[];
  onChange?: (rows: InspectionCharacteristic[]) => void;
  readOnly?: boolean;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  return <div className="space-y-4">
    <div className="overflow-x-auto rounded-md border border-border">
      <Table className="min-w-[640px]">
        <TableHeader><TableRow className="bg-muted/50">{['Char No', 'Characteristics', 'Specifications', 'Inspect', ''].map((label, i) => <TableHead key={i}>{label}</TableHead>)}</TableRow></TableHeader>
        <TableBody>{!rows.length ? <TableRow><TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No characteristics loaded.</TableCell></TableRow> : rows.map((row, index) => <TableRow key={`${row.number}-${index}`}>
          <TableCell>{row.number}</TableCell><TableCell>{row.characteristics}</TableCell><TableCell>{row.specifications}</TableCell><TableCell>{row.inspect}</TableCell>
          <TableCell className="text-right"><Button size="sm" variant="outline" onClick={() => setExpanded(expanded === row.number ? null : row.number)}>{expanded === row.number ? <ChevronUp className="mr-1 h-4 w-4" /> : <ChevronDown className="mr-1 h-4 w-4" />}{expanded === row.number ? 'Close' : 'Split'}</Button></TableCell>
        </TableRow>)}</TableBody>
      </Table>
    </div>
    {rows.filter(row => row.number === expanded).map((row, rowIndex) => <section key={rowIndex} className="space-y-3">
      <h3 className="text-sm font-semibold">{row.number} — {row.characteristics}</h3>
      <div className="overflow-x-auto rounded-md border border-border"><Table className="min-w-[900px]">
        <TableHeader><TableRow className="bg-muted/50">{['Inspection Unit No.', 'Measured Value', 'Original Value', 'Valuation', 'Inspection Unit No', 'Inspection Description'].map(label => <TableHead key={label}>{label}</TableHead>)}</TableRow></TableHeader>
        <TableBody>{!row.values.length ? <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No inspection values loaded.</TableCell></TableRow> : row.values.map((value, index) => <TableRow key={`${value.number}-${index}`}>
          <TableCell>{value.number}</TableCell><TableCell><Input aria-label={`Measured Value ${row.number} ${value.number}`} value={value.measuredValue} readOnly={readOnly} onChange={e => onChange?.(rows.map(current => current === row ? { ...current, values: current.values.map((v, i) => i === index ? { ...v, measuredValue: e.target.value } : v) } : current))} /></TableCell>
          <TableCell>{value.originalValue}</TableCell><TableCell>{value.valuation}</TableCell><TableCell>{value.unit}</TableCell><TableCell>{value.description}</TableCell>
        </TableRow>)}</TableBody>
      </Table></div>
      {!readOnly && <CalibrationRecordingActions />}
    </section>)}
  </div>;
}

export function CalibrationRecordingActions({ decision = false }: { decision?: boolean }) {
  return <div className="flex flex-wrap justify-end gap-2" title="SAP action is not connected">
    <Button variant="outline" disabled><Save className="mr-2 h-4 w-4" />Save</Button>
    <Button disabled><Send className="mr-2 h-4 w-4" />{decision ? 'UD Submit' : 'Submit'}</Button>
  </div>;
}

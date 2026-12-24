import { Fragment, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { InspectionCharacteristic } from './calibrationRecordingData';

/** Format only the displayed value; retain SAP precision in the loaded record. */
export function formatMeasuredValue(value: string): string {
  const text = value.trim();
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) return value;
  const number = Number(text);
  if (!Number.isFinite(number)) return value;
  const decimals = text.split(/[eE]/)[0].split('.')[1]?.length ?? 0;
  return new Intl.NumberFormat('en-US', {
    useGrouping: false, minimumFractionDigits: Math.min(decimals, 2), maximumFractionDigits: 2,
  }).format(number);
}

/** Read-only expansion of units already returned by the Display GET; no SAP SPLIT call. */
export function CalibrationDisplayCharacteristics({ rows, loading, info }: {
  rows: InspectionCharacteristic[]; loading?: boolean; info?: string;
}) {
  const [expanded, setExpanded] = useState<number | null>(null);
  return <div className="overflow-x-auto rounded-md border border-border"><Table className="min-w-[800px]">
    <TableHeader><TableRow>{['Char No', 'Characteristics', 'Specifications', 'Inspect', 'Inspected', 'Action'].map(label => <TableHead key={label}>{label}</TableHead>)}</TableRow></TableHeader>
    <TableBody>{!rows.length ? <TableRow><TableCell colSpan={6} className="h-24 text-muted-foreground">{loading ? 'Loading characteristics…' : info || 'No characteristics loaded.'}</TableCell></TableRow> : rows.map((row, index) => <Fragment key={`${row.number}-${index}`}>
      <TableRow><TableCell>{row.number}</TableCell><TableCell>{row.characteristics}</TableCell><TableCell>{row.specifications}</TableCell><TableCell>{row.inspect}</TableCell><TableCell>{row.inspected ?? ''}</TableCell>
        <TableCell className="text-right"><Button size="sm" variant="outline" aria-expanded={expanded === index} onClick={() => setExpanded(expanded === index ? null : index)}>{expanded === index ? <ChevronUp className="mr-1 h-4 w-4" /> : <ChevronDown className="mr-1 h-4 w-4" />}{expanded === index ? 'Close' : 'Split'}</Button></TableCell>
      </TableRow>
      {expanded === index && <TableRow><TableCell colSpan={6} className="bg-muted/20 p-4"><Table aria-label={`Split values ${row.number}`}>
        <TableHeader><TableRow><TableHead>Inspection Unit (UP / DOWN)</TableHead><TableHead>Measured Value</TableHead><TableHead>Valuation</TableHead></TableRow></TableHeader>
        <TableBody>{row.values.length ? row.values.map((unit, i) => <TableRow key={`${unit.unit}-${i}`}><TableCell>{unit.unit}</TableCell><TableCell>{formatMeasuredValue(unit.measuredValue)}</TableCell><TableCell>{unit.valuation}</TableCell></TableRow>) : <TableRow><TableCell colSpan={3} className="text-muted-foreground">No recorded split values.</TableCell></TableRow>}</TableBody>
      </Table></TableCell></TableRow>}
    </Fragment>)}</TableBody>
  </Table></div>;
}
import { Fragment, useState } from 'react';
import { Check, X, ChevronDown, ChevronUp } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { InspectionCharacteristic } from './calibrationRecordingData';
import { inspectionToleranceResult } from './calibrationRecordingData';
import { formatCalibrationValuation } from '@/lib/calibrationValuation';

/** Change-only temporary drafts; no mutations of SAP records and no write transport. */
export function CalibrationChangeCharacteristics({ rows, loading, info }: {
  rows: InspectionCharacteristic[]; loading?: boolean; info?: string;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState<number | null>(null);
  return <div className="overflow-x-auto rounded-md border border-border"><Table className="min-w-[800px]">
    <TableHeader><TableRow>{['Char No', 'Characteristics', 'Specifications', 'Inspect', 'Inspected', 'Action'].map(label => <TableHead key={label}>{label}</TableHead>)}</TableRow></TableHeader>
    <TableBody>{!rows.length ? <TableRow><TableCell colSpan={6} className="h-24 text-muted-foreground">{loading ? 'Loading characteristics…' : info || 'No characteristics loaded.'}</TableCell></TableRow> : rows.map((row, index) => <Fragment key={`${row.number}-${index}`}>
      <TableRow><TableCell>{row.number}</TableCell><TableCell>{row.characteristics}</TableCell><TableCell>{row.specifications}</TableCell><TableCell>{row.inspect}</TableCell><TableCell>{row.inspected ?? ''}</TableCell>
        <TableCell><Button size="sm" variant="outline" aria-expanded={expanded === index} onClick={() => setExpanded(expanded === index ? null : index)}>{expanded === index ? <ChevronUp className="mr-1 h-4 w-4" /> : <ChevronDown className="mr-1 h-4 w-4" />}{expanded === index ? 'Close' : 'Split'}</Button></TableCell>
      </TableRow>
      {expanded === index && <TableRow><TableCell colSpan={6} className="p-4"><section className="space-y-3 py-2">
        <h3 className="text-sm font-semibold">{row.number} — {row.characteristics}</h3>
        <div className="overflow-x-auto rounded-md border border-border"><Table className="min-w-[900px]" aria-label={`Split values ${row.number}`}>
          <TableHeader><TableRow>{['Inspection Unit No.', 'Measured Value', 'Original Value', 'Valuation', 'Inspection Unit No', 'Inspection Description'].map(label => <TableHead key={label} className="whitespace-nowrap">{label}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{row.values.length ? row.values.map((unit, i) => {
            const withinTolerance = inspectionToleranceResult(unit);
            const label = withinTolerance ? 'Within tolerance' : 'Outside tolerance';
            return <TableRow key={`${unit.number}-${i}`}>
              <TableCell>{unit.number}</TableCell>
              <TableCell><Input className="min-w-32" aria-label={`Measured Value ${row.number} ${unit.number || i + 1}`} value={drafts[`${index}:${i}`] ?? unit.measuredValue} onChange={event => setDrafts(previous => ({ ...previous, [`${index}:${i}`]: event.target.value }))} /></TableCell>
              <TableCell>{unit.originalValue}</TableCell>
              <TableCell><span className="inline-flex items-center gap-2">{formatCalibrationValuation(unit.valuation)}{withinTolerance !== null && <span role="img" aria-label={label} title={label}>{withinTolerance ? <Check className="h-5 w-5 text-primary" aria-hidden="true" /> : <X className="h-5 w-5 text-destructive" aria-hidden="true" />}</span>}</span></TableCell>
              <TableCell>{unit.unit}</TableCell><TableCell>{unit.description}</TableCell>
            </TableRow>;
          }) : <TableRow><TableCell colSpan={6} className="text-muted-foreground">No recorded split values.</TableCell></TableRow>}</TableBody>
        </Table></div>
      </section></TableCell></TableRow>}
    </Fragment>)}</TableBody>
  </Table></div>;
}
import { Fragment, useState } from 'react';
import { Check, X, ChevronDown, ChevronUp } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { RecordingChangeCharacteristic } from '@/lib/sapCalibrationRecordingChange';
import { inspectionToleranceResult } from './calibrationRecordingData';
import { formatCalibrationValuation } from '@/lib/calibrationValuation';
import { recordingChangeValueKey } from '@/lib/sapCalibrationRecordingChange';

/** Change-only drafts gated by the returned lot permission and characteristic lock. */
export function CalibrationChangeCharacteristics({ rows, loading, info, editable = false, drafts: controlledDrafts, onDraftChange }: {
  rows: RecordingChangeCharacteristic[]; loading?: boolean; info?: string; editable?: boolean;
  drafts?: Record<string, string>; onDraftChange?: (key: string, value: string) => void;
}) {
  const [localDrafts, setDrafts] = useState<Record<string, string>>({});
  const drafts = controlledDrafts ?? localDrafts;
  const [expanded, setExpanded] = useState<number | null>(null);
  return <div className="overflow-x-auto rounded-md border border-border"><Table className="min-w-[1400px]">
    <TableHeader><TableRow>{['Char No', 'Characteristics', 'Specifications', 'Inspect', 'Inspected', 'Accept', 'Reject', 'Valuation', 'Status', 'Lock', 'Result', 'Defect Class', 'Action'].map(label => <TableHead key={label}>{label}</TableHead>)}</TableRow></TableHeader>
    <TableBody>{!rows.length ? <TableRow><TableCell colSpan={13} className="h-24 text-muted-foreground">{loading ? 'Loading characteristics…' : info || 'No characteristics loaded.'}</TableCell></TableRow> : rows.map((row, index) => <Fragment key={`${row.number}-${index}`}>
      <TableRow><TableCell>{row.number}</TableCell><TableCell>{row.characteristics}</TableCell><TableCell>{row.specifications}</TableCell><TableCell>{row.inspect}</TableCell><TableCell>{row.inspected ?? ''}</TableCell>
        <TableCell>{row.accept ? <Check aria-label="Accepted" className="h-4 w-4" /> : '—'}</TableCell><TableCell>{row.reject ? <Check aria-label="Rejected" className="h-4 w-4" /> : '—'}</TableCell>
        <TableCell>{formatCalibrationValuation(row.evaluation)}</TableCell><TableCell>{row.status}</TableCell><TableCell>{row.locked ? 'Locked' : 'Unlocked'}</TableCell><TableCell>{row.result}</TableCell><TableCell>{row.defectClass}</TableCell>
        <TableCell><Button size="sm" variant="outline" aria-expanded={expanded === index} onClick={() => setExpanded(expanded === index ? null : index)}>{expanded === index ? <ChevronUp className="mr-1 h-4 w-4" /> : <ChevronDown className="mr-1 h-4 w-4" />}{expanded === index ? 'Close' : 'Split'}</Button></TableCell>
      </TableRow>
      {expanded === index && <TableRow><TableCell colSpan={13} className="p-4"><section className="space-y-3 py-2">
        <h3 className="text-sm font-semibold">{row.number} — {row.characteristics}</h3>
        {row.locked && <p className="text-sm text-muted-foreground">This characteristic is locked. Unlock integration is pending; values are read-only.</p>}
        <div className="overflow-x-auto rounded-md border border-border"><Table className="min-w-[900px]" aria-label={`Split values ${row.number}`}>
          <TableHeader><TableRow>{['Inspection Unit No.', 'Measured Value', 'Original Value', 'Valuation', 'Inspection Unit No', 'Inspection Description'].map(label => <TableHead key={label} className="whitespace-nowrap">{label}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{row.values.length ? row.values.map((unit, i) => {
            const withinTolerance = inspectionToleranceResult(unit);
            const label = withinTolerance ? 'Within tolerance' : 'Outside tolerance';
            return <TableRow key={`${unit.number}-${i}`}>
              <TableCell>{unit.number}</TableCell>
              <TableCell><Input readOnly={!editable || row.locked} className="min-w-32" aria-label={`Measured Value ${row.number} ${unit.number || i + 1}`} value={drafts[recordingChangeValueKey(row.number, unit.number)] ?? unit.measuredValue} onChange={event => { if (editable && !row.locked) { const key = recordingChangeValueKey(row.number, unit.number); if (onDraftChange) onDraftChange(key, event.target.value); else setDrafts(previous => ({ ...previous, [key]: event.target.value })); } }} /></TableCell>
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
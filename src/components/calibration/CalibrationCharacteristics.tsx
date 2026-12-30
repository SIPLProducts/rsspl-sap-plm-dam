import { Fragment, useRef, useState } from 'react';
import { Save, Send, ChevronDown, ChevronUp, Loader2, AlertCircle, Check, X } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { InspectionCharacteristic, InspectionValue } from './calibrationRecordingData';
import { inspectionToleranceResult } from './calibrationRecordingData';
import { formatMeasuredValue } from './CalibrationDisplayCharacteristics';
import { formatCalibrationValuation } from '@/lib/calibrationValuation';

function Valuation({ value, readOnly }: { value: InspectionValue; readOnly: boolean }) {
  const withinTolerance = inspectionToleranceResult(value);
  if (readOnly) {
    const label = withinTolerance ? 'Within tolerance' : 'Outside tolerance';
    return <span className="inline-flex items-center gap-2">{formatCalibrationValuation(value.valuation)}{withinTolerance !== null && <span role="img" aria-label={label} title={label}>
      {withinTolerance ? <Check className="h-5 w-5 text-primary" aria-hidden="true" /> : <X className="h-5 w-5 text-destructive" aria-hidden="true" />}
    </span>}</span>;
  }
  if (withinTolerance === null) return <span>{value.valuation || '—'}</span>;
  const label = withinTolerance ? 'Within tolerance' : 'Outside tolerance';
  return <span role="img" aria-label={label} title={label}>
    {withinTolerance ? <Check className="h-5 w-5 text-primary" aria-hidden="true" /> : <X className="h-5 w-5 text-destructive" aria-hidden="true" />}
  </span>;
}

export function CalibrationCharacteristics({ rows, onChange, readOnly = false, lot, loadSplit }: {
  rows: InspectionCharacteristic[];
  onChange?: (rows: InspectionCharacteristic[]) => void;
  readOnly?: boolean;
  lot?: string;
  loadSplit?: (lot: string, charNo: string) => Promise<InspectionValue[]>;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [splitLoading, setSplitLoading] = useState<string | null>(null);
  const [splitError, setSplitError] = useState('');
  const [splitValues, setSplitValues] = useState<Record<string, InspectionValue[]>>({});
  const seq = useRef(0);
  const valuesOf = (row: InspectionCharacteristic) => splitValues[row.number] ?? row.values;
  const toggle = async (row: InspectionCharacteristic) => {
    if (expanded === row.number) { seq.current++; setSplitLoading(null); setExpanded(null); return; }
    setSplitError('');
    if (splitValues[row.number] || row.values.length || !loadSplit || !lot) { setExpanded(row.number); return; }
    const s = ++seq.current; setSplitLoading(row.number);
    try {
      const values = await loadSplit(lot, row.number);
      if (s !== seq.current) return;
      setSplitValues(v => ({ ...v, [row.number]: values }));
      onChange?.(rows.map(current => current === row ? { ...current, values } : current));
      setExpanded(row.number);
    } catch (e) { if (s === seq.current) setSplitError(e instanceof Error ? e.message : 'Unable to load inspection units.'); }
    finally { if (s === seq.current) setSplitLoading(null); }
  };
  return <div className="calibration-data-tables space-y-4">
    <div className="overflow-x-auto rounded-md border border-border">
      <Table className="min-w-[640px]">
        <TableHeader><TableRow className="bg-muted/50">{['Char No', 'Characteristics', 'Specifications', 'Inspect', 'Inspected', ''].map((label, i) => <TableHead key={i}>{label}</TableHead>)}</TableRow></TableHeader>
        <TableBody>{!rows.length ? <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No characteristics loaded.</TableCell></TableRow> : rows.map((row, index) => <Fragment key={`${row.number}-${index}`}><TableRow>
          <TableCell>{row.number}</TableCell><TableCell>{row.characteristics}</TableCell><TableCell>{row.specifications}</TableCell><TableCell>{row.inspect}</TableCell><TableCell>{row.inspected ?? ''}</TableCell>
          <TableCell className="text-right"><Button size="sm" variant="outline" disabled={!!splitLoading} onClick={() => void toggle(row)}>{splitLoading === row.number ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : expanded === row.number ? <ChevronUp className="mr-1 h-4 w-4" /> : <ChevronDown className="mr-1 h-4 w-4" />}{expanded === row.number ? 'Close' : 'Split'}</Button></TableCell>
        </TableRow>
          {expanded === row.number && <TableRow><TableCell colSpan={6}><section className="space-y-3 py-2">
      <h3 className="text-sm font-semibold">{row.number} — {row.characteristics}</h3>
      <div className="overflow-x-auto rounded-md border border-border"><Table className="min-w-[900px]">
        <TableHeader><TableRow className="bg-muted/50">{['Inspection Unit No.', 'Measured Value', 'Original Value', 'Valuation', 'Inspection Unit No', 'Inspection Description'].map(label => <TableHead key={label}>{label}</TableHead>)}</TableRow></TableHeader>
        <TableBody>{!valuesOf(row).length ? <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No inspection values loaded.</TableCell></TableRow> : valuesOf(row).map((value, index) => <TableRow key={`${value.number}-${index}`}>
          <TableCell>{value.number}</TableCell><TableCell><Input aria-label={`Measured Value ${row.number} ${value.number}`} value={readOnly ? formatMeasuredValue(value.measuredValue) : value.measuredValue} readOnly={readOnly} onChange={e => { const values = valuesOf(row).map((v, i) => i === index ? { ...v, measuredValue: e.target.value } : v); setSplitValues(m => ({ ...m, [row.number]: values })); onChange?.(rows.map(current => current === row ? { ...current, values } : current)); }} /></TableCell>
          <TableCell>{value.originalValue}</TableCell><TableCell><Valuation value={value} readOnly={readOnly} /></TableCell><TableCell>{value.unit}</TableCell><TableCell>{value.description}</TableCell>
        </TableRow>)}</TableBody>
      </Table></div>
          </section></TableCell></TableRow>}
        </Fragment>)}</TableBody>
      </Table>
    </div>
    {splitError && <Alert variant="destructive" className="bg-destructive/10"><AlertCircle className="h-4 w-4" /><AlertDescription>{splitError}</AlertDescription></Alert>}

  </div>;
}

export function CalibrationRecordingActions({ decision = false, showSave = true, onSave, onSubmit, busy = false }: { decision?: boolean; showSave?: boolean; onSave?: () => void; onSubmit?: () => void; busy?: boolean }) {
  return <div className="flex flex-wrap justify-end gap-2" title={onSave || onSubmit ? undefined : 'SAP action is not connected'}>
    {showSave && <Button variant="outline" disabled={!onSave || busy} onClick={onSave}><Save className="mr-2 h-4 w-4" />Save</Button>}
    <Button disabled={!onSubmit || busy} onClick={onSubmit}><Send className="mr-2 h-4 w-4" />{decision ? 'UD Submit' : 'Submit'}</Button>
  </div>;
}

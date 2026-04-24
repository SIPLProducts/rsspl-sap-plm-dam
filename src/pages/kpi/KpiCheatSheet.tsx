import { HelpCircle, Calculator, Database, Palette, Target, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';

export type KpiKey =
  | 'availability'
  | 'mtbf'
  | 'mttr'
  | 'pmCompliance'
  | 'breakdown'
  | 'cost'
  | 'spareLife';

interface Threshold {
  label: string;
  range: string;
  tone: 'success' | 'warning' | 'destructive' | 'primary';
}

interface CheatSheetContent {
  name: string;
  whatItIs: string;
  formula: string;
  variables: { token: string; meaning: string }[];
  example: string;
  sources: { table: string; purpose: string }[];
  thresholds: Threshold[];
  goodVsBad: string;
}

export const KPI_CHEAT_SHEETS: Record<KpiKey, CheatSheetContent> = {
  availability: {
    name: 'Equipment Availability %',
    whatItIs:
      'Equipment Availability measures the percentage of scheduled time an asset was actually available to run production. It is the most fundamental indicator of asset reliability.',
    formula: '(Total Hours − Downtime Hours) / Total Hours × 100',
    variables: [
      { token: 'Total Hours', meaning: 'Scheduled operating hours for the period (e.g. 720 hrs/month)' },
      { token: 'Downtime Hours', meaning: 'Sum of all unplanned + planned outages for the equipment' },
    ],
    example:
      'Pump P-101 was scheduled for 720 hrs and was down for 22 hrs. Availability = (720 − 22) / 720 × 100 = 96.9%.',
    sources: [
      { table: 'IH08', purpose: 'Equipment master (asset list)' },
      { table: 'IW39 / IW49', purpose: 'Work orders → planned & actual downtime' },
      { table: 'IW28', purpose: 'Breakdown notifications → unplanned downtime' },
    ],
    thresholds: [
      { label: 'Good', range: '≥ 95%', tone: 'success' },
      { label: 'Fair', range: '85% – 94%', tone: 'warning' },
      { label: 'Critical', range: '< 85%', tone: 'destructive' },
    ],
    goodVsBad:
      'World-class plants target ≥ 95%. Anything below 85% indicates chronic reliability issues and should trigger a root-cause review.',
  },
  mtbf: {
    name: 'Mean Time Between Failures (MTBF)',
    whatItIs:
      'MTBF is the average time an asset operates before it fails. Higher MTBF means the asset is more reliable and runs longer between breakdowns.',
    formula: 'Total Operating Hours / Number of Failures',
    variables: [
      { token: 'Total Operating Hours', meaning: 'Hours the asset was running during the period' },
      { token: 'Number of Failures', meaning: 'Count of breakdown notifications (type M2)' },
    ],
    example:
      'Motor M-301 ran for 450 hrs with 1 failure. MTBF = 450 / 1 = 450 hrs.',
    sources: [
      { table: 'IW28', purpose: 'Breakdown notifications (M2 type)' },
      { table: 'IH08', purpose: 'Equipment operating hours' },
      { table: 'IK17', purpose: 'Measuring document readings (counters)' },
    ],
    thresholds: [
      { label: 'Excellent', range: '≥ 400 hrs', tone: 'success' },
      { label: 'Average', range: '200 – 399 hrs', tone: 'warning' },
      { label: 'Poor', range: '< 200 hrs', tone: 'destructive' },
    ],
    goodVsBad:
      'Higher is better. Steady increase month-over-month means reliability programs are working. Sudden drops point to systemic issues.',
  },
  mttr: {
    name: 'Mean Time To Repair (MTTR)',
    whatItIs:
      'MTTR measures the average time taken to restore an asset back to operation after a failure. It indicates the responsiveness and efficiency of the maintenance team.',
    formula: 'Total Repair Hours / Number of Repairs',
    variables: [
      { token: 'Total Repair Hours', meaning: 'Sum of all actual repair durations (work order ACTUAL_WORK)' },
      { token: 'Number of Repairs', meaning: 'Count of completed corrective work orders' },
    ],
    example:
      'Compressor C-201 had 4 repairs totalling 24.8 hrs. MTTR = 24.8 / 4 = 6.2 hrs.',
    sources: [
      { table: 'IW39', purpose: 'Work order list (PM01 corrective)' },
      { table: 'IW49', purpose: 'Operations and confirmed labour hours' },
      { table: 'AFRU', purpose: 'Confirmation records (actual hours)' },
    ],
    thresholds: [
      { label: 'Fast', range: '≤ 3 hrs', tone: 'success' },
      { label: 'Average', range: '3 – 6 hrs', tone: 'warning' },
      { label: 'Slow', range: '> 6 hrs', tone: 'destructive' },
    ],
    goodVsBad:
      'Lower is better. Long MTTR usually points to spare parts unavailability, skill gaps, or poor planning.',
  },
  pmCompliance: {
    name: 'Preventive Maintenance Compliance',
    whatItIs:
      'PM Compliance is the percentage of scheduled preventive maintenance tasks completed on or before their due date. It measures discipline of execution.',
    formula: 'Completed PM Tasks On-Time / Scheduled PM Tasks × 100',
    variables: [
      { token: 'Completed On-Time', meaning: 'PM orders closed (TECO) on or before scheduled call date' },
      { token: 'Scheduled PM Tasks', meaning: 'Total PM calls generated for the period (IP10)' },
    ],
    example:
      'Plan MP-001 had 12 scheduled tasks, 11 completed on-time. Compliance = 11 / 12 × 100 = 91.7%.',
    sources: [
      { table: 'IP10 / IP24', purpose: 'Maintenance plan & scheduled call dates' },
      { table: 'IW38', purpose: 'PM order list (PM02 preventive)' },
      { table: 'AFKO', purpose: 'Order header → actual finish dates' },
    ],
    thresholds: [
      { label: 'On Track', range: '≥ 90%', tone: 'success' },
      { label: 'At Risk', range: '75% – 89%', tone: 'warning' },
      { label: 'Behind', range: '< 75%', tone: 'destructive' },
    ],
    goodVsBad:
      'Industry benchmark is ≥ 90%. Below 75% means the plant is in reactive mode and breakdowns will rise.',
  },
  breakdown: {
    name: 'Breakdown Frequency',
    whatItIs:
      'Breakdown Frequency counts the number of unplanned equipment failures over a defined period. It surfaces problem assets that need root-cause analysis.',
    formula: 'Count of Breakdown Notifications per Equipment per Period',
    variables: [
      { token: 'Breakdown Notification', meaning: 'M2-type notification raised when equipment fails (QMART = M2)' },
      { token: 'Period', meaning: 'Reporting window (month, quarter, year)' },
    ],
    example:
      'Conveyor CV-501 had 8 M2 notifications in the last 12 months → Breakdown Frequency = 8.',
    sources: [
      { table: 'IW28', purpose: 'Notification list (filter QMART = M2)' },
      { table: 'QMEL', purpose: 'Notification header table' },
      { table: 'QMIH', purpose: 'Maintenance notification details' },
    ],
    thresholds: [
      { label: 'Low', range: '≤ 2 events', tone: 'success' },
      { label: 'Middle', range: '3 – 5 events', tone: 'warning' },
      { label: 'High', range: '≥ 6 events', tone: 'destructive' },
    ],
    goodVsBad:
      'Lower is better. Repeat-offender assets (≥ 6) should be put on a reliability watchlist or considered for replacement.',
  },
  cost: {
    name: 'Maintenance Cost',
    whatItIs:
      'Maintenance Cost is the total spend on keeping assets running — split across labour, materials, and overhead. It is tracked by order type to see corrective vs preventive ratio.',
    formula: 'Σ (Labour Cost + Material Cost + Overhead) per Work Order',
    variables: [
      { token: 'Labour Cost', meaning: 'Confirmed hours × labour rate (from work centres)' },
      { token: 'Material Cost', meaning: 'Sum of goods issued to the order (MIGO 261)' },
      { token: 'Order Type', meaning: 'PM01 corrective, PM02 preventive, PM03 overhaul' },
    ],
    example:
      'Pump seal job WO-001: Labour ₹5,200 + Material ₹8,500 = ₹13,700 total.',
    sources: [
      { table: 'IW39', purpose: 'Work order list with cost summary' },
      { table: 'COEP', purpose: 'Order line-item postings (actual costs)' },
      { table: 'AUFK', purpose: 'Order master with order type' },
    ],
    thresholds: [
      { label: 'Healthy mix', range: 'Preventive ≥ 60%', tone: 'success' },
      { label: 'Watch', range: 'Corrective 40 – 60%', tone: 'warning' },
      { label: 'Reactive', range: 'Corrective > 60%', tone: 'destructive' },
    ],
    goodVsBad:
      'A high preventive share signals a mature maintenance culture. Costs trending up while breakdowns trend down is a positive sign.',
  },
  spareLife: {
    name: 'Spare Life',
    whatItIs:
      'Spare Life shows how much of a spare part’s expected service life has been consumed. It drives proactive replacement planning before failure occurs.',
    formula: 'Used Months / Expected Life Months × 100',
    variables: [
      { token: 'Used Months', meaning: 'Months elapsed since the part was installed' },
      { token: 'Expected Life', meaning: 'Manufacturer-rated service life (or historical average)' },
    ],
    example:
      'Bearing SP-001 installed 10 months ago, expected life 12 months → Utilisation = 10/12 × 100 = 83% (Critical).',
    sources: [
      { table: 'MARA / MARC', purpose: 'Material master (expected life characteristic)' },
      { table: 'MSEG', purpose: 'Goods movement → installation date' },
      { table: 'EQUI', purpose: 'Equipment-to-spare linkage' },
    ],
    thresholds: [
      { label: 'Healthy', range: '< 70% used', tone: 'success' },
      { label: 'Monitor', range: '70% – 95%', tone: 'warning' },
      { label: 'Critical / Overdue', range: '≥ 95%', tone: 'destructive' },
    ],
    goodVsBad:
      'Replace before reaching 100%. Letting spares run to failure causes secondary damage and longer downtime.',
  },
};

const toneClass: Record<Threshold['tone'], string> = {
  success: 'border-success/40 text-success bg-success/5',
  warning: 'border-warning/40 text-warning bg-warning/5',
  destructive: 'border-destructive/40 text-destructive bg-destructive/5',
  primary: 'border-primary/40 text-primary bg-primary/5',
};

interface KpiCheatSheetProps {
  kpiKey: KpiKey;
}

export default function KpiCheatSheet({ kpiKey }: KpiCheatSheetProps) {
  const c = KPI_CHEAT_SHEETS[kpiKey];

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 shrink-0">
          <HelpCircle className="h-4 w-4" />
          <span className="hidden sm:inline">How is this calculated?</span>
          <span className="sm:hidden">How?</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md overflow-hidden flex flex-col p-0">
        <SheetHeader className="p-6 pb-4 border-b">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-primary/10 p-2">
              <Calculator className="h-5 w-5 text-primary" />
            </div>
            <Badge variant="secondary" className="text-[10px]">KPI Cheat Sheet</Badge>
          </div>
          <SheetTitle className="text-lg leading-snug">{c.name}</SheetTitle>
          <SheetDescription className="text-xs">
            Quick reference: what it means, how it's calculated, and how to read the chart.
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="p-6 space-y-6 text-sm">
            {/* What it is */}
            <section>
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="h-4 w-4 text-primary" />
                <h3 className="font-semibold text-foreground">What it is</h3>
              </div>
              <p className="text-muted-foreground leading-relaxed">{c.whatItIs}</p>
            </section>

            <Separator />

            {/* Formula */}
            <section>
              <div className="flex items-center gap-2 mb-2">
                <Calculator className="h-4 w-4 text-primary" />
                <h3 className="font-semibold text-foreground">Formula</h3>
              </div>
              <div className="rounded-lg border bg-muted/40 p-3 font-mono text-xs text-foreground">
                {c.formula}
              </div>
              <ul className="mt-3 space-y-1.5">
                {c.variables.map(v => (
                  <li key={v.token} className="text-xs text-muted-foreground">
                    <span className="font-mono font-semibold text-foreground">{v.token}</span> — {v.meaning}
                  </li>
                ))}
              </ul>
            </section>

            <Separator />

            {/* Example */}
            <section>
              <h3 className="font-semibold text-foreground mb-2">Worked example</h3>
              <div className="rounded-lg border-l-4 border-l-primary bg-primary/5 p-3 text-xs text-foreground">
                {c.example}
              </div>
            </section>

            <Separator />

            {/* Data sources */}
            <section>
              <div className="flex items-center gap-2 mb-2">
                <Database className="h-4 w-4 text-primary" />
                <h3 className="font-semibold text-foreground">SAP data sources</h3>
              </div>
              <div className="space-y-1.5">
                {c.sources.map(s => (
                  <div key={s.table} className="flex items-start gap-2 text-xs">
                    <Badge variant="outline" className="font-mono shrink-0">{s.table}</Badge>
                    <span className="text-muted-foreground pt-0.5">{s.purpose}</span>
                  </div>
                ))}
              </div>
            </section>

            <Separator />

            {/* Thresholds */}
            <section>
              <div className="flex items-center gap-2 mb-2">
                <Palette className="h-4 w-4 text-primary" />
                <h3 className="font-semibold text-foreground">Chart legend & thresholds</h3>
              </div>
              <div className="space-y-2">
                {c.thresholds.map(t => (
                  <div key={t.label} className={`flex items-center justify-between rounded-md border px-3 py-2 ${toneClass[t.tone]}`}>
                    <span className="text-xs font-semibold">{t.label}</span>
                    <span className="text-xs font-mono">{t.range}</span>
                  </div>
                ))}
              </div>
            </section>

            <Separator />

            {/* Good vs bad */}
            <section>
              <div className="flex items-center gap-2 mb-2">
                <Target className="h-4 w-4 text-primary" />
                <h3 className="font-semibold text-foreground">What "healthy" looks like</h3>
              </div>
              <p className="text-muted-foreground leading-relaxed text-xs">{c.goodVsBad}</p>
            </section>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

// Compact inline formula chip for placement above charts
interface FormulaTooltipProps {
  kpiKey: KpiKey;
}

export function FormulaChip({ kpiKey }: FormulaTooltipProps) {
  const c = KPI_CHEAT_SHEETS[kpiKey];
  return (
    <div className="inline-flex items-center gap-2 rounded-md border border-primary/20 bg-primary/5 px-2.5 py-1 text-[11px]">
      <Calculator className="h-3 w-3 text-primary" />
      <span className="text-muted-foreground">Formula:</span>
      <span className="font-mono text-foreground">{c.formula}</span>
    </div>
  );
}

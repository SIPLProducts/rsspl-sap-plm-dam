import { HelpCircle, Calculator, Database, Palette, Target, Lightbulb, FileText, Download, GitBranch, Code2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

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

interface TechSpec {
  tables: { name: string; purpose: string }[];
  fieldMap: { variable: string; table: string; field: string; notes: string }[];
  joinDiagram: string;
  sampleQuery: string;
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
  techSpec: TechSpec;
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
    techSpec: {
      tables: [
        { name: 'EQUI', purpose: 'Equipment master (EQUNR)' },
        { name: 'EQKT', purpose: 'Equipment description (EQUNR + SPRAS)' },
        { name: 'AFIH', purpose: 'PM order header (AUFNR ↔ EQUNR)' },
        { name: 'AFKO', purpose: 'Order header dates (GSTRP, GLTRP)' },
        { name: 'AFRU', purpose: 'Confirmations → ISMNW (hrs)' },
        { name: 'QMEL', purpose: 'Notification header (QMART filter)' },
        { name: 'QMIH', purpose: 'PM notification → AUZTV (downtime)' },
      ],
      fieldMap: [
        { variable: 'Total Hours', table: 'AFKO', field: 'GSTRP / GLTRP', notes: 'Scheduled operating hours' },
        { variable: 'Downtime Hours', table: 'QMIH', field: 'AUZTV', notes: 'Breakdown duration (QUAN)' },
        { variable: 'Equipment ID', table: 'EQUI', field: 'EQUNR', notes: 'Primary key' },
        { variable: 'Notif Type', table: 'QMEL', field: 'QMART', notes: "Filter QMART = 'M2'" },
      ],
      joinDiagram: `EQUI ──EQUNR──► AFIH ──AUFNR──► AFKO ──AUFNR──► AFRU
  │                                                  (ISMNW)
  └──EQUNR──► QMIH ──QMNUM──► QMEL  (QMART='M2', AUZTV)`,
      sampleQuery: `SELECT e.equnr, ekt.eqktx,
       720 AS total_hrs,
       COALESCE(SUM(q.auztv),0) AS downtime_hrs,
       ROUND((720 - COALESCE(SUM(q.auztv),0)) / 720.0 * 100, 2) AS availability_pct
FROM   equi e
LEFT JOIN eqkt ekt ON ekt.equnr = e.equnr AND ekt.spras = 'E'
LEFT JOIN qmih q   ON q.equnr  = e.equnr
LEFT JOIN qmel m   ON m.qmnum  = q.qmnum AND m.qmart = 'M2'
WHERE  e.iswerk = '1000'
  AND  m.qmdat BETWEEN '20250101' AND '20250131'
GROUP BY e.equnr, ekt.eqktx;`,
    },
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
    techSpec: {
      tables: [
        { name: 'EQUI', purpose: 'Equipment master' },
        { name: 'QMEL', purpose: 'Notification header (QMART)' },
        { name: 'QMIH', purpose: 'PM notification → EQUNR' },
        { name: 'IMPTT', purpose: 'Measuring point definition' },
        { name: 'IMRG', purpose: 'Counter reading documents' },
      ],
      fieldMap: [
        { variable: 'Operating Hours', table: 'IMRG', field: 'RECDV', notes: 'Counter delta over period' },
        { variable: 'Failure Count', table: 'QMEL', field: 'COUNT(QMNUM)', notes: "Where QMART = 'M2'" },
        { variable: 'Equipment', table: 'QMIH', field: 'EQUNR', notes: 'Link notification → equipment' },
        { variable: 'Counter UOM', table: 'IMPTT', field: 'MRNGU', notes: "Usually 'H' (hours)" },
      ],
      joinDiagram: `EQUI ──EQUNR──► QMIH ──QMNUM──► QMEL  (QMART='M2')
  │
  └──EQUNR──► IMPTT ──POINT──► IMRG  (RECDV → operating hours)`,
      sampleQuery: `WITH failures AS (
  SELECT q.equnr, COUNT(*) AS fail_cnt
  FROM   qmih q JOIN qmel m ON m.qmnum = q.qmnum
  WHERE  m.qmart = 'M2' AND m.qmdat BETWEEN '20250101' AND '20250131'
  GROUP  BY q.equnr
), hours AS (
  SELECT pt.mpobj AS equnr,
         MAX(rg.recdv) - MIN(rg.recdv) AS op_hrs
  FROM   imptt pt JOIN imrg rg ON rg.point = pt.point
  WHERE  rg.idate BETWEEN '20250101' AND '20250131'
  GROUP  BY pt.mpobj
)
SELECT e.equnr, h.op_hrs, f.fail_cnt,
       ROUND(h.op_hrs / NULLIF(f.fail_cnt,0), 1) AS mtbf_hrs
FROM   equi e
LEFT JOIN hours h    ON h.equnr = e.equnr
LEFT JOIN failures f ON f.equnr = e.equnr;`,
    },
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
    techSpec: {
      tables: [
        { name: 'AUFK', purpose: 'Order master (AUART filter)' },
        { name: 'AFIH', purpose: 'PM header (AUFNR ↔ EQUNR)' },
        { name: 'AFKO', purpose: 'Order header (AUFPL routing key)' },
        { name: 'AFVC', purpose: 'Order operations' },
        { name: 'AFRU', purpose: 'Confirmations → ISMNW' },
      ],
      fieldMap: [
        { variable: 'Repair Hours', table: 'AFRU', field: 'ISMNW', notes: 'Confirmed labour (QUAN)' },
        { variable: 'Repair Count', table: 'AFKO', field: 'COUNT(AUFNR)', notes: "Where AUART='PM01'" },
        { variable: 'Equipment', table: 'AFIH', field: 'EQUNR', notes: 'Linked equipment' },
        { variable: 'Posting Date', table: 'AFRU', field: 'BUDAT', notes: 'Period bucket' },
      ],
      joinDiagram: `AUFK ──AUFNR──► AFIH ──AUFNR──► AFKO ──AUFPL──► AFVC ──AUFPL──► AFRU
(AUART='PM01')      (EQUNR)                                  (Σ ISMNW)`,
      sampleQuery: `SELECT i.equnr,
       COUNT(DISTINCT k.aufnr)         AS repair_cnt,
       SUM(r.ismnw)                    AS total_hrs,
       ROUND(SUM(r.ismnw) / COUNT(DISTINCT k.aufnr), 2) AS mttr_hrs
FROM   aufk k
JOIN   afih i ON i.aufnr = k.aufnr
JOIN   afko o ON o.aufnr = k.aufnr
JOIN   afvc v ON v.aufpl = o.aufpl
LEFT JOIN afru r ON r.aufpl = v.aufpl AND r.aplzl = v.aplzl
WHERE  k.auart = 'PM01'
  AND  r.budat BETWEEN '20250101' AND '20250131'
GROUP  BY i.equnr;`,
    },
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
    techSpec: {
      tables: [
        { name: 'MPLA', purpose: 'Maintenance plan header (WARPL)' },
        { name: 'MHIS', purpose: 'Plan call history → NPLDA' },
        { name: 'AFIH', purpose: 'PM order ↔ WARPL/ABNUM' },
        { name: 'AFKO', purpose: 'Actual finish (GLTRI)' },
        { name: 'AUFK', purpose: 'Order type (AUART = PM02)' },
      ],
      fieldMap: [
        { variable: 'Plan ID', table: 'MPLA', field: 'WARPL', notes: 'Maintenance plan key' },
        { variable: 'Scheduled Date', table: 'MHIS', field: 'NPLDA', notes: 'Planned call date' },
        { variable: 'Actual Finish', table: 'AFKO', field: 'GLTRI', notes: 'Order TECO date' },
        { variable: 'On-Time Flag', table: 'derived', field: 'GLTRI ≤ NPLDA', notes: 'Computed in SELECT' },
      ],
      joinDiagram: `MPLA ──WARPL──► MHIS ──WARPL+ABNUM──► AFIH ──AUFNR──► AFKO
                  (NPLDA)                              (GLTRI)`,
      sampleQuery: `SELECT m.warpl,
       COUNT(*) AS scheduled,
       SUM(CASE WHEN o.gltri <= h.nplda
                 AND o.gltri <> '00000000' THEN 1 ELSE 0 END) AS on_time,
       ROUND(SUM(CASE WHEN o.gltri <= h.nplda
                       AND o.gltri <> '00000000' THEN 1 ELSE 0 END)
             / COUNT(*)::numeric * 100, 1) AS compliance_pct
FROM   mpla m
JOIN   mhis h ON h.warpl = m.warpl
LEFT JOIN afih i ON i.warpl = h.warpl AND i.abnum = h.abnum
LEFT JOIN afko o ON o.aufnr = i.aufnr
WHERE  h.nplda BETWEEN '20250101' AND '20250131'
GROUP  BY m.warpl;`,
    },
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
    techSpec: {
      tables: [
        { name: 'QMEL', purpose: 'Notification header (QMART filter)' },
        { name: 'QMIH', purpose: 'PM notification → EQUNR/TPLNR' },
        { name: 'EQUI', purpose: 'Equipment master' },
        { name: 'EQKT', purpose: 'Equipment description' },
        { name: 'IFLOT', purpose: 'Functional location master' },
      ],
      fieldMap: [
        { variable: 'Notification ID', table: 'QMEL', field: 'QMNUM', notes: 'CHAR(12) zero-padded' },
        { variable: 'Notif Type', table: 'QMEL', field: 'QMART', notes: "Filter QMART = 'M2'" },
        { variable: 'Equipment', table: 'QMIH', field: 'EQUNR', notes: 'Failed equipment' },
        { variable: 'Notif Date', table: 'QMEL', field: 'QMDAT', notes: 'Used for period grouping' },
      ],
      joinDiagram: `QMEL ──QMNUM──► QMIH ──EQUNR──► EQUI ──EQUNR──► EQKT
(QMART='M2')        │
                    └──TPLNR──► IFLOT ──TPLNR──► IFLOTX`,
      sampleQuery: `SELECT q.equnr, ekt.eqktx,
       COUNT(*) AS breakdown_cnt
FROM   qmel m
JOIN   qmih q   ON q.qmnum = m.qmnum
LEFT JOIN equi e   ON e.equnr = q.equnr
LEFT JOIN eqkt ekt ON ekt.equnr = e.equnr AND ekt.spras = 'E'
WHERE  m.qmart = 'M2'
  AND  m.qmdat BETWEEN '20240101' AND '20241231'
GROUP  BY q.equnr, ekt.eqktx
ORDER  BY breakdown_cnt DESC;`,
    },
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
    techSpec: {
      tables: [
        { name: 'AUFK', purpose: 'Order master (AUART, OBJNR)' },
        { name: 'AFKO', purpose: 'Order header data' },
        { name: 'COEP', purpose: 'CO actual line items (WTGBTR)' },
        { name: 'COSS / COSP', purpose: 'Cost totals (internal/external)' },
        { name: 'MSEG', purpose: 'Material issues (BWART = 261)' },
      ],
      fieldMap: [
        { variable: 'Order Type', table: 'AUFK', field: 'AUART', notes: 'PM01/PM02/PM03' },
        { variable: 'Object Number', table: 'AUFK', field: 'OBJNR', notes: 'Links to CO postings' },
        { variable: 'Labour Cost', table: 'COEP', field: 'WTGBTR', notes: 'Sum on labour cost element' },
        { variable: 'Material Cost', table: 'MSEG', field: 'DMBTR', notes: "Where BWART = '261'" },
      ],
      joinDiagram: `AUFK ──OBJNR──► COEP   (WTGBTR labour/overhead)
  │
  └──AUFNR──► MSEG   (DMBTR material, BWART='261')`,
      sampleQuery: `SELECT k.aufnr, k.auart,
       SUM(CASE WHEN c.kstar LIKE '4%' THEN c.wtgbtr ELSE 0 END) AS labour_cost,
       (SELECT COALESCE(SUM(s.dmbtr),0) FROM mseg s
         WHERE s.aufnr = k.aufnr AND s.bwart = '261')          AS material_cost,
       SUM(c.wtgbtr) AS total_cost
FROM   aufk k
LEFT JOIN coep c ON c.objnr = k.objnr
WHERE  k.auart IN ('PM01','PM02','PM03')
  AND  c.budat BETWEEN '20250101' AND '20250131'
GROUP  BY k.aufnr, k.auart;`,
    },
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
    techSpec: {
      tables: [
        { name: 'MARA', purpose: 'Material master (MTART = ERSA)' },
        { name: 'MSEG', purpose: 'Movement → install date (BWART 261)' },
        { name: 'EQBS', purpose: 'Serial number stock segment' },
        { name: 'EQUI', purpose: 'Serialised equipment' },
        { name: 'AUSP', purpose: 'Characteristic value (expected life)' },
      ],
      fieldMap: [
        { variable: 'Material', table: 'MARA', field: 'MATNR', notes: 'Spare part number' },
        { variable: 'Install Date', table: 'MSEG', field: 'BUDAT', notes: "Where BWART = '261'" },
        { variable: 'Equipment', table: 'EQBS', field: 'EQUNR', notes: 'Where spare is installed' },
        { variable: 'Expected Life', table: 'AUSP', field: 'ATWRT', notes: "Char. 'EXP_LIFE_MONTHS'" },
      ],
      joinDiagram: `MARA ──MATNR──► MSEG (BWART='261', BUDAT install date)
  │                  │
  │                  └──EQUNR──► EQUI / EQBS  (where installed)
  └──MATNR──► AUSP (ATINN='EXP_LIFE_MONTHS' → ATWRT)`,
      sampleQuery: `SELECT m.matnr, e.equnr,
       s.budat AS install_date,
       MONTHS_BETWEEN(CURRENT_DATE, s.budat) AS used_months,
       a.atwrt::int                          AS expected_life,
       ROUND(MONTHS_BETWEEN(CURRENT_DATE, s.budat)
             / NULLIF(a.atwrt::int,0) * 100, 1) AS spare_life_pct
FROM   mara m
JOIN   mseg s ON s.matnr = m.matnr AND s.bwart = '261'
LEFT JOIN equi e ON e.matnr = m.matnr AND e.sernr = s.sernr
LEFT JOIN ausp a ON a.objek = m.matnr AND a.atinn = 'EXP_LIFE_MONTHS'
WHERE  m.mtart = 'ERSA';`,
    },
  },
};

const toneClass: Record<Threshold['tone'], string> = {
  success: 'border-success/40 text-success bg-success/5',
  warning: 'border-warning/40 text-warning bg-warning/5',
  destructive: 'border-destructive/40 text-destructive bg-destructive/5',
  primary: 'border-primary/40 text-primary bg-primary/5',
};

const SPEC_DOC_URL = '/Plant_Maintenance_KPI_Functional_Spec.docx';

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
      <SheetContent className="w-full sm:max-w-lg overflow-hidden flex flex-col p-0">
        <SheetHeader className="p-6 pb-4 border-b">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-primary/10 p-2">
              <Calculator className="h-5 w-5 text-primary" />
            </div>
            <Badge variant="secondary" className="text-[10px]">KPI Cheat Sheet</Badge>
          </div>
          <SheetTitle className="text-lg leading-snug">{c.name}</SheetTitle>
          <SheetDescription className="text-xs">
            Quick reference: business meaning, formula, and SAP table-level build spec.
          </SheetDescription>
        </SheetHeader>

        <Tabs defaultValue="overview" className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="mx-6 mt-3 grid grid-cols-2">
            <TabsTrigger value="overview" className="text-xs gap-1.5">
              <Lightbulb className="h-3.5 w-3.5" /> Overview
            </TabsTrigger>
            <TabsTrigger value="tech" className="text-xs gap-1.5">
              <Database className="h-3.5 w-3.5" /> Tech Spec
            </TabsTrigger>
          </TabsList>

          {/* ---------------- Overview Tab ---------------- */}
          <TabsContent value="overview" className="flex-1 overflow-hidden mt-2">
            <ScrollArea className="h-full">
              <div className="p-6 space-y-6 text-sm">
                <section>
                  <div className="flex items-center gap-2 mb-2">
                    <Lightbulb className="h-4 w-4 text-primary" />
                    <h3 className="font-semibold text-foreground">What it is</h3>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">{c.whatItIs}</p>
                </section>

                <Separator />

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

                <section>
                  <h3 className="font-semibold text-foreground mb-2">Worked example</h3>
                  <div className="rounded-lg border-l-4 border-l-primary bg-primary/5 p-3 text-xs text-foreground">
                    {c.example}
                  </div>
                </section>

                <Separator />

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

                <section>
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="h-4 w-4 text-primary" />
                    <h3 className="font-semibold text-foreground">What "healthy" looks like</h3>
                  </div>
                  <p className="text-muted-foreground leading-relaxed text-xs">{c.goodVsBad}</p>
                </section>
              </div>
            </ScrollArea>
          </TabsContent>

          {/* ---------------- Tech Spec Tab ---------------- */}
          <TabsContent value="tech" className="flex-1 overflow-hidden mt-2">
            <ScrollArea className="h-full">
              <div className="p-6 space-y-6 text-sm">
                {/* SAP tables */}
                <section>
                  <div className="flex items-center gap-2 mb-2">
                    <Database className="h-4 w-4 text-primary" />
                    <h3 className="font-semibold text-foreground">SAP tables involved</h3>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {c.techSpec.tables.map(t => (
                      <Badge key={t.name} variant="outline" className="font-mono text-[10px]" title={t.purpose}>
                        {t.name}
                      </Badge>
                    ))}
                  </div>
                  <ul className="mt-3 space-y-1">
                    {c.techSpec.tables.map(t => (
                      <li key={t.name} className="text-[11px] text-muted-foreground">
                        <span className="font-mono font-semibold text-foreground">{t.name}</span> — {t.purpose}
                      </li>
                    ))}
                  </ul>
                </section>

                <Separator />

                {/* Field map */}
                <section>
                  <h3 className="font-semibold text-foreground mb-2">Field-level mapping</h3>
                  <div className="rounded-md border overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-[10px] h-8">KPI variable</TableHead>
                          <TableHead className="text-[10px] h-8">Table</TableHead>
                          <TableHead className="text-[10px] h-8">Field</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {c.techSpec.fieldMap.map(f => (
                          <TableRow key={f.variable}>
                            <TableCell className="text-[11px] py-1.5">
                              <div className="font-medium">{f.variable}</div>
                              <div className="text-muted-foreground text-[10px]">{f.notes}</div>
                            </TableCell>
                            <TableCell className="text-[11px] py-1.5 font-mono">{f.table}</TableCell>
                            <TableCell className="text-[11px] py-1.5 font-mono">{f.field}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </section>

                <Separator />

                {/* Join diagram */}
                <section>
                  <div className="flex items-center gap-2 mb-2">
                    <GitBranch className="h-4 w-4 text-primary" />
                    <h3 className="font-semibold text-foreground">Join logic</h3>
                  </div>
                  <pre className="rounded-md border bg-muted/40 p-3 text-[10px] font-mono text-foreground overflow-x-auto leading-relaxed">
{c.techSpec.joinDiagram}
                  </pre>
                </section>

                <Separator />

                {/* Sample query */}
                <section>
                  <div className="flex items-center gap-2 mb-2">
                    <Code2 className="h-4 w-4 text-primary" />
                    <h3 className="font-semibold text-foreground">Sample SE16 / SQL pseudo-query</h3>
                  </div>
                  <pre className="rounded-md border bg-foreground/95 text-background p-3 text-[10px] font-mono overflow-x-auto leading-relaxed">
{c.techSpec.sampleQuery}
                  </pre>
                </section>

                <Separator />

                {/* Download full spec */}
                <section className="rounded-lg border bg-primary/5 p-4">
                  <div className="flex items-start gap-3">
                    <div className="rounded-md bg-primary/10 p-2 shrink-0">
                      <FileText className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-foreground text-sm">Full Functional Specification</h4>
                      <p className="text-xs text-muted-foreground mt-0.5 mb-3">
                        Build-ready Word document covering all 7 KPIs with complete SAP table joins, field mappings, and SQL.
                      </p>
                      <Button asChild size="sm" className="gap-2 w-full">
                        <a href={SPEC_DOC_URL} download>
                          <Download className="h-3.5 w-3.5" />
                          Download .docx spec
                        </a>
                      </Button>
                    </div>
                  </div>
                </section>
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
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

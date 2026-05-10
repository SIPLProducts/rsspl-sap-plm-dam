import { Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import KpiFilterPanel from './KpiFilterPanel';
import KpiPageLayout from './KpiPageLayout';

const chartData = [
  { name: 'Pump P-101', mttr: 2.5 },
  { name: 'Compressor C-201', mttr: 6.2 },
  { name: 'Motor M-301', mttr: 3.8 },
  { name: 'Turbine T-401', mttr: 8.5 },
  { name: 'Conveyor CV-501', mttr: 4.1 },
  { name: 'Heat Exch HE-601', mttr: 1.5 },
  { name: 'Generator G-701', mttr: 5.0 },
  { name: 'Boiler B-801', mttr: 7.2 },
];

const tableData = [
  { equip: 'EQ-1001', desc: 'Centrifugal Pump P-101', plant: '1710', funcLoc: 'FL-PP-001', repairs: 2, totalRepairHrs: 5, mttr: 2.5 },
  { equip: 'EQ-1002', desc: 'Compressor C-201', plant: '1710', funcLoc: 'FL-PP-002', repairs: 4, totalRepairHrs: 24.8, mttr: 6.2 },
  { equip: 'EQ-1003', desc: 'Motor M-301', plant: '1710', funcLoc: 'FL-UT-001', repairs: 3, totalRepairHrs: 11.4, mttr: 3.8 },
  { equip: 'EQ-1004', desc: 'Turbine T-401', plant: '1710', funcLoc: 'FL-PP-003', repairs: 2, totalRepairHrs: 17, mttr: 8.5 },
  { equip: 'EQ-1005', desc: 'Conveyor CV-501', plant: '1710', funcLoc: 'FL-WH-001', repairs: 6, totalRepairHrs: 24.6, mttr: 4.1 },
  { equip: 'EQ-1006', desc: 'Heat Exchanger HE-601', plant: '1710', funcLoc: 'FL-PP-004', repairs: 1, totalRepairHrs: 1.5, mttr: 1.5 },
];

const getColor = (val: number) => val <= 3 ? 'hsl(142,71%,45%)' : val <= 6 ? 'hsl(38,92%,50%)' : 'hsl(0,72%,51%)';

export default function MTTRReport() {
  return (
    <KpiPageLayout title="Mean Time To Repair (MTTR)" subtitle="Average time to restore equipment after failure — lower is better" icon={Clock} kpiKey="mttr">
      <KpiFilterPanel showWorkCenter />

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Average MTTR', value: '4.9 hrs', color: 'text-warning' },
          { label: 'Best (Fastest)', value: 'HE-601 (1.5h)', color: 'text-success' },
          { label: 'Worst (Slowest)', value: 'T-401 (8.5h)', color: 'text-destructive' },
          { label: 'Total Repairs', value: '18', color: 'text-primary' },
        ].map(c => (
          <Card key={c.label}><CardContent className="pt-4 text-center">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
          </CardContent></Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">MTTR by Equipment (Hours)</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} className="fill-muted-foreground" />
              <YAxis tick={{ fontSize: 10 }} className="fill-muted-foreground" />
              <Tooltip formatter={(v: number) => `${v} hrs`} />
              <Bar dataKey="mttr" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, idx) => <Cell key={idx} fill={getColor(entry.mttr)} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">MTTR Detail Report</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow>
              <TableHead>Equipment</TableHead><TableHead>Description</TableHead><TableHead>Plant</TableHead>
              <TableHead>Func. Location</TableHead><TableHead className="text-center">Repairs</TableHead>
              <TableHead className="text-center">Total Repair Hrs</TableHead><TableHead className="text-center">MTTR (hrs)</TableHead>
              <TableHead>Status</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {tableData.map(r => (
                <TableRow key={r.equip}>
                  <TableCell className="font-mono text-xs">{r.equip}</TableCell>
                  <TableCell className="text-xs">{r.desc}</TableCell>
                  <TableCell className="text-xs">{r.plant}</TableCell>
                  <TableCell className="text-xs">{r.funcLoc}</TableCell>
                  <TableCell className="text-center text-xs">{r.repairs}</TableCell>
                  <TableCell className="text-center text-xs">{r.totalRepairHrs}</TableCell>
                  <TableCell className="text-center text-xs font-semibold" style={{ color: getColor(r.mttr) }}>{r.mttr}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={r.mttr <= 3 ? 'border-success/40 text-success' : r.mttr <= 6 ? 'border-warning/40 text-warning' : 'border-destructive/40 text-destructive'}>
                      {r.mttr <= 3 ? 'Fast' : r.mttr <= 6 ? 'Average' : 'Slow'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </KpiPageLayout>
  );
}

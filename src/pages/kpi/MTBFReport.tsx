import { TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import KpiFilterPanel from './KpiFilterPanel';
import KpiPageLayout from './KpiPageLayout';

const chartData = [
  { name: 'Pump P-101', mtbf: 320 },
  { name: 'Compressor C-201', mtbf: 180 },
  { name: 'Motor M-301', mtbf: 450 },
  { name: 'Turbine T-401', mtbf: 520 },
  { name: 'Conveyor CV-501', mtbf: 120 },
  { name: 'Heat Exch HE-601', mtbf: 680 },
  { name: 'Generator G-701', mtbf: 280 },
  { name: 'Boiler B-801', mtbf: 390 },
];

const tableData = [
  { equip: 'EQ-1001', desc: 'Centrifugal Pump P-101', plant: '1000', funcLoc: 'FL-PP-001', failures: 2, operatingHrs: 640, mtbf: 320 },
  { equip: 'EQ-1002', desc: 'Compressor C-201', plant: '1000', funcLoc: 'FL-PP-002', failures: 4, operatingHrs: 720, mtbf: 180 },
  { equip: 'EQ-1003', desc: 'Motor M-301', plant: '2000', funcLoc: 'FL-UT-001', failures: 1, operatingHrs: 450, mtbf: 450 },
  { equip: 'EQ-1004', desc: 'Turbine T-401', plant: '1000', funcLoc: 'FL-PP-003', failures: 1, operatingHrs: 520, mtbf: 520 },
  { equip: 'EQ-1005', desc: 'Conveyor CV-501', plant: '3000', funcLoc: 'FL-WH-001', failures: 6, operatingHrs: 720, mtbf: 120 },
  { equip: 'EQ-1006', desc: 'Heat Exchanger HE-601', plant: '1000', funcLoc: 'FL-PP-004', failures: 1, operatingHrs: 680, mtbf: 680 },
];

const getColor = (val: number) => val >= 400 ? 'hsl(142,71%,45%)' : val >= 200 ? 'hsl(38,92%,50%)' : 'hsl(0,72%,51%)';

export default function MTBFReport() {
  return (
    <KpiPageLayout title="Mean Time Between Failures (MTBF)" subtitle="Average operating time between equipment failures — higher is better" icon={TrendingUp} kpiKey="mtbf">
      <KpiFilterPanel showWorkCenter />

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Average MTBF', value: '378 hrs', color: 'text-success' },
          { label: 'Best Performer', value: 'HE-601 (680h)', color: 'text-success' },
          { label: 'Worst Performer', value: 'CV-501 (120h)', color: 'text-destructive' },
          { label: 'Total Failures', value: '15', color: 'text-primary' },
        ].map(c => (
          <Card key={c.label}><CardContent className="pt-4 text-center">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
          </CardContent></Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">MTBF by Equipment (Hours)</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} className="fill-muted-foreground" />
              <YAxis tick={{ fontSize: 10 }} className="fill-muted-foreground" />
              <Tooltip formatter={(v: number) => `${v} hrs`} />
              <Bar dataKey="mtbf" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, idx) => <Cell key={idx} fill={getColor(entry.mtbf)} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">MTBF Detail Report</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow>
              <TableHead>Equipment</TableHead><TableHead>Description</TableHead><TableHead>Plant</TableHead>
              <TableHead>Func. Location</TableHead><TableHead className="text-center">Failures</TableHead>
              <TableHead className="text-center">Operating Hrs</TableHead><TableHead className="text-center">MTBF (hrs)</TableHead>
              <TableHead>Status</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {tableData.map(r => (
                <TableRow key={r.equip}>
                  <TableCell className="font-mono text-xs">{r.equip}</TableCell>
                  <TableCell className="text-xs">{r.desc}</TableCell>
                  <TableCell className="text-xs">{r.plant}</TableCell>
                  <TableCell className="text-xs">{r.funcLoc}</TableCell>
                  <TableCell className="text-center text-xs">{r.failures}</TableCell>
                  <TableCell className="text-center text-xs">{r.operatingHrs}</TableCell>
                  <TableCell className="text-center text-xs font-semibold" style={{ color: getColor(r.mtbf) }}>{r.mtbf}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={r.mtbf >= 400 ? 'border-success/40 text-success' : r.mtbf >= 200 ? 'border-warning/40 text-warning' : 'border-destructive/40 text-destructive'}>
                      {r.mtbf >= 400 ? 'Excellent' : r.mtbf >= 200 ? 'Average' : 'Poor'}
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

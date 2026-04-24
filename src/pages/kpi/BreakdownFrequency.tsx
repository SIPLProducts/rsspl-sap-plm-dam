import { AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LineChart, Line } from 'recharts';
import KpiFilterPanel from './KpiFilterPanel';
import KpiPageLayout from './KpiPageLayout';

const chartData = [
  { name: 'Pump P-101', breakdowns: 2 },
  { name: 'Compressor C-201', breakdowns: 5 },
  { name: 'Motor M-301', breakdowns: 1 },
  { name: 'Turbine T-401', breakdowns: 3 },
  { name: 'Conveyor CV-501', breakdowns: 8 },
  { name: 'Heat Exch HE-601', breakdowns: 0 },
  { name: 'Generator G-701', breakdowns: 4 },
  { name: 'Boiler B-801', breakdowns: 2 },
];

const trendData = [
  { month: 'Jan', breakdowns: 5 }, { month: 'Feb', breakdowns: 7 }, { month: 'Mar', breakdowns: 4 },
  { month: 'Apr', breakdowns: 6 }, { month: 'May', breakdowns: 3 }, { month: 'Jun', breakdowns: 8 },
  { month: 'Jul', breakdowns: 2 }, { month: 'Aug', breakdowns: 4 }, { month: 'Sep', breakdowns: 3 },
  { month: 'Oct', breakdowns: 2 }, { month: 'Nov', breakdowns: 1 }, { month: 'Dec', breakdowns: 2 },
];

const tableData = [
  { equip: 'EQ-1005', desc: 'Conveyor CV-501', plant: '3000', funcLoc: 'FL-WH-001', breakdowns: 8, totalDowntime: 42, lastBreakdown: '2026-02-28' },
  { equip: 'EQ-1002', desc: 'Compressor C-201', plant: '1000', funcLoc: 'FL-PP-002', breakdowns: 5, totalDowntime: 31, lastBreakdown: '2026-03-02' },
  { equip: 'EQ-1007', desc: 'Generator G-701', plant: '2000', funcLoc: 'FL-UT-002', breakdowns: 4, totalDowntime: 20, lastBreakdown: '2026-02-15' },
  { equip: 'EQ-1004', desc: 'Turbine T-401', plant: '1000', funcLoc: 'FL-PP-003', breakdowns: 3, totalDowntime: 25.5, lastBreakdown: '2026-01-20' },
  { equip: 'EQ-1001', desc: 'Centrifugal Pump P-101', plant: '1000', funcLoc: 'FL-PP-001', breakdowns: 2, totalDowntime: 5, lastBreakdown: '2026-02-10' },
  { equip: 'EQ-1003', desc: 'Motor M-301', plant: '2000', funcLoc: 'FL-UT-001', breakdowns: 1, totalDowntime: 3.8, lastBreakdown: '2026-01-05' },
];

const getColor = (val: number) => val <= 2 ? 'hsl(142,71%,45%)' : val <= 4 ? 'hsl(38,92%,50%)' : 'hsl(0,72%,51%)';

export default function BreakdownFrequency() {
  return (
    <KpiPageLayout title="Breakdown Frequency" subtitle="Number of unplanned equipment failures per period — lower is better" icon={AlertTriangle} kpiKey="breakdown">
      <KpiFilterPanel showWorkCenter />

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Total Breakdowns', value: '25', color: 'text-destructive' },
          { label: 'Avg per Equipment', value: '3.1', color: 'text-warning' },
          { label: 'Most Affected', value: 'CV-501 (8)', color: 'text-destructive' },
          { label: 'Zero Breakdowns', value: '1 asset', color: 'text-success' },
        ].map(c => (
          <Card key={c.label}><CardContent className="pt-4 text-center">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
          </CardContent></Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Breakdowns by Equipment</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} layout="vertical" margin={{ left: 80 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis type="number" tick={{ fontSize: 10 }} className="fill-muted-foreground" />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} className="fill-muted-foreground" />
                <Tooltip />
                <Bar dataKey="breakdowns" radius={[0, 4, 4, 0]}>
                  {chartData.map((entry, idx) => <Cell key={idx} fill={getColor(entry.breakdowns)} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Monthly Breakdown Trend</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} className="fill-muted-foreground" />
                <YAxis tick={{ fontSize: 10 }} className="fill-muted-foreground" />
                <Tooltip />
                <Line type="monotone" dataKey="breakdowns" stroke="hsl(0,72%,51%)" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Breakdown Detail Report</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow>
              <TableHead>Equipment</TableHead><TableHead>Description</TableHead><TableHead>Plant</TableHead>
              <TableHead>Func. Location</TableHead><TableHead className="text-center">Breakdowns</TableHead>
              <TableHead className="text-center">Total Downtime (hrs)</TableHead><TableHead>Last Breakdown</TableHead>
              <TableHead>Severity</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {tableData.map(r => (
                <TableRow key={r.equip}>
                  <TableCell className="font-mono text-xs">{r.equip}</TableCell>
                  <TableCell className="text-xs">{r.desc}</TableCell>
                  <TableCell className="text-xs">{r.plant}</TableCell>
                  <TableCell className="text-xs">{r.funcLoc}</TableCell>
                  <TableCell className="text-center text-xs font-semibold" style={{ color: getColor(r.breakdowns) }}>{r.breakdowns}</TableCell>
                  <TableCell className="text-center text-xs">{r.totalDowntime}</TableCell>
                  <TableCell className="text-xs">{r.lastBreakdown}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={r.breakdowns <= 2 ? 'border-success/40 text-success' : r.breakdowns <= 4 ? 'border-warning/40 text-warning' : 'border-destructive/40 text-destructive'}>
                      {r.breakdowns <= 2 ? 'Low' : r.breakdowns <= 4 ? 'Medium' : 'High'}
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

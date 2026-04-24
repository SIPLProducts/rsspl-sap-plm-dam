import { CalendarCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import KpiFilterPanel from './KpiFilterPanel';
import KpiPageLayout from './KpiPageLayout';

const chartData = [
  { name: 'Jan', compliance: 75 }, { name: 'Feb', compliance: 80 }, { name: 'Mar', compliance: 85 },
  { name: 'Apr', compliance: 78 }, { name: 'May', compliance: 88 }, { name: 'Jun', compliance: 92 },
  { name: 'Jul', compliance: 90 }, { name: 'Aug', compliance: 95 }, { name: 'Sep', compliance: 88 },
  { name: 'Oct', compliance: 93 }, { name: 'Nov', compliance: 91 }, { name: 'Dec', compliance: 96 },
];

const tableData = [
  { plan: 'MP-001', desc: 'Pump quarterly service', equip: 'EQ-1001', funcLoc: 'FL-PP-001', scheduled: 12, completed: 11, compliance: 91.7 },
  { plan: 'MP-002', desc: 'Compressor monthly inspection', equip: 'EQ-1002', funcLoc: 'FL-PP-002', scheduled: 12, completed: 10, compliance: 83.3 },
  { plan: 'MP-003', desc: 'Motor vibration check', equip: 'EQ-1003', funcLoc: 'FL-UT-001', scheduled: 24, completed: 24, compliance: 100 },
  { plan: 'MP-004', desc: 'Turbine annual overhaul', equip: 'EQ-1004', funcLoc: 'FL-PP-003', scheduled: 1, completed: 1, compliance: 100 },
  { plan: 'MP-005', desc: 'Conveyor belt inspection', equip: 'EQ-1005', funcLoc: 'FL-WH-001', scheduled: 6, completed: 4, compliance: 66.7 },
  { plan: 'MP-006', desc: 'Heat exchanger cleaning', equip: 'EQ-1006', funcLoc: 'FL-PP-004', scheduled: 4, completed: 4, compliance: 100 },
];

const getColor = (val: number) => val >= 90 ? 'hsl(142,71%,45%)' : val >= 75 ? 'hsl(38,92%,50%)' : 'hsl(0,72%,51%)';

export default function PMCompliance() {
  return (
    <KpiPageLayout title="Preventive Maintenance Compliance" subtitle="Percentage of scheduled preventive maintenance tasks completed on time" icon={CalendarCheck} kpiKey="pmCompliance">
      <KpiFilterPanel showWorkCenter />

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Overall Compliance', value: '90.3%', color: 'text-success' },
          { label: 'Scheduled Tasks', value: '59', color: 'text-primary' },
          { label: 'Completed On-Time', value: '54', color: 'text-success' },
          { label: 'Overdue', value: '5', color: 'text-destructive' },
        ].map(c => (
          <Card key={c.label}><CardContent className="pt-4 text-center">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
          </CardContent></Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Monthly PM Compliance Trend (%)</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} className="fill-muted-foreground" />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} className="fill-muted-foreground" />
              <Tooltip formatter={(v: number) => `${v}%`} />
              <Bar dataKey="compliance" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, idx) => <Cell key={idx} fill={getColor(entry.compliance)} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">PM Compliance by Maintenance Plan</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow>
              <TableHead>Plan</TableHead><TableHead>Description</TableHead><TableHead>Equipment</TableHead>
              <TableHead>Func. Location</TableHead><TableHead className="text-center">Scheduled</TableHead>
              <TableHead className="text-center">Completed</TableHead><TableHead className="text-center">Compliance</TableHead>
              <TableHead>Status</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {tableData.map(r => (
                <TableRow key={r.plan}>
                  <TableCell className="font-mono text-xs">{r.plan}</TableCell>
                  <TableCell className="text-xs">{r.desc}</TableCell>
                  <TableCell className="text-xs">{r.equip}</TableCell>
                  <TableCell className="text-xs">{r.funcLoc}</TableCell>
                  <TableCell className="text-center text-xs">{r.scheduled}</TableCell>
                  <TableCell className="text-center text-xs">{r.completed}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center gap-2">
                      <Progress value={r.compliance} className="h-2 flex-1" />
                      <span className="text-xs font-semibold" style={{ color: getColor(r.compliance) }}>{r.compliance}%</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={r.compliance >= 90 ? 'border-success/40 text-success' : r.compliance >= 75 ? 'border-warning/40 text-warning' : 'border-destructive/40 text-destructive'}>
                      {r.compliance >= 90 ? 'On Track' : r.compliance >= 75 ? 'At Risk' : 'Behind'}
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

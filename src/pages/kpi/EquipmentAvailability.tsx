import { Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import KpiFilterPanel from './KpiFilterPanel';
import KpiPageLayout from './KpiPageLayout';

const chartData = [
  { name: 'Pump P-101', availability: 97 },
  { name: 'Compressor C-201', availability: 92 },
  { name: 'Motor M-301', availability: 88 },
  { name: 'Turbine T-401', availability: 95 },
  { name: 'Conveyor CV-501', availability: 78 },
  { name: 'Heat Exch HE-601', availability: 99 },
  { name: 'Generator G-701', availability: 85 },
  { name: 'Boiler B-801', availability: 91 },
];

const tableData = [
  { equip: 'EQ-1001', desc: 'Centrifugal Pump P-101', plant: '1710', funcLoc: 'FL-PP-001', totalHrs: 720, downtime: 22, availability: 96.9 },
  { equip: 'EQ-1002', desc: 'Compressor C-201', plant: '1710', funcLoc: 'FL-PP-002', totalHrs: 720, downtime: 58, availability: 91.9 },
  { equip: 'EQ-1003', desc: 'Motor M-301', plant: '1710', funcLoc: 'FL-UT-001', totalHrs: 720, downtime: 86, availability: 88.1 },
  { equip: 'EQ-1004', desc: 'Turbine T-401', plant: '1710', funcLoc: 'FL-PP-003', totalHrs: 720, downtime: 36, availability: 95.0 },
  { equip: 'EQ-1005', desc: 'Conveyor CV-501', plant: '1710', funcLoc: 'FL-WH-001', totalHrs: 720, downtime: 158, availability: 78.1 },
  { equip: 'EQ-1006', desc: 'Heat Exchanger HE-601', plant: '1710', funcLoc: 'FL-PP-004', totalHrs: 720, downtime: 7, availability: 99.0 },
];

const getColor = (val: number) => val >= 95 ? 'hsl(142,71%,45%)' : val >= 85 ? 'hsl(38,92%,50%)' : 'hsl(0,72%,51%)';

export default function EquipmentAvailability() {
  return (
    <KpiPageLayout title="Equipment Availability %" subtitle="Percentage of time equipment is available for production" icon={Activity} kpiKey="availability">
      <KpiFilterPanel showWorkCenter />

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Average Availability', value: '91.5%', color: 'text-success' },
          { label: 'Above Target (≥95%)', value: '3', color: 'text-success' },
          { label: 'Below Target (<85%)', value: '1', color: 'text-destructive' },
          { label: 'Total Equipment', value: '6', color: 'text-primary' },
        ].map(c => (
          <Card key={c.label}>
            <CardContent className="pt-4 text-center">
              <p className="text-xs text-muted-foreground">{c.label}</p>
              <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Equipment Availability by Asset</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} className="fill-muted-foreground" />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} className="fill-muted-foreground" />
              <Tooltip formatter={(v: number) => `${v}%`} />
              <Bar dataKey="availability" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, idx) => (
                  <Cell key={idx} fill={getColor(entry.availability)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Detailed Equipment Availability</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Equipment</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Plant</TableHead>
                <TableHead>Func. Location</TableHead>
                <TableHead className="text-center">Total Hrs</TableHead>
                <TableHead className="text-center">Downtime Hrs</TableHead>
                <TableHead className="text-center">Availability</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tableData.map(r => (
                <TableRow key={r.equip}>
                  <TableCell className="font-mono text-xs">{r.equip}</TableCell>
                  <TableCell className="text-xs">{r.desc}</TableCell>
                  <TableCell className="text-xs">{r.plant}</TableCell>
                  <TableCell className="text-xs">{r.funcLoc}</TableCell>
                  <TableCell className="text-center text-xs">{r.totalHrs}</TableCell>
                  <TableCell className="text-center text-xs">{r.downtime}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center gap-2">
                      <Progress value={r.availability} className="h-2 flex-1" />
                      <span className="text-xs font-semibold" style={{ color: getColor(r.availability) }}>{r.availability}%</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={r.availability >= 95 ? 'border-success/40 text-success' : r.availability >= 85 ? 'border-warning/40 text-warning' : 'border-destructive/40 text-destructive'}>
                      {r.availability >= 95 ? 'Good' : r.availability >= 85 ? 'Fair' : 'Critical'}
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

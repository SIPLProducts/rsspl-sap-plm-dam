import { DollarSign } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import KpiFilterPanel from './KpiFilterPanel';
import KpiPageLayout from './KpiPageLayout';

const costByType = [
  { name: 'Corrective', value: 45, color: 'hsl(0,72%,51%)' },
  { name: 'Preventive', value: 30, color: 'hsl(142,71%,45%)' },
  { name: 'Overhaul', value: 15, color: 'hsl(215,80%,48%)' },
  { name: 'Spare Parts', value: 10, color: 'hsl(38,92%,50%)' },
];

const costByMonth = [
  { name: 'Jan', cost: 125000 }, { name: 'Feb', cost: 98000 }, { name: 'Mar', cost: 145000 },
  { name: 'Apr', cost: 110000 }, { name: 'May', cost: 87000 }, { name: 'Jun', cost: 135000 },
  { name: 'Jul', cost: 92000 }, { name: 'Aug', cost: 78000 }, { name: 'Sep', cost: 115000 },
  { name: 'Oct', cost: 105000 }, { name: 'Nov', cost: 88000 }, { name: 'Dec', cost: 72000 },
];

const tableData = [
  { order: 'WO-001', notification: 'NF-10001', orderType: 'PM01', plant: 'PL-1000', funcLoc: 'FL-PUMP-01', equip: 'EQ-1001', desc: 'Pump seal replacement', type: 'Corrective', labor: 5200, material: 8500, total: 13700 },
  { order: 'WO-002', notification: 'NF-10002', orderType: 'PM03', plant: 'PL-1000', funcLoc: 'FL-COMP-01', equip: 'EQ-1002', desc: 'Compressor overhaul', type: 'Overhaul', labor: 18000, material: 32000, total: 50000 },
  { order: 'WO-003', notification: 'NF-10003', orderType: 'PM01', plant: 'PL-2000', funcLoc: 'FL-MOT-01', equip: 'EQ-1003', desc: 'Motor bearing replacement', type: 'Corrective', labor: 3200, material: 4800, total: 8000 },
  { order: 'WO-004', notification: 'NF-10004', orderType: 'PM02', plant: 'PL-1000', funcLoc: 'FL-TURB-01', equip: 'EQ-1004', desc: 'Turbine PM service', type: 'Preventive', labor: 6500, material: 2200, total: 8700 },
  { order: 'WO-005', notification: 'NF-10005', orderType: 'PM01', plant: 'PL-2000', funcLoc: 'FL-CONV-01', equip: 'EQ-1005', desc: 'Conveyor belt replacement', type: 'Corrective', labor: 4500, material: 15000, total: 19500 },
  { order: 'WO-006', notification: 'NF-10006', orderType: 'PM02', plant: 'PL-1000', funcLoc: 'FL-HEX-01', equip: 'EQ-1006', desc: 'Heat exchanger cleaning', type: 'Preventive', labor: 2800, material: 500, total: 3300 },
];

export default function MaintenanceCostReport() {
  return (
    <KpiPageLayout title="Maintenance Cost" subtitle="Total maintenance expenditure across corrective, preventive, and overhaul activities" icon={DollarSign} kpiKey="cost">
      <KpiFilterPanel showWorkCenter />

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Total Annual Cost', value: '₹12.5L', color: 'text-primary' },
          { label: 'Corrective %', value: '45%', color: 'text-destructive' },
          { label: 'Preventive %', value: '30%', color: 'text-success' },
          { label: 'Cost per Equipment', value: '₹2.08L', color: 'text-warning' },
        ].map(c => (
          <Card key={c.label}><CardContent className="pt-4 text-center">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
          </CardContent></Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Cost by Maintenance Type</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={costByType} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}%`}>
                  {costByType.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
                </Pie>
                <Legend />
                <Tooltip formatter={(v: number) => `${v}%`} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Monthly Maintenance Cost Trend</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={costByMonth}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} className="fill-muted-foreground" />
                <YAxis tick={{ fontSize: 10 }} className="fill-muted-foreground" />
                <Tooltip formatter={(v: number) => `₹${(v / 1000).toFixed(0)}K`} />
                <Bar dataKey="cost" fill="hsl(215,80%,48%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Maintenance Cost Details</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow>
              <TableHead>Order</TableHead><TableHead>Notification</TableHead><TableHead>Order Type</TableHead>
              <TableHead>Plant</TableHead><TableHead>Func. Location</TableHead><TableHead>Equipment</TableHead>
              <TableHead>Description</TableHead><TableHead>Maint. Type</TableHead>
              <TableHead className="text-right">Labor (₹)</TableHead>
              <TableHead className="text-right">Material (₹)</TableHead><TableHead className="text-right">Total (₹)</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {tableData.map(r => (
                <TableRow key={r.order}>
                  <TableCell className="font-mono text-xs">{r.order}</TableCell>
                  <TableCell className="font-mono text-xs">{r.notification}</TableCell>
                  <TableCell className="text-xs">{r.orderType}</TableCell>
                  <TableCell className="text-xs">{r.plant}</TableCell>
                  <TableCell className="text-xs">{r.funcLoc}</TableCell>
                  <TableCell className="text-xs">{r.equip}</TableCell>
                  <TableCell className="text-xs">{r.desc}</TableCell>
                  <TableCell><Badge variant="outline" className="text-xs">{r.type}</Badge></TableCell>
                  <TableCell className="text-right text-xs">₹{r.labor.toLocaleString()}</TableCell>
                  <TableCell className="text-right text-xs">₹{r.material.toLocaleString()}</TableCell>
                  <TableCell className="text-right text-xs font-semibold">₹{r.total.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </KpiPageLayout>
  );
}

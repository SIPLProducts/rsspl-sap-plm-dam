import { Package } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import KpiFilterPanel from './KpiFilterPanel';
import KpiPageLayout from './KpiPageLayout';

const lifeByCategory = [
  { name: 'Bearings', value: 35, color: 'hsl(215,80%,48%)' },
  { name: 'Seals & Gaskets', value: 25, color: 'hsl(142,71%,45%)' },
  { name: 'Filters', value: 20, color: 'hsl(38,92%,50%)' },
  { name: 'Belts & Chains', value: 20, color: 'hsl(0,72%,51%)' },
];

const lifeTrend = [
  { name: 'Jan', replaced: 12, remaining: 88 },
  { name: 'Feb', replaced: 8, remaining: 92 },
  { name: 'Mar', replaced: 15, remaining: 85 },
  { name: 'Apr', replaced: 10, remaining: 90 },
  { name: 'May', replaced: 6, remaining: 94 },
  { name: 'Jun', replaced: 18, remaining: 82 },
  { name: 'Jul', replaced: 9, remaining: 91 },
  { name: 'Aug', replaced: 7, remaining: 93 },
  { name: 'Sep', replaced: 14, remaining: 86 },
  { name: 'Oct', replaced: 11, remaining: 89 },
  { name: 'Nov', replaced: 5, remaining: 95 },
  { name: 'Dec', replaced: 13, remaining: 87 },
];

const tableData = [
  { spare: 'SP-001', desc: 'Ball Bearing 6205', equip: 'EQ-1001', funcLoc: 'FL-PUMP-01', plant: 'PL-1000', category: 'Bearings', installedDate: '2025-01-15', expectedLife: 12, usedMonths: 10, remaining: 2, status: 'Critical' },
  { spare: 'SP-002', desc: 'Mechanical Seal Type A', equip: 'EQ-1002', funcLoc: 'FL-COMP-01', plant: 'PL-1000', category: 'Seals & Gaskets', installedDate: '2025-06-10', expectedLife: 18, usedMonths: 6, remaining: 12, status: 'Good' },
  { spare: 'SP-003', desc: 'Oil Filter Element', equip: 'EQ-1003', funcLoc: 'FL-MOT-01', plant: 'PL-2000', category: 'Filters', installedDate: '2025-09-01', expectedLife: 6, usedMonths: 5, remaining: 1, status: 'Critical' },
  { spare: 'SP-004', desc: 'V-Belt B68', equip: 'EQ-1004', funcLoc: 'FL-TURB-01', plant: 'PL-1000', category: 'Belts & Chains', installedDate: '2025-03-20', expectedLife: 24, usedMonths: 9, remaining: 15, status: 'Good' },
  { spare: 'SP-005', desc: 'Roller Bearing 22218', equip: 'EQ-1005', funcLoc: 'FL-CONV-01', plant: 'PL-2000', category: 'Bearings', installedDate: '2024-12-01', expectedLife: 12, usedMonths: 11, remaining: 1, status: 'Critical' },
  { spare: 'SP-006', desc: 'Gasket Ring DN150', equip: 'EQ-1006', funcLoc: 'FL-HEX-01', plant: 'PL-1000', category: 'Seals & Gaskets', installedDate: '2025-07-15', expectedLife: 12, usedMonths: 4, remaining: 8, status: 'Good' },
  { spare: 'SP-007', desc: 'Air Filter Cartridge', equip: 'EQ-1003', funcLoc: 'FL-MOT-01', plant: 'PL-2000', category: 'Filters', installedDate: '2025-08-01', expectedLife: 3, usedMonths: 3, remaining: 0, status: 'Overdue' },
  { spare: 'SP-008', desc: 'Timing Chain #40', equip: 'EQ-1004', funcLoc: 'FL-TURB-01', plant: 'PL-1000', category: 'Belts & Chains', installedDate: '2025-04-10', expectedLife: 18, usedMonths: 7, remaining: 11, status: 'Good' },
];

const getStatusVariant = (status: string) => {
  switch (status) {
    case 'Overdue': return 'destructive';
    case 'Critical': return 'secondary';
    default: return 'outline';
  }
};

export default function SpareLifeReport() {
  return (
    <KpiPageLayout title="Spare Life" subtitle="Track spare part lifecycle, remaining useful life, and replacement schedules" icon={Package} kpiKey="spareLife">
      <KpiFilterPanel showEquipment showFunctionalLocation showDateRange showMaterialCode />

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Total Spares Tracked', value: '128', color: 'text-primary' },
          { label: 'Due for Replacement', value: '14', color: 'text-destructive' },
          { label: 'Avg. Life Utilisation', value: '68%', color: 'text-warning' },
          { label: 'Overdue Replacements', value: '3', color: 'text-destructive' },
        ].map(c => (
          <Card key={c.label}><CardContent className="pt-4 text-center">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
          </CardContent></Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Spares by Category</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={lifeByCategory} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}%`}>
                  {lifeByCategory.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
                </Pie>
                <Legend />
                <Tooltip formatter={(v: number) => `${v}%`} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Monthly Replacement Trend</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={lifeTrend}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} className="fill-muted-foreground" />
                <YAxis tick={{ fontSize: 10 }} className="fill-muted-foreground" />
                <Tooltip />
                <Bar dataKey="replaced" name="Replaced" fill="hsl(0,72%,51%)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="remaining" name="In Service" fill="hsl(142,71%,45%)" radius={[4, 4, 0, 0]} />
                <Legend />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Spare Life Details</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow>
              <TableHead>Spare ID</TableHead><TableHead>Description</TableHead><TableHead>Plant</TableHead>
              <TableHead>Func. Location</TableHead><TableHead>Equipment</TableHead><TableHead>Category</TableHead>
              <TableHead>Installed</TableHead><TableHead>Expected Life</TableHead>
              <TableHead>Used</TableHead><TableHead>Remaining</TableHead><TableHead>Life %</TableHead>
              <TableHead>Status</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {tableData.map(r => {
                const pct = Math.round((r.usedMonths / r.expectedLife) * 100);
                return (
                  <TableRow key={r.spare}>
                    <TableCell className="font-mono text-xs">{r.spare}</TableCell>
                    <TableCell className="text-xs">{r.desc}</TableCell>
                    <TableCell className="text-xs">{r.plant}</TableCell>
                    <TableCell className="text-xs">{r.funcLoc}</TableCell>
                    <TableCell className="text-xs">{r.equip}</TableCell>
                    <TableCell className="text-xs">{r.category}</TableCell>
                    <TableCell className="text-xs">{r.installedDate}</TableCell>
                    <TableCell className="text-xs">{r.expectedLife} mo</TableCell>
                    <TableCell className="text-xs">{r.usedMonths} mo</TableCell>
                    <TableCell className="text-xs">{r.remaining} mo</TableCell>
                    <TableCell className="w-24">
                      <Progress value={pct} className={`h-2 ${pct >= 90 ? '[&>div]:bg-destructive' : pct >= 70 ? '[&>div]:bg-warning' : '[&>div]:bg-primary'}`} />
                      <span className="text-[10px] text-muted-foreground">{pct}%</span>
                    </TableCell>
                    <TableCell><Badge variant={getStatusVariant(r.status)} className="text-xs">{r.status}</Badge></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </KpiPageLayout>
  );
}

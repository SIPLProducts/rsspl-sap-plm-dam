import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Filter, RotateCcw } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface KpiFilterPanelProps {
  onApply?: (filters: Record<string, string>) => void;
  showEquipment?: boolean;
  showFunctionalLocation?: boolean;
  showPlant?: boolean;
  showDateRange?: boolean;
  showWorkCenter?: boolean;
  showMaterialCode?: boolean;
}

export default function KpiFilterPanel({
  showEquipment = true,
  showFunctionalLocation = true,
  showPlant = true,
  showDateRange = true,
  showWorkCenter = false,
  showMaterialCode = false,
}: KpiFilterPanelProps) {
  const [plant, setPlant] = useState('');
  const [equipment, setEquipment] = useState('');
  const [funcLoc, setFuncLoc] = useState('');
  const [workCenter, setWorkCenter] = useState('');
  const [materialCode, setMaterialCode] = useState('');
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();

  const handleReset = () => {
    setPlant(''); setEquipment(''); setFuncLoc(''); setWorkCenter(''); setMaterialCode('');
    setDateFrom(undefined); setDateTo(undefined);
  };

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Filters</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {showPlant && (
            <div className="space-y-1.5">
              <Label className="text-xs">Plant</Label>
              <Select value={plant} onValueChange={setPlant}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="All Plants" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1000">1000 — Main Plant</SelectItem>
                  <SelectItem value="2000">2000 — Secondary</SelectItem>
                  <SelectItem value="3000">3000 — Refinery</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          {showEquipment && (
            <div className="space-y-1.5">
              <Label className="text-xs">Equipment</Label>
              <Input placeholder="e.g. EQ-1001" value={equipment} onChange={e => setEquipment(e.target.value)} className="h-9 text-xs" />
            </div>
          )}
          {showFunctionalLocation && (
            <div className="space-y-1.5">
              <Label className="text-xs">Functional Location</Label>
              <Input placeholder="e.g. FL-PP-001" value={funcLoc} onChange={e => setFuncLoc(e.target.value)} className="h-9 text-xs" />
            </div>
          )}
          {showWorkCenter && (
            <div className="space-y-1.5">
              <Label className="text-xs">Work Center</Label>
              <Input placeholder="e.g. MECH-01" value={workCenter} onChange={e => setWorkCenter(e.target.value)} className="h-9 text-xs" />
            </div>
          )}
          {showMaterialCode && (
            <div className="space-y-1.5">
              <Label className="text-xs">Material Code</Label>
              <Input placeholder="e.g. MAT-10001" value={materialCode} onChange={e => setMaterialCode(e.target.value)} className="h-9 text-xs" />
            </div>
          )}
          {showDateRange && (
            <>
              <div className="space-y-1.5">
                <Label className="text-xs">Date From</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn('h-9 w-full justify-start text-xs font-normal', !dateFrom && 'text-muted-foreground')}>
                      <CalendarIcon className="mr-2 h-3.5 w-3.5" />
                      {dateFrom ? format(dateFrom, 'dd/MM/yyyy') : 'Select'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus className="p-3 pointer-events-auto" />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Date To</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn('h-9 w-full justify-start text-xs font-normal', !dateTo && 'text-muted-foreground')}>
                      <CalendarIcon className="mr-2 h-3.5 w-3.5" />
                      {dateTo ? format(dateTo, 'dd/MM/yyyy') : 'Select'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={dateTo} onSelect={setDateTo} initialFocus className="p-3 pointer-events-auto" />
                  </PopoverContent>
                </Popover>
              </div>
            </>
          )}
        </div>
        <div className="flex gap-2 mt-4">
          <Button size="sm" className="text-xs"><Filter className="h-3.5 w-3.5 mr-1" /> Apply Filters</Button>
          <Button size="sm" variant="outline" className="text-xs" onClick={handleReset}><RotateCcw className="h-3.5 w-3.5 mr-1" /> Reset</Button>
        </div>
      </CardContent>
    </Card>
  );
}

import { DoorOpen } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const GatePass = () => (
  <div className="space-y-6">
    <div>
      <h1 className="text-2xl font-bold">Gate Pass</h1>
      <p className="text-sm text-muted-foreground">Gate pass management</p>
    </div>
    <Card className="glass-card">
      <CardContent className="py-16 flex flex-col items-center text-center gap-3 text-muted-foreground">
        <DoorOpen className="h-10 w-10 text-primary" />
        <p>Gate Pass is ready to be connected. Share the APIs to bring in live data.</p>
      </CardContent>
    </Card>
  </div>
);

export default GatePass;

import { FilePlus2, FilePen, Eye, FileBarChart, type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

interface RgpOption {
  key: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

const options: RgpOption[] = [
  { key: 'create', label: 'Create', description: 'Create a new returnable gate pass requisition letter', icon: FilePlus2 },
  { key: 'change', label: 'Change', description: 'Change an existing requisition letter', icon: FilePen },
  { key: 'display', label: 'Display', description: 'Display a requisition letter', icon: Eye },
  { key: 'report', label: 'Report', description: 'View the requisition letter report', icon: FileBarChart },
];

const RgpInputScreen = () => {
  const navigate = useNavigate();
  return (
  <div className="space-y-6">
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">RETURNABLE GATE PASS REQUISITION LETTER</h1>
        <p className="text-sm text-muted-foreground">Choose an option to continue</p>
      </div>
      <Badge variant="secondary" className="w-fit font-mono">T-Code: ZPM_RGPRL</Badge>
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {options.map(({ key, label, description, icon: Icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => key === 'create' || key === 'change' ? navigate(`/gate-pass/rgp/${key}`) : toast.info(`${label} screen will be available in the next phase.`)}
          className="text-left rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Card className="glass-card h-full transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-md">
            <CardContent className="flex flex-col gap-3 p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="font-semibold">{label}</p>
                <p className="text-sm text-muted-foreground">{description}</p>
              </div>
            </CardContent>
          </Card>
        </button>
      ))}
    </div>
  </div>
  );
};

export default RgpInputScreen;

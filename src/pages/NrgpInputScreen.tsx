import { FilePlus2, FilePen, Eye, FileBarChart, UserCheck, type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';

interface RgpOption {
  key: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

const options: RgpOption[] = [
  { key: 'create', label: 'Create', description: 'Create a new non-returnable gate pass requisition letter', icon: FilePlus2 },
  { key: 'change', label: 'Change', description: 'Change an existing requisition letter', icon: FilePen },
  { key: 'display', label: 'Display', description: 'Display a requisition letter', icon: Eye },
  { key: 'report', label: 'Report', description: 'View the requisition letter report', icon: FileBarChart },
  { key: 'hod-actions', label: 'HOD Actions', description: 'HOD actions on requisition letters', icon: UserCheck },
];

const NrgpInputScreen = () => {
  const navigate = useNavigate();
  return (
  <div className="space-y-6">
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">REQUISITION LETTER NON-RETURNABLE GATE PASS</h1>
        <p className="text-sm text-muted-foreground">Choose an option to continue</p>
      </div>
      <Badge variant="secondary" className="w-fit font-mono">T-Code: ZPM_NRGPRL</Badge>
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {options.map(({ key, label, description, icon: Icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => navigate(`/gate-pass/nrgp/${key}`)}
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

export default NrgpInputScreen;

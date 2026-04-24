import { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import KpiCheatSheet, { KpiKey } from './KpiCheatSheet';

interface KpiPageLayoutProps {
  title: string;
  subtitle: string;
  icon: React.ElementType;
  children: ReactNode;
  kpiKey?: KpiKey;
}

export default function KpiPageLayout({ title, subtitle, icon: Icon, children, kpiKey }: KpiPageLayoutProps) {
  return (
    <div className="space-y-6 p-6 max-w-[1400px] mx-auto">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-4 min-w-0">
          <div className="rounded-xl bg-primary/10 p-3 shrink-0">
            <Icon className="h-7 w-7 text-primary" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-foreground">{title}</h1>
              <Badge variant="secondary" className="text-[10px]">KPI Report</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
          </div>
        </div>
        {kpiKey && <KpiCheatSheet kpiKey={kpiKey} />}
      </div>
      {children}
    </div>
  );
}

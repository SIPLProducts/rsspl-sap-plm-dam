import { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';

interface KpiPageLayoutProps {
  title: string;
  subtitle: string;
  icon: React.ElementType;
  children: ReactNode;
}

export default function KpiPageLayout({ title, subtitle, icon: Icon, children }: KpiPageLayoutProps) {
  return (
    <div className="space-y-6 p-6 max-w-[1400px] mx-auto">
      <div className="flex items-start gap-4">
        <div className="rounded-xl bg-primary/10 p-3">
          <Icon className="h-7 w-7 text-primary" />
        </div>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-foreground">{title}</h1>
            <Badge variant="secondary" className="text-[10px]">KPI Report</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

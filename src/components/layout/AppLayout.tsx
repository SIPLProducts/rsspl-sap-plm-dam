import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from './AppSidebar';
import { HeaderBanner } from './HeaderBanner';
import { Menu } from 'lucide-react';

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-0 z-30">
            <div className="flex items-center gap-2 bg-card border-b px-2 py-1.5">
              <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
              <span className="text-xs text-muted-foreground">Menu</span>
            </div>
            <HeaderBanner />
          </header>
          <main className="flex-1 p-4 sm:p-6 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

import { supabase } from '@/integrations/supabase/client';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from './AppSidebar';
import { LogOut } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { clearRole } from '@/lib/roles';
import { HeaderPlantRoleSelector } from './HeaderPlantRoleSelector';
import { clearHeaderSelection } from '@/lib/headerContext';
import { ThemeMenu } from '@/components/theme/ThemeMenu';
import { ApiBusyIndicator } from '@/components/shared/ApiBusyIndicator';
import { isSapActivityScreen, useSapBusy } from '@/lib/sapActivity';

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const sapActivity = useSapBusy();

  const handleLogout = async () => {
    clearRole(); clearHeaderSelection();
    localStorage.removeItem('demo_session'); localStorage.removeItem('sap_session'); await supabase.auth.signOut();
    navigate('/login');
  };


  return (
    <SidebarProvider>
      <ApiBusyIndicator active={isSapActivityScreen(pathname) && sapActivity !== 'idle'}
        label={sapActivity === 'processing' ? 'Processing in SAP…' : 'Loading from SAP…'} />
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-0 z-30">
            <div className="flex items-center justify-between bg-card border-b px-2 py-1.5 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <SidebarTrigger className="text-muted-foreground hover:text-foreground shrink-0" />
                <HeaderPlantRoleSelector />
              </div>

              <div className="flex items-center gap-1.5">
                <ThemeMenu />

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="text-muted-foreground hover:text-destructive gap-1.5 text-xs h-8"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </Button>
              </div>
            </div>
          </header>
          <main className="flex-1 p-3 sm:p-4 md:p-6 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

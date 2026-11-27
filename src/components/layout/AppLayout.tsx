import { supabase } from '@/integrations/supabase/client';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from './AppSidebar';
import { LogOut, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DEMO_ROLES, useRole, clearRole } from '@/lib/roles';
import { toast } from 'sonner';
import { HeaderPlantRoleSelector } from './HeaderPlantRoleSelector';
import { clearHeaderSelection } from '@/lib/headerContext';
import { ThemeMenu } from '@/components/theme/ThemeMenu';

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const navigate = useNavigate();
  const { role, meta, setRole } = useRole();

  const handleLogout = async () => {
    clearRole(); clearHeaderSelection();
    localStorage.removeItem('demo_session'); localStorage.removeItem('sap_session'); await supabase.auth.signOut();
    navigate('/login');
  };

  const handleSwitchRole = (newRoleId: typeof role) => {
    setRole(newRoleId);
    const newMeta = DEMO_ROLES.find(r => r.id === newRoleId);
    toast.success(`Switched to ${newMeta?.name}`, { description: 'Demo persona updated' });
    navigate('/');
  };

  const RoleIcon = meta.icon;

  return (
    <SidebarProvider>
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
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 gap-1.5 text-xs font-medium hover:bg-muted"
                    >
                      <span
                        className="flex h-5 w-5 items-center justify-center rounded shrink-0"
                        style={{ backgroundColor: `${meta.color}20`, color: meta.color }}
                      >
                        <RoleIcon className="h-3 w-3" />
                      </span>
                      <span className="hidden sm:inline text-foreground">{meta.name}</span>
                      <ChevronDown className="h-3 w-3 text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64">
                    <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Switch Demo Role
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {DEMO_ROLES.map((r) => {
                      const Icon = r.icon;
                      const active = r.id === role;
                      return (
                        <DropdownMenuItem
                          key={r.id}
                          onClick={() => handleSwitchRole(r.id)}
                          className={`gap-2.5 cursor-pointer ${active ? 'bg-muted' : ''}`}
                        >
                          <span
                            className="flex h-7 w-7 items-center justify-center rounded shrink-0"
                            style={{ backgroundColor: `${r.color}20`, color: r.color }}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold leading-tight">{r.name}</p>
                            <p className="text-[10px] text-muted-foreground truncate">{r.description}</p>
                          </div>
                          {active && <span className="text-[10px] text-primary font-bold">●</span>}
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>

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

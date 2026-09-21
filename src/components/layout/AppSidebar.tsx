import {
  Home, Wrench, Bell, HardDrive, MapPin, Gauge, FileText, Factory,
  Settings, List, Package, ClipboardList, Calendar, CalendarCheck, BookOpen,
  Shield, ShoppingCart, Archive, Search, Users, HelpCircle,
  ChevronDown, ChevronRight, Star, Activity, TrendingUp, Clock,
  DollarSign, AlertTriangle, BarChart3, Globe, Sparkles, CheckCircle2,
} from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarHeader, SidebarFooter, useSidebar,
} from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import { useRole } from '@/lib/roles';

interface NavSection {
  label: string;
  items: { title: string; url: string; icon: React.ElementType }[];
}

const navSections: NavSection[] = [
  {
    label: 'Overview',
    items: [
      { title: 'Dashboard', url: '/', icon: Home },
    ],
  },
  {
    label: 'AI Assistant',
    items: [
      { title: 'Sharvi AI', url: '/sharvi-ai', icon: Sparkles },
    ],
  },
  {
    label: 'Operations',
    items: [
      { title: 'Work Orders', url: '/work-orders', icon: Wrench },
      { title: 'Notifications', url: '/notifications', icon: Bell },
      { title: 'Order Confirmation', url: '/order-confirmation', icon: ClipboardList },
    ],
  },
  {
    label: 'Asset Management',
    items: [
      { title: 'Equipment', url: '/equipment', icon: HardDrive },
      { title: 'Functional Locations', url: '/functional-locations', icon: MapPin },
      { title: 'Measuring Points', url: '/measuring-points', icon: Gauge },
      { title: 'Measuring Documents', url: '/measuring-documents', icon: FileText },
      { title: 'Work Centre', url: '/work-centres', icon: Factory },
      { title: 'Calibration Due', url: '/calibration-due', icon: Gauge },
      { title: 'Maintenance Due', url: '/maintenance-due', icon: CalendarCheck },
    ],
  },
  {
    label: 'Planning',
    items: [
      { title: 'Maintenance Plans', url: '/maintenance-plans', icon: Calendar },
      { title: 'Task Lists', url: '/task-lists', icon: List },
      { title: 'BOM', url: '/bom', icon: Package },
      { title: 'Characteristics', url: '/characteristics', icon: Settings },
      { title: 'Class Management', url: '/classes', icon: BookOpen },
      { title: 'Catalog', url: '/catalog', icon: Search },
    ],
  },
  {
    label: 'Inventory',
    items: [
      { title: 'Stock Lookup', url: '/stock', icon: Archive },
      { title: 'Purchase Requisition', url: '/purchase-requisition', icon: ShoppingCart },
      { title: 'PR Approvals', url: '/purchase-requisition/approvals', icon: CheckCircle2 },
      { title: 'Permits', url: '/permits', icon: Shield },
    ],
  },
  {
    label: 'Plant Maintenance KPIs',
    items: [
      { title: 'Equipment Availability', url: '/kpi/equipment-availability', icon: Activity },
      { title: 'MTBF', url: '/kpi/mtbf', icon: TrendingUp },
      { title: 'MTTR', url: '/kpi/mttr', icon: Clock },
      { title: 'Maintenance Cost', url: '/kpi/maintenance-cost', icon: DollarSign },
      { title: 'Breakdown Frequency', url: '/kpi/breakdown-frequency', icon: AlertTriangle },
      { title: 'PM Compliance', url: '/kpi/pm-compliance', icon: CalendarCheck },
      { title: 'Spare Life', url: '/kpi/spare-life', icon: Package },
    ],
  },
  {
    label: 'SAP Integration',
    items: [
      { title: 'API Settings', url: '/sap-integration', icon: Globe },
    ],
  },
  {
    label: 'Administration',
    items: [
      { title: 'User & Roles', url: '/user-management', icon: Users },
      { title: 'Help & Support', url: '/help', icon: HelpCircle },
      { title: 'Salient Features', url: '/salient-features', icon: Star },
    ],
  },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const location = useLocation();
  const { hasAccess } = useRole();

  // Filter sections by role-based access
  const visibleSections = navSections
    .map(s => ({ ...s, items: s.items.filter(i => hasAccess(i.url)) }))
    .filter(s => s.items.length > 0);

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    navSections.forEach(s => { initial[s.label] = true; });
    return initial;
  });

  const toggleSection = (label: string) => {
    setOpenSections(prev => ({ ...prev, [label]: !prev[label] }));
  };

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="p-4 gradient-sidebar rounded-b-lg group-data-[collapsible=icon]:p-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-sidebar-foreground px-1.5 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:px-1">
            <img
              src="/renvion-logo.png"
              alt="Renvion"
              className="block h-auto max-h-7 w-full object-contain"
            />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight text-sidebar-foreground">SAP PM</span>
              <span className="text-[10px] text-sidebar-foreground/70">Plant Maintenance</span>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 gap-1">
        {visibleSections.map((section) => {
          const isOpen = openSections[section.label] ?? true;
          const hasActive = section.items.some(i =>
            i.url === '/' ? location.pathname === '/' : location.pathname.startsWith(i.url)
          );

          return (
            <SidebarGroup key={section.label}>
              {!collapsed && (
                <button
                  onClick={() => toggleSection(section.label)}
                  className="flex w-full items-center justify-between px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/40 hover:text-sidebar-foreground/60 transition-colors"
                >
                  {section.label}
                  {isOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                </button>
              )}

              {(collapsed || isOpen) && (
                <SidebarGroupContent>
                  <SidebarMenu>
                    {section.items.map((item) => {
                      const isActive = item.url === '/'
                        ? location.pathname === '/'
                        : location.pathname.startsWith(item.url);

                      return (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton asChild isActive={isActive}>
                            <NavLink
                              to={item.url}
                              end={item.url === '/'}
                              className={cn(
                                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all',
                                'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent',
                              )}
                              activeClassName="bg-sidebar-accent text-sidebar-primary font-medium"
                            >
                              <item.icon className="h-4 w-4 shrink-0" />
                              {!collapsed && <span>{item.title}</span>}
                            </NavLink>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              )}
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="p-4">
        {!collapsed && <SapBackendSelector />}
      </SidebarFooter>
    </Sidebar>
  );
}

const SAP_BACKEND_KEY = 'sap_backend_variant';
const SAP_BACKENDS = [
  { value: 'ecc', label: 'SAP ECC 6.0' },
  { value: 'hana', label: 'SAP S/4HANA' },
  { value: 'public', label: 'SAP Public Cloud' },
];

function SapBackendSelector() {
  const [variant, setVariant] = useState<string>(() => {
    if (typeof window === 'undefined') return 'ecc';
    return localStorage.getItem(SAP_BACKEND_KEY) || 'ecc';
  });

  useEffect(() => {
    localStorage.setItem(SAP_BACKEND_KEY, variant);
  }, [variant]);

  return (
    <div className="rounded-lg bg-gradient-to-r from-sidebar-accent to-sidebar-accent/60 p-3 border border-sidebar-border/50 shadow-md space-y-1.5">
      <p className="text-[10px] font-semibold text-sidebar-foreground/60">Connected to</p>
      <Select value={variant} onValueChange={setVariant}>
        <SelectTrigger className="h-7 text-xs font-bold text-sidebar-primary bg-transparent border-sidebar-border/40 px-2">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SAP_BACKENDS.map(b => (
            <SelectItem key={b.value} value={b.value} className="text-xs">{b.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

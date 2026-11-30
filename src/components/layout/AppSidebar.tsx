import pulseLogo from '@/assets/pulse-logo.png.asset.json';
import {
  Home, Wrench, Bell, HardDrive, MapPin, Gauge, FileText, Factory,
  Settings, List, Package, ClipboardList, Calendar, CalendarCheck, BookOpen,
  Shield, ShoppingCart, Archive, Search, Users, HelpCircle,
  ChevronDown, ChevronRight, Star, Activity, TrendingUp, Clock,
  DollarSign, AlertTriangle, BarChart3, Globe, Sparkles, CheckCircle2, ListChecks, FilePlus2, Pencil, Eye, DoorOpen, PackageMinus, PackagePlus,
} from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarHeader, SidebarFooter, useSidebar,
  SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton,
} from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import { useRole } from '@/lib/roles';
import { requisitionActions, requisitionBase } from '@/lib/requisitionLetterScreens';
import { gatePassActions, gatePassBase, type GatePassScreenSlug } from '@/lib/gatePassScreens';

interface NavChild { title: string; url: string; icon: React.ElementType; match: (path: string) => boolean }
export interface NavSection {
  label: string;
  items: { title: string; url: string; icon: React.ElementType; children?: NavChild[] }[];
}

const notificationChildren: NavChild[] = [
  { title: 'Notification Actions', url: '/notifications', icon: ListChecks, match: p => p === '/notifications' || p === '/notifications/' },
  { title: 'Notification Create', url: '/notifications/create', icon: FilePlus2, match: p => p === '/notifications/create' },
  { title: 'Notification Change', url: '/notifications/edit', icon: Pencil, match: p => p === '/notifications/edit' || (/^\/notifications\/[^/]+$/.test(p) && !['/notifications/create', '/notifications/display'].includes(p)) },
  { title: 'Notification Display', url: '/notifications/display', icon: Eye, match: p => p === '/notifications/display' || /^\/notifications\/[^/]+\/display$/.test(p) },
];

const workOrderChildren: NavChild[] = [
  { title: 'Work Order Actions', url: '/work-orders', icon: ListChecks, match: p => p === '/work-orders' || p === '/work-orders/' },
  { title: 'Work Order Create', url: '/work-orders/create', icon: FilePlus2, match: p => p === '/work-orders/create' },
  { title: 'Work Order Change', url: '/work-orders/edit', icon: Pencil, match: p => p === '/work-orders/edit' || (/^\/work-orders\/[^/]+$/.test(p) && !['/work-orders/create', '/work-orders/display'].includes(p)) },
  { title: 'Work Order Display', url: '/work-orders/display', icon: Eye, match: p => p === '/work-orders/display' || /^\/work-orders\/[^/]+\/display$/.test(p) },
];

const flocChildren: NavChild[] = [
  { title: 'Functional Locations Dashboard', url: '/functional-locations', icon: ListChecks, match: p => p === '/functional-locations' || p === '/functional-locations/' },
  { title: 'Functional Locations Create', url: '/functional-locations/create', icon: FilePlus2, match: p => p === '/functional-locations/create' },
  { title: 'Functional Locations Change', url: '/functional-locations/edit', icon: Pencil, match: p => p === '/functional-locations/edit' || (/^\/functional-locations\/[^/]+$/.test(p) && !['/functional-locations/create', '/functional-locations/display'].includes(p)) },
  { title: 'Functional Locations Display', url: '/functional-locations/display', icon: Eye, match: p => p === '/functional-locations/display' || /^\/functional-locations\/[^/]+\/display$/.test(p) },
];

const workCentreChildren: NavChild[] = [
  { title: 'Work Centre Dashboard', url: '/work-centres', icon: ListChecks, match: p => p === '/work-centres' || p === '/work-centres/' },
  { title: 'Work Centre Create', url: '/work-centres/create', icon: FilePlus2, match: p => p === '/work-centres/create' },
  { title: 'Work Centre Change', url: '/work-centres/edit', icon: Pencil, match: p => p === '/work-centres/edit' || p.startsWith('/work-centres/edit/') },
  { title: 'Work Centre Display', url: '/work-centres/display', icon: Eye, match: p => p === '/work-centres/display' || p.startsWith('/work-centres/display/') },
];

const equipmentChildren: NavChild[] = [
  { title: 'Equipment Dashboard', url: '/equipment', icon: ListChecks, match: p => p === '/equipment' || p === '/equipment/' },
  { title: 'Equipment Create', url: '/equipment/create', icon: FilePlus2, match: p => p === '/equipment/create' },
  { title: 'Equipment Change', url: '/equipment/edit', icon: Pencil, match: p => p === '/equipment/edit' || (/^\/equipment\/[^/]+$/.test(p) && !['/equipment/create', '/equipment/display'].includes(p)) },
  { title: 'Equipment Display', url: '/equipment/display', icon: Eye, match: p => p === '/equipment/display' || /^\/equipment\/[^/]+\/display$/.test(p) },
];

const requisitionChildren = (type: 'RGP' | 'NRGP'): NavChild[] => {
  const base = requisitionBase(type);
  const icons = { create: FilePlus2, change: Pencil, display: Eye, report: BarChart3, 'hod-actions': CheckCircle2 };
  return [
    ...requisitionActions.map(action => ({ title: `${type} ${action.label}`, url: `${base}/${action.key}`, icon: icons[action.key], match: (p: string) => p === `${base}/${action.key}` })),
  ];
};

const gatePassChildren = (slug: GatePassScreenSlug, type: 'RGP' | 'NRGP'): NavChild[] => {
  const base = gatePassBase(slug);
  const icons = { create: FilePlus2, change: Pencil, display: Eye, report: BarChart3, 'store-incharge': CheckCircle2, 'plant-scm-head': CheckCircle2, 'plant-head': CheckCircle2 };
  return gatePassActions.map(action => ({ title: `${type} ${action.label}`, url: `${base}/${action.key}`, icon: icons[action.key], match: (p: string) => p === `${base}/${action.key}` }));
};

export const navSections: NavSection[] = [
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
      { title: 'Work Orders', url: '/work-orders', icon: Wrench, children: workOrderChildren },
      { title: 'Notifications', url: '/notifications', icon: Bell, children: notificationChildren },
      { title: 'Order Confirmation', url: '/order-confirmation', icon: ClipboardList },
    ],
  },
  {
    label: 'Asset Management',
    items: [
      { title: 'Equipment', url: '/equipment', icon: HardDrive, children: equipmentChildren },
      { title: 'Functional Locations', url: '/functional-locations', icon: MapPin, children: flocChildren },
      { title: 'Measuring Points', url: '/measuring-points', icon: Gauge },
      { title: 'Measuring Documents', url: '/measuring-documents', icon: FileText },
      { title: 'Work Centre', url: '/work-centres', icon: Factory, children: workCentreChildren },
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
    label: 'Requisition Letter-Gate Pass',
    items: [
      { title: 'Requisition Letter RGP', url: '/gate-pass/rgp', icon: DoorOpen, children: requisitionChildren('RGP') },
      { title: 'Requisition Letter NRGP', url: '/gate-pass/nrgp', icon: DoorOpen, children: requisitionChildren('NRGP') },
    ],
  },
  {
    label: 'Gate Pass',
    items: [
      { title: 'Returnable Gate Pass', url: '/gate-pass/returnable', icon: DoorOpen, children: gatePassChildren('returnable', 'RGP') },
      { title: 'Non-Returnable Gate Pass', url: '/gate-pass/non-returnable', icon: DoorOpen, children: gatePassChildren('non-returnable', 'NRGP') },
    ],
  },
  {
    label: 'Material Reservation Slip',
    items: [
      { title: 'Material Issue Slip', url: '/material-slip/issue', icon: PackageMinus },
      { title: 'Material Return Slip', url: '/material-slip/return', icon: PackagePlus },
    ],
  },
  {
    label: 'Administration',
    items: [
      { title: 'User Management', url: '/user-management', icon: Users },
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
    .map(s => ({ ...s, items: s.items.filter(i => hasAccess(i.url)).map(i => /^\/gate-pass\/(rgp|nrgp|returnable|non-returnable)$/.test(i.url)
      ? { ...i, children: i.children?.filter(child => hasAccess(child.url)) }
      : i) }))
    .filter(s => s.items.length > 0);

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    navSections.forEach(s => { initial[s.label] = true; });
    return initial;
  });

  const [openItems, setOpenItems] = useState<Record<string, boolean>>({});
  const itemOpen = (item: { url: string; children?: NavChild[] }) =>
    openItems[item.url] ?? !!item.children?.some(c => c.match(location.pathname));
  const toggleItem = (item: { url: string; children?: NavChild[] }) =>
    setOpenItems(prev => ({ ...prev, [item.url]: !itemOpen(item) }));

  const toggleSection = (label: string) => {
    setOpenSections(prev => ({ ...prev, [label]: !prev[label] }));
  };

  return (
    <Sidebar collapsible="icon" className="app-sidebar border-r border-sidebar-border/60">
      <SidebarHeader className="border-b border-sidebar-border/50 bg-sidebar-accent/40 p-4 group-data-[collapsible=icon]:p-2">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-full shrink-0 items-center justify-center overflow-hidden rounded-md bg-card px-2 shadow-sm ring-1 ring-sidebar-border/50 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:px-1">
            <img
              src={collapsed ? '/favicon.png' : pulseLogo.url}
              alt="Pulse"
              className="block h-auto max-h-8 w-full object-contain"
            />
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="app-sidebar-scrollbar gap-1 px-2 py-1">
        {visibleSections.map((section) => {
          const isOpen = openSections[section.label] ?? true;
          const hasActive = section.items.some(i =>
            i.url === '/' ? location.pathname === '/' : location.pathname.startsWith(i.url)
          );

          return (
            <SidebarGroup key={section.label} className="py-1.5">
              {!collapsed && (
                <button
                  onClick={() => toggleSection(section.label)}
                  className="app-sidebar-heading flex w-full items-center justify-between px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/45 transition-colors duration-150 hover:text-sidebar-foreground/75"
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

                      if (item.children) return (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton asChild isActive={isActive} className={/^\/gate-pass\/(rgp|nrgp)$/.test(item.url) ? 'h-auto min-h-8' : undefined}>
                            <NavLink to={item.url} onClick={() => setOpenItems(prev => ({ ...prev, [item.url]: true }))}
                              className={cn('relative flex items-center gap-3 rounded-md border border-transparent px-3 py-2 text-sm transition-colors duration-150',
                                'text-sidebar-foreground/72 hover:border-sidebar-border/45 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                                isActive && 'font-semibold text-sidebar-foreground')}
                              activeClassName="">
                              <item.icon className="h-4 w-4 shrink-0" />
                              {!collapsed && <span className={cn('min-w-0 flex-1', /^\/gate-pass\/(rgp|nrgp)$/.test(item.url) ? 'whitespace-normal break-words leading-5' : 'truncate')} title={item.title}>{item.title}</span>}
                              {!collapsed && <span role="button" tabIndex={0} aria-label={itemOpen(item) ? `Collapse ${item.title}` : `Expand ${item.title}`} aria-expanded={itemOpen(item)}
                                onClick={e => { e.preventDefault(); e.stopPropagation(); toggleItem(item); }}
                                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); toggleItem(item); } }}
                                className="-mr-1 rounded p-1 opacity-70 hover:bg-sidebar-border/40 hover:opacity-100">
                                <ChevronDown className={cn('h-3 w-3 transition-transform', !itemOpen(item) && '-rotate-90')} /></span>}
                            </NavLink>
                          </SidebarMenuButton>
                          {!collapsed && itemOpen(item) && (
                            <SidebarMenuSub className="border-sidebar-border/60">
                              {item.children.map(child => {
                                const childActive = child.match(location.pathname);
                                return (
                                  <SidebarMenuSubItem key={child.title}>
                                    <SidebarMenuSubButton asChild isActive={childActive}>
                                      <NavLink to={child.url} end
                                        className={cn('flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors',
                                          childActive ? 'bg-sidebar-accent font-semibold text-sidebar-foreground' : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground')}
                                        activeClassName="">
                                        <child.icon className="h-3.5 w-3.5 shrink-0" />
                                        <span>{child.title}</span>
                                      </NavLink>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                );
                              })}
                            </SidebarMenuSub>
                          )}
                        </SidebarMenuItem>
                      );

                      return (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton asChild isActive={isActive}>
                            <NavLink
                              to={item.url}
                              end={item.url === '/'}
                              className={cn(
                                'relative flex items-center gap-3 rounded-md border border-transparent px-3 py-2 text-sm transition-colors duration-150',
                                'text-sidebar-foreground/72 hover:border-sidebar-border/45 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                              )}
                              activeClassName="border-sidebar-border/70 bg-sidebar-accent text-sidebar-foreground font-semibold shadow-sm before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-sidebar-primary"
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

      <SidebarFooter className="border-t border-sidebar-border/40 bg-sidebar-background/60 p-3">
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
    <div className="space-y-1.5 rounded-md border border-sidebar-border/60 bg-sidebar-accent/70 p-3 shadow-sm">
      <p className="app-sidebar-heading text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/55">Connected to</p>
      <Select value={variant} onValueChange={setVariant}>
        <SelectTrigger className="h-7 border-sidebar-border/50 bg-sidebar-background/35 px-2 text-xs font-bold text-sidebar-foreground focus:ring-sidebar-ring">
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

import { HEADER_CONTEXT_EVENT, readHeaderActivities } from './headerContext';
import { requisitionScreenAccess } from './requisitionLetterScreens';
import { gatePassScreenAccess } from './gatePassScreens';
import { useEffect, useState } from 'react';
import { Shield, ClipboardList, Bell, Wrench, Eye, ShoppingCart } from 'lucide-react';

export type RoleId = 'ADMIN' | 'PLANNER' | 'PRODUCTION_USER' | 'TECHNICIAN' | 'VIEWER' | 'PROCUREMENT_USER';

export interface DemoRole {
  id: RoleId;
  name: string;
  description: string;
  demoUserId: string;
  icon: React.ElementType;
  color: string;
}

export const DEMO_ROLES: DemoRole[] = [
  { id: 'ADMIN', name: 'Admin', description: 'Full access to all modules', demoUserId: 'ADMIN01', icon: Shield, color: 'hsl(215, 80%, 55%)' },
  { id: 'PLANNER', name: 'Planner', description: 'Work Orders, Notifications & Planning', demoUserId: 'PLAN01', icon: ClipboardList, color: 'hsl(262, 70%, 55%)' },
  { id: 'PRODUCTION_USER', name: 'Production User', description: 'Create & manage Notifications only', demoUserId: 'PROD01', icon: Bell, color: 'hsl(38, 92%, 50%)' },
  { id: 'TECHNICIAN', name: 'Maintenance Technician', description: 'Work Orders, Equipment & Notifications', demoUserId: 'TECH01', icon: Wrench, color: 'hsl(142, 71%, 45%)' },
  { id: 'VIEWER', name: 'Viewer / Auditor', description: 'Read-only access across all modules', demoUserId: 'VIEW01', icon: Eye, color: 'hsl(220, 10%, 50%)' },
  { id: 'PROCUREMENT_USER', name: 'Procurement User', description: 'Purchase Requisitions, PR Approvals & Stock Lookup', demoUserId: 'PROC01', icon: ShoppingCart, color: 'hsl(190, 75%, 45%)' },
];

const STORAGE_KEY = 'demo_user_role';
const ROLE_CHANGE_EVENT = 'demo-role-change';

/** Allowed URL prefixes per role. ADMIN bypass via wildcard '*'. */
export const ROLE_NAV_ACCESS: Record<RoleId, string[]> = {
  ADMIN: ['*'],
  PLANNER: [
    '/', '/dashboard', '/sharvi-ai',
    '/work-orders', '/notifications', '/order-confirmation',
    '/maintenance-plans', '/task-lists', '/bom', '/characteristics', '/classes', '/catalog',
    '/kpi', '/help', '/salient-features',
  ],
  PRODUCTION_USER: [
    '/', '/dashboard', '/sharvi-ai', '/notifications', '/help', '/salient-features',
  ],
  TECHNICIAN: [
    '/', '/dashboard', '/sharvi-ai',
    '/work-orders', '/notifications', '/order-confirmation',
    '/equipment', '/functional-locations', '/measuring-points', '/measuring-documents',
    '/calibration-due', '/maintenance-due',
    '/help', '/salient-features',
  ],
  VIEWER: [
    '/', '/dashboard', '/sharvi-ai',
    '/work-orders', '/notifications', '/order-confirmation',
    '/equipment', '/functional-locations', '/measuring-points', '/measuring-documents',
    '/calibration-due', '/maintenance-due', '/work-centres',
    '/maintenance-plans', '/task-lists', '/bom', '/characteristics', '/classes', '/catalog',
    '/permits', '/purchase-requisition', '/stock',
    '/kpi', '/help', '/salient-features',
  ],
  PROCUREMENT_USER: [
    '/', '/dashboard', '/purchase-requisition', '/stock', '/help', '/salient-features',
  ],
};

export const getCurrentRole = (): RoleId => {
  if (typeof window === 'undefined') return 'ADMIN';
  const stored = localStorage.getItem(STORAGE_KEY) as RoleId | null;
  return stored && DEMO_ROLES.some(r => r.id === stored) ? stored : 'ADMIN';
};

export const setCurrentRole = (role: RoleId) => {
  localStorage.setItem(STORAGE_KEY, role);
  window.dispatchEvent(new CustomEvent(ROLE_CHANGE_EVENT));
};

export const clearRole = () => {
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new CustomEvent(ROLE_CHANGE_EVENT));
};

const pathCode = (path: string) => path.replace(/^\/+|\/+$/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'DASHBOARD';

/** Screen access for a signed-in SAP user: ADMIN sees all; others see only their role ACTIVITIES (screen codes), plus Dashboard. */
export const sapScreenAccess = (path: string, sap: { roles: string[]; activities: string[] }): boolean => {
  if (sap.roles.includes('ADMIN')) return true;
  const requisitionAccess = requisitionScreenAccess(path, sap.activities);
  if (requisitionAccess !== null) return requisitionAccess;
  const gatePassAccess = gatePassScreenAccess(path, sap.activities);
  if (gatePassAccess !== null) return gatePassAccess;
  const code = pathCode(path);
  if (code === 'DASHBOARD') return true;
  return sap.activities.some(a => a === code || a.startsWith(code + '_') || code.startsWith(a + '_'));
};

const readSap = (): { roles: string[]; activities: string[] } | null => {
  if (typeof window === 'undefined') return null;
  try { return JSON.parse(localStorage.getItem('sap_session') || 'null'); } catch { return null; }
};

export const hasAccess = (path: string, role?: RoleId): boolean => {
  const sap = readSap();
  if (sap) {
    const scoped = readHeaderActivities();
    if (scoped) {
      if (scoped.includes('*')) return true;
      return sapScreenAccess(path, { roles: [], activities: scoped });
    }
    return sapScreenAccess(path, sap);
  }
  const r = role || getCurrentRole();
  const allowed = ROLE_NAV_ACCESS[r] || [];
  if (allowed.includes('*')) return true;
  return allowed.some(p => path === p || path.startsWith(p + '/') || (p !== '/' && path.startsWith(p)));
};

/** Roles that cannot create/edit anything */
export const isReadOnly = (role?: RoleId): boolean => {
  const r = role || getCurrentRole();
  return r === 'VIEWER';
};

export const getRoleMeta = (role: RoleId): DemoRole => {
  return DEMO_ROLES.find(r => r.id === role) || DEMO_ROLES[0];
};

export const useRole = () => {
  const [role, setRole] = useState<RoleId>(() => getCurrentRole());
  const [, setTick] = useState(0);

  useEffect(() => {
    const handler = () => { setRole(getCurrentRole()); setTick(t => t + 1); };
    window.addEventListener(ROLE_CHANGE_EVENT, handler);
    window.addEventListener('storage', handler);
    window.addEventListener(HEADER_CONTEXT_EVENT, handler);
    return () => {
      window.removeEventListener(ROLE_CHANGE_EVENT, handler);
      window.removeEventListener('storage', handler);
      window.removeEventListener(HEADER_CONTEXT_EVENT, handler);
    };
  }, []);

  return {
    role,
    meta: getRoleMeta(role),
    setRole: setCurrentRole,
    isReadOnly: isReadOnly(role),
    hasAccess: (path: string) => hasAccess(path, role),
  };
};
